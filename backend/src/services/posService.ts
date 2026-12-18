import { logger } from "../utils/logger.js";
import { NotFoundError, ValidationError } from "../errors/customErrors.js";
import PosRepository from "../repositories/posRepository.js";
import { StockMovementRepository } from "../repositories/stockMovementRepository.js";
import type {
  CloseCashSessionDTO,
  CreatePosSaleDTO,
  OpenCashSessionDTO,
} from "../dtos/pos/createPosSale.dto.js";
import { OrderStatus } from "../enums/orderStatus.js";
import { PosCustomOrderRepository } from "../repositories/posCustomOrderRepository.js";

export type UserRoleType = "user" | "admin" | "cashier";

export class PosService {
  constructor(
    private posRepository = new PosRepository(),
    private stockMovementRepository = new StockMovementRepository(),
    private customOrderRepository = new PosCustomOrderRepository()
  ) {}

  async createSale(dto: CreatePosSaleDTO, userId: number, role: UserRoleType) {
    const conn = await this.posRepository.getConnection();

    try {
      await conn.beginTransaction();

      const session = await this.posRepository.getOpenSessionByUser(userId);

      if (!session) {
        throw new ValidationError("Abra o caixa antes de registrar vendas");
      }

      const saleItems = [] as Array<{
        productId: number;
        quantity: number;
        unitPrice: number;
        name: string;
        previousStock: number;
      }>;

      let total = 0;
      const itemsByProduct = new Map<number, number>();

      for (const item of dto.items) {
        itemsByProduct.set(
          item.productId,
          (itemsByProduct.get(item.productId) ?? 0) + item.quantity
        );
      }

      for (const [productId, quantity] of itemsByProduct) {
        const product = await this.posRepository.getProductByIdForUpdate(
          conn,
          productId
        );

        if (!product || product.active === 0) {
          throw new NotFoundError(`Produto não encontrado: ${productId}`);
        }

        if (product.stock < quantity) {
          throw new ValidationError(
            `Estoque insuficiente para produto ID ${productId}`
          );
        }

        const unitPrice = Number(product.physical_price);

        total += unitPrice * quantity;

        saleItems.push({
          productId,
          quantity,
          unitPrice,
          name: product.name,
          previousStock: Number(product.stock),
        });
      }

      const subtotal = total;
      const discountAmount = Number(dto.discountAmount ?? 0);

      const isCustomOrderDeposit = dto.saleType === "custom_order_deposit";

      if (isCustomOrderDeposit) {
        if (!dto.customerName?.trim()) {
          throw new ValidationError("Nome do cliente é obrigatório para encomenda");
        }

        if (!dto.customOrder) {
          throw new ValidationError("Dados da encomenda são obrigatórios");
        }

        if (dto.customOrder.productAmount <= 0) {
          throw new ValidationError("Valor do produto deve ser maior que zero");
        }

        if (dto.customOrder.depositAmount <= 0) {
          throw new ValidationError("Valor do sinal deve ser maior que zero");
        }

        if (dto.customOrder.depositAmount > dto.customOrder.productAmount) {
          throw new ValidationError("Valor do sinal não pode ser maior que o valor do produto");
        }

        if (Number.isNaN(dto.customOrder.expectedDeliveryDate.getTime())) {
          throw new ValidationError("Data prevista para entrega inválida");
        }
      }

      if (discountAmount >= subtotal) {
        throw new ValidationError("Desconto não pode ser maior ou igual ao subtotal");
      }

      if (discountAmount > 0 && !dto.discountReason?.trim()) {
        throw new ValidationError("Informe o motivo do desconto");
      }

      total = subtotal - discountAmount;

      const paymentBreakdown = this.resolvePaymentBreakdown(
        dto.paymentMethod,
        total,
        dto.paymentBreakdown
      );

      const cashReceived =
        dto.paymentMethod === "cash" ? Number(dto.cashReceived ?? total) : null;
      const changeAmount =
        dto.paymentMethod === "cash" ? Number(cashReceived) - total : null;

      if (dto.paymentMethod === "cash" && Number(cashReceived) < total) {
        throw new ValidationError("Valor recebido em dinheiro é menor que o total");
      }

      if (isCustomOrderDeposit && dto.customOrder) {
        await this.customOrderRepository.create(
          {
            customerName: dto.customerName?.trim() ?? "",
            orderDate: new Date(),
            expectedDeliveryDate: dto.customOrder.expectedDeliveryDate,
            productType: dto.customOrder.productType.trim(),
            depositAmount: dto.customOrder.depositAmount,
            productAmount: dto.customOrder.productAmount,
            createdByUserId: userId,
          },
          conn
        );
      }

      const createdOrder = await this.posRepository.createOrder(
        conn,
        userId,
        total,
        subtotal,
        discountAmount,
        dto.discountReason?.trim() || null,
        discountAmount > 0 && !isCustomOrderDeposit ? userId : null,
        OrderStatus.PAID,
        "pos",
        dto.paymentMethod,
        userId,
        session.id,
        dto.customerName?.trim() ?? null,
        dto.customerPhone?.trim() ?? null,
        new Date(),
        cashReceived,
        changeAmount,
        paymentBreakdown.cash,
        paymentBreakdown.card,
        paymentBreakdown.pix
      );

      const orderId = createdOrder.insertId;

      for (const item of saleItems) {
        await this.posRepository.createOrderItem(
          conn,
          orderId,
          item.productId,
          item.quantity,
          item.unitPrice
        );

        await this.posRepository.decreaseStock(
          conn,
          item.productId,
          item.quantity
        );

        await this.stockMovementRepository.create(
          {
            productId: item.productId,
            userId,
            type: "sale_pos",
            quantityChange: -item.quantity,
            previousStock: item.previousStock,
            nextStock: item.previousStock - item.quantity,
            reason: isCustomOrderDeposit
              ? "Sinal de encomenda loja física"
              : "Venda loja física",
            referenceType: "order",
            referenceId: orderId,
          },
          conn
        );
      }

      await conn.commit();

      logger.info(`Venda POS criada: ${orderId}`);

      const sale = await this.posRepository.getSaleById(orderId);
      const items = await this.posRepository.getSaleItems(orderId);

      if (!sale) {
        throw new NotFoundError("Venda POS criada não encontrada");
      }

      return {
        ...sale,
        orderId,
        items,
      };
    } catch (error) {
      await conn.rollback();
      logger.error("Erro ao criar venda POS", { error });
      throw error;
    } finally {
      conn.release();
    }
  }

  async getSales(userId: number, role: UserRoleType, filters: { paymentMethod?: string; status?: string; cashSessionId?: number }) {
    const soldByUserId = role === "cashier" ? userId : undefined;
    return this.posRepository.getSales(
      soldByUserId,
      filters.paymentMethod,
      filters.status,
      filters.cashSessionId
    );
  }

  async getSaleById(orderId: number, userId: number, role: UserRoleType) {
    const sale = await this.posRepository.getSaleById(orderId);

    if (!sale) {
      throw new NotFoundError("Venda não encontrada");
    }

    if (role === "cashier" && sale.sold_by_user_id !== userId) {
      throw new NotFoundError("Venda não encontrada");
    }

    const items = await this.posRepository.getSaleItems(orderId);

    return {
      ...sale,
      items,
    };
  }

  async cancelSale(orderId: number) {
    const sale = await this.posRepository.getSaleById(orderId);

    if (!sale) {
      throw new NotFoundError("Venda não encontrada");
    }

    if (sale.status === OrderStatus.CANCELLED) {
      throw new ValidationError("Venda já cancelada");
    }

    if (sale.status !== OrderStatus.PAID) {
      throw new ValidationError("Somente vendas finalizadas podem ser canceladas");
    }

    const items = await this.posRepository.getSaleItems(orderId);

    if (!items.length) {
      throw new ValidationError("Itens da venda não encontrados");
    }

    const conn = await this.posRepository.getConnection();

    try {
      await conn.beginTransaction();

      const result = await this.posRepository.cancelSale(conn, orderId);

      if (result.affectedRows === 0) {
        throw new NotFoundError("Venda não encontrada");
      }

      for (const item of items) {
        const product = await this.posRepository.getProductByIdForUpdate(
          conn,
          item.product_id
        );

        if (!product) {
          throw new NotFoundError(`Produto não encontrado: ${item.product_id}`);
        }

        const previousStock = Number(product.stock);

        await this.posRepository.increaseStock(
          conn,
          item.product_id,
          item.quantity
        );

        await this.stockMovementRepository.create(
          {
            productId: item.product_id,
            userId: sale.sold_by_user_id,
            type: "sale_cancelled",
            quantityChange: item.quantity,
            previousStock,
            nextStock: previousStock + item.quantity,
            reason: "Cancelamento de venda loja física",
            referenceType: "order",
            referenceId: orderId,
          },
          conn
        );
      }

      await conn.commit();

      logger.info(`Venda POS cancelada: ${orderId}`);

      return {
        orderId,
        status: OrderStatus.CANCELLED,
        cancelled: true,
      };
    } catch (error) {
      await conn.rollback();
      logger.error("Erro ao cancelar venda POS", { error });
      throw error;
    } finally {
      conn.release();
    }
  }

  async getCurrentSession(userId: number) {
    const session = await this.posRepository.getOpenSessionByUser(userId);

    if (!session) {
      return null;
    }

    const movements = await this.posRepository.getCashMovements(session.id);

    return {
      ...this.withSessionTotals(session),
      movements,
    };
  }

  async getCashSessions(status: "open" | "closed" | "all" = "open") {
    const sessions = await this.posRepository.getCashSessions(status);

    return sessions.map((session) => this.withSessionTotals(session));
  }

  async getCashSessionById(sessionId: number) {
    const session = await this.posRepository.getSessionById(sessionId);

    if (!session) {
      throw new NotFoundError("Caixa não encontrado");
    }

    const movements = await this.posRepository.getCashMovements(session.id);
    const sales = await this.posRepository.getSales(
      undefined,
      undefined,
      undefined,
      session.id
    );

    return {
      ...this.withSessionTotals(session),
      movements,
      sales,
    };
  }

  async deleteCashSession(sessionId: number) {
    const session = await this.posRepository.getSessionById(sessionId);

    if (!session) {
      throw new NotFoundError("Caixa não encontrado");
    }

    const usage = await this.posRepository.getCashSessionUsage(sessionId);

    if (Number(usage.sales_count) > 0 || Number(usage.movements_count) > 0) {
      throw new ValidationError(
        "Não é possível apagar caixa com vendas ou movimentações. Cancele as vendas de teste antes de apagar o caixa."
      );
    }

    const conn = await this.posRepository.getConnection();

    try {
      await conn.beginTransaction();

      await this.posRepository.detachCancelledSalesFromCashSession(
        conn,
        sessionId
      );

      const result = await this.posRepository.deleteCashSession(conn, sessionId);

      if (result.affectedRows === 0) {
        throw new NotFoundError("Caixa não encontrado");
      }

      await conn.commit();
      logger.info(`Caixa POS apagado: ${sessionId}`);

      return { id: sessionId };
    } catch (error) {
      await conn.rollback();
      logger.error("Erro ao apagar caixa POS", { sessionId, error });
      throw error;
    } finally {
      conn.release();
    }
  }

  async openSession(dto: OpenCashSessionDTO, userId: number) {
    const existing = await this.posRepository.getOpenSessionByUser(userId);

    if (existing) {
      throw new ValidationError("Já existe um caixa aberto para este usuário");
    }

    const conn = await this.posRepository.getConnection();

    try {
      await conn.beginTransaction();

      const result = await this.posRepository.createCashSession(
        conn,
        userId,
        dto.openingAmount,
        dto.notes?.trim() || null
      );

      await conn.commit();

      const session = await this.posRepository.getSessionById(result.insertId);

      if (!session) {
        throw new NotFoundError("Caixa aberto não encontrado");
      }

      return this.withSessionTotals(session);
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  async closeCurrentSession(dto: CloseCashSessionDTO, userId: number) {
    const session = await this.posRepository.getOpenSessionByUser(userId);

    if (!session) {
      throw new NotFoundError("Nenhum caixa aberto encontrado");
    }

    const totals = this.withSessionTotals(session);
    const differenceAmount = dto.closingAmount - totals.expectedAmount;
    const conn = await this.posRepository.getConnection();

    try {
      await conn.beginTransaction();

      const result = await this.posRepository.closeCashSession(
        conn,
        session.id,
        userId,
        dto.closingAmount,
        totals.expectedAmount,
        differenceAmount,
        dto.notes?.trim() || session.notes
      );

      if (result.affectedRows === 0) {
        throw new NotFoundError("Caixa aberto não encontrado");
      }

      await conn.commit();

      const closedSession = await this.posRepository.getSessionById(session.id);

      if (!closedSession) {
        throw new NotFoundError("Caixa fechado não encontrado");
      }

      return this.withSessionTotals(closedSession);
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  private withSessionTotals<T extends {
    opening_amount: number;
    cash_sales_total: number;
    supply_total: number;
    withdrawal_total: number;
  }>(session: T) {
    const expectedAmount =
      Number(session.opening_amount) +
      Number(session.cash_sales_total) +
      Number(session.supply_total) -
      Number(session.withdrawal_total);

    return {
      ...session,
      expectedAmount,
    };
  }

  private resolvePaymentBreakdown(
    paymentMethod: CreatePosSaleDTO["paymentMethod"],
    total: number,
    paymentBreakdown?: CreatePosSaleDTO["paymentBreakdown"]
  ) {
    if (paymentMethod !== "mixed") {
      return {
        cash: paymentMethod === "cash" ? total : 0,
        card: paymentMethod === "card" ? total : 0,
        pix: paymentMethod === "pix" ? total : 0,
      };
    }

    const cash = this.toMoney(paymentBreakdown?.cash ?? 0);
    const card = this.toMoney(paymentBreakdown?.card ?? 0);
    const pix = this.toMoney(paymentBreakdown?.pix ?? 0);
    const paidTotal = this.toMoney(cash + card + pix);

    if (paidTotal !== this.toMoney(total)) {
      throw new ValidationError("A soma dos pagamentos precisa ser igual ao total");
    }

    if (cash === 0 && card === 0 && pix === 0) {
      throw new ValidationError("Informe ao menos uma forma de pagamento");
    }

    return { cash, card, pix };
  }

  private toMoney(value: number) {
    return Math.round(Number(value) * 100) / 100;
  }
}
