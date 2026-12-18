import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { transaction } from "../database/transaction.js";
import { ConflictError, NotFoundError } from "../errors/customErrors.js";
import { StockMovementRepository } from "../repositories/stockMovementRepository.js";
import type { PaymentRow } from "../repositories/paymentRepository.js";
import { OrderStatus as S } from "../enums/orderStatus.js";

interface Order extends RowDataPacket {
  id: number;
  status: S;
  source: string;
  total: number;
}

export interface PaymentChange {
  id: number;
  status: string;
  providerId?: string;
  localCancel?: boolean;
}

const paid = new Set(["approved", "paid"]);
const reversed = new Set(["refunded", "charged_back"]);
const closed = new Set(["cancelled", "rejected", ...reversed]);
const dispatched = new Set([S.SHIPPED, S.OUT_FOR_DELIVERY, S.DELIVERED]);
const stages = [S.PENDING, S.CONFIRMED, S.PAID, S.PREPARING, S.READY, S.OUT_FOR_DELIVERY, S.SHIPPED, S.DELIVERED];

export function nextPaymentStatus(current: string, incoming: string) {
  if (closed.has(current)) return current;
  if (paid.has(current) && !reversed.has(incoming)) return current;
  return incoming;
}

// A linha do pedido é o ponto de serialização tanto para o painel quanto para o provedor.
export async function transitionOrder(orderId: number, change: S | PaymentChange) {
  return transaction(async conn => {
    const [orders] = await conn.query<Order[]>(
      "SELECT id, status, source, total FROM orders WHERE id = ? FOR UPDATE", [orderId]
    );
    const order = orders[0];
    if (!order) throw new NotFoundError("Pedido não encontrado");
    if (order.source !== "online") throw new ConflictError("Use o fluxo de vendas do caixa.");

    const [payments] = await conn.query<PaymentRow[]>(
      "SELECT * FROM payments WHERE order_id = ? ORDER BY id DESC FOR UPDATE", [orderId]
    );
    const payment = payments[0];
    let target: S = order.status;
    if (typeof change === "string") {
      if (change === order.status) return;
      if (order.status === S.CANCELLED || order.status === S.DELIVERED ||
          (change === S.CANCELLED ? dispatched.has(order.status) :
            stages.indexOf(change) <= stages.indexOf(order.status))) {
        throw new ConflictError("Transição de pedido inválida.");
      }
      if (change === S.CANCELLED && payments.some(p => !closed.has(p.status))) {
        throw new ConflictError("Concilie o pagamento antes de cancelar o pedido.");
      }
      if (change === S.PAID && payment && !paid.has(payment.status)) {
        throw new ConflictError("Pagamento ainda não confirmado.");
      }
      target = change;
    } else {
      if (!payment || payment.id !== change.id || Number(payment.amount) !== Number(order.total)) {
        throw new ConflictError("Tentativa ou valor divergente. Concilie o pedido.");
      }
      if (change.localCancel && (payment.status !== "pending" || order.status !== S.PENDING)) {
        throw new ConflictError("Pagamento não disponível para cancelamento.");
      }
      if (payment.provider_payment_id && change.providerId && payment.provider_payment_id !== change.providerId) {
        throw new ConflictError("Referência de pagamento divergente.");
      }
      if (paid.has(change.status) && (closed.has(payment.status) || order.status === S.CANCELLED)) {
        throw new ConflictError("Aprovação após encerramento. Conciliação necessária.");
      }
      const status = nextPaymentStatus(payment.status, change.status);
      await conn.execute(
        "UPDATE payments SET status = ?, provider_payment_id = COALESCE(provider_payment_id, ?) WHERE id = ?",
        [status, change.providerId ?? null, payment.id]
      );
      if (paid.has(status) && [S.PENDING, S.CONFIRMED].includes(order.status)) target = S.PAID;
      if (closed.has(status) && !dispatched.has(order.status)) target = S.CANCELLED;
    }

    if (target === order.status) return;
    if (target === S.CANCELLED) await releaseStock(conn, orderId);
    await conn.execute(
      `UPDATE orders SET status = ?,
         cancelled_at = IF(? = 'cancelled', NOW(), cancelled_at),
         paid_at = IF(? = 'paid', COALESCE(paid_at, NOW()), paid_at)
       WHERE id = ?`, [target, target, target, orderId]
    );
  });
}

async function releaseStock(conn: PoolConnection, orderId: number) {
  const [items] = await conn.query<RowDataPacket[]>(
    `SELECT product_id, SUM(quantity) AS quantity FROM order_items
     WHERE order_id = ? GROUP BY product_id ORDER BY product_id`, [orderId]
  );
  const movements = new StockMovementRepository();
  for (const item of items) {
    const [products] = await conn.query<RowDataPacket[]>(
      "SELECT stock FROM products WHERE id = ? FOR UPDATE", [item.product_id]
    );
    if (!products[0]) throw new ConflictError("Produto do pedido não encontrado.");
    const previousStock = Number(products[0].stock);
    const quantity = Number(item.quantity);
    await conn.execute("UPDATE products SET stock = stock + ? WHERE id = ?", [quantity, item.product_id]);
    await movements.create({
      productId: item.product_id, type: "sale_cancelled", quantityChange: quantity,
      previousStock, nextStock: previousStock + quantity, reason: "Cancelamento de pedido online",
      referenceType: "order", referenceId: orderId,
    }, conn);
  }
}
