import { connection } from "../config/database.js";
import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";

export interface PosProductRow extends RowDataPacket {
  active: number;
  id: number;
  sku: string | null;
  barcode: string | null;
  name: string;
  image_url: string | null;
  physical_price: number;
  stock: number;
}

export interface PosSaleRow extends RowDataPacket {
  id: number;
  user_id: number;
  sold_by_user_id: number | null;
  sold_by_user_name: string | null;
  pos_cash_session_id: number | null;
  total: number;
  subtotal: number | null;
  discount_amount: number;
  discount_reason: string | null;
  discount_authorized_by_user_id: number | null;
  discount_authorized_by_user_name: string | null;
  status: string;
  source: string;
  payment_method: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  paid_at: Date | null;
  cash_received: number | null;
  change_amount: number | null;
  payment_cash_amount: number;
  payment_card_amount: number;
  payment_pix_amount: number;
  cancelled_at: Date | null;
  created_at: Date;
}

export interface CashSessionRow extends RowDataPacket {
  id: number;
  opened_by_user_id: number;
  opened_by_user_name: string | null;
  closed_by_user_id: number | null;
  closed_by_user_name: string | null;
  opening_amount: number;
  closing_amount: number | null;
  expected_amount: number | null;
  difference_amount: number | null;
  notes: string | null;
  opened_at: Date;
  closed_at: Date | null;
  cash_sales_total: number;
  card_sales_total: number;
  pix_sales_total: number;
  supply_total: number;
  withdrawal_total: number;
  sales_count?: number;
}

export interface CashMovementRow extends RowDataPacket {
  id: number;
  session_id: number;
  user_id: number;
  user_name: string | null;
  type: "supply" | "withdrawal";
  amount: number;
  reason: string | null;
  created_at: Date;
}

export interface OrderItemDetailsRow extends RowDataPacket {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  price: number;
  name: string;
  image_url: string | null;
}

export interface CashSessionUsageRow extends RowDataPacket {
  sales_count: number;
  movements_count: number;
}

export interface CashSessionUsage {
  sales_count: number;
  movements_count: number;
}

export default class PosRepository {
  async getConnection(): Promise<PoolConnection> {
    return await connection.getConnection();
  }

  async getProductByIdForUpdate(
    conn: PoolConnection,
    productId: number
  ): Promise<PosProductRow | null> {
    const [rows] = (await conn.query(
      `SELECT id, sku, barcode, name, image_url, physical_price, stock, active
       FROM products
       WHERE id = ?
       FOR UPDATE`,
      [productId]
    )) as [PosProductRow[], unknown];

    return rows[0] ?? null;
  }

  async createOrder(
    conn: PoolConnection,
    userId: number,
    total: number,
    subtotal: number,
    discountAmount: number,
    discountReason: string | null,
    discountAuthorizedByUserId: number | null,
    status: string,
    source: string,
    paymentMethod: string,
    soldByUserId: number,
    cashSessionId: number,
    customerName: string | null,
    customerPhone: string | null,
    paidAt: Date,
    cashReceived: number | null,
    changeAmount: number | null,
    paymentCashAmount: number,
    paymentCardAmount: number,
    paymentPixAmount: number
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `INSERT INTO orders
        (user_id, address_id, total, subtotal, discount_amount, discount_reason,
         discount_authorized_by_user_id, status, source, payment_method, sold_by_user_id,
         pos_cash_session_id, customer_name, customer_phone, paid_at, cash_received, change_amount,
         payment_cash_amount, payment_card_amount, payment_pix_amount)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        total,
        subtotal,
        discountAmount,
        discountReason,
        discountAuthorizedByUserId,
        status,
        source,
        paymentMethod,
        soldByUserId,
        cashSessionId,
        customerName,
        customerPhone,
        paidAt,
        cashReceived,
        changeAmount,
        paymentCashAmount,
        paymentCardAmount,
        paymentPixAmount,
      ]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async createOrderItem(
    conn: PoolConnection,
    orderId: number,
    productId: number,
    quantity: number,
    price: number
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `INSERT INTO order_items
        (order_id, product_id, quantity, price, product_name, product_image, unit_cost)
       SELECT ?, id, ?, ?, name, image_url, cost_price FROM products WHERE id = ?`,
      [orderId, quantity, price, productId]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async decreaseStock(
    conn: PoolConnection,
    productId: number,
    quantity: number
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `UPDATE products
       SET stock = stock - ?
       WHERE id = ?`,
      [quantity, productId]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async increaseStock(
    conn: PoolConnection,
    productId: number,
    quantity: number
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `UPDATE products
       SET stock = stock + ?
       WHERE id = ?`,
      [quantity, productId]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async getSales(
    soldByUserId?: number,
    paymentMethod?: string,
    status?: string,
    cashSessionId?: number
  ): Promise<PosSaleRow[]> {
    const conditions: string[] = ["orders.source = 'pos'"];
    const params: unknown[] = [];

    if (soldByUserId !== undefined) {
      conditions.push("orders.sold_by_user_id = ?");
      params.push(soldByUserId);
    }

    if (paymentMethod) {
      conditions.push("orders.payment_method = ?");
      params.push(paymentMethod);
    }

    if (status) {
      conditions.push("orders.status = ?");
      params.push(status);
    }

    if (cashSessionId !== undefined) {
      conditions.push("orders.pos_cash_session_id = ?");
      params.push(cashSessionId);
    }

    const [rows] = (await connection.query(
      `SELECT orders.id,
              orders.user_id,
              orders.sold_by_user_id,
              users.name AS sold_by_user_name,
              orders.pos_cash_session_id,
              orders.total,
              orders.subtotal,
              orders.discount_amount,
              orders.discount_reason,
              orders.discount_authorized_by_user_id,
              discount_users.name AS discount_authorized_by_user_name,
              orders.status,
              orders.source,
              orders.payment_method,
              orders.customer_name,
              orders.customer_phone,
              orders.paid_at,
              orders.cash_received,
              orders.change_amount,
              orders.payment_cash_amount,
              orders.payment_card_amount,
              orders.payment_pix_amount,
              orders.cancelled_at,
              orders.created_at
       FROM orders
       LEFT JOIN users ON users.id = orders.sold_by_user_id
       LEFT JOIN users AS discount_users ON discount_users.id = orders.discount_authorized_by_user_id
       WHERE ${conditions.join(" AND ")}
       ORDER BY orders.created_at DESC`,
      params
    )) as [PosSaleRow[], unknown];

    return rows;
  }

  async getSaleById(orderId: number): Promise<PosSaleRow | null> {
    const [rows] = (await connection.query(
      `SELECT orders.id,
              orders.user_id,
              orders.sold_by_user_id,
              users.name AS sold_by_user_name,
              orders.pos_cash_session_id,
              orders.total,
              orders.subtotal,
              orders.discount_amount,
              orders.discount_reason,
              orders.discount_authorized_by_user_id,
              discount_users.name AS discount_authorized_by_user_name,
              orders.status,
              orders.source,
              orders.payment_method,
              orders.customer_name,
              orders.customer_phone,
              orders.paid_at,
              orders.cash_received,
              orders.change_amount,
              orders.payment_cash_amount,
              orders.payment_card_amount,
              orders.payment_pix_amount,
              orders.cancelled_at,
              orders.created_at
       FROM orders
       LEFT JOIN users ON users.id = orders.sold_by_user_id
       LEFT JOIN users AS discount_users ON discount_users.id = orders.discount_authorized_by_user_id
       WHERE orders.id = ?
         AND orders.source = 'pos'
       LIMIT 1`,
      [orderId]
    )) as [PosSaleRow[], unknown];

    return rows[0] ?? null;
  }

  async getSaleItems(orderId: number): Promise<OrderItemDetailsRow[]> {
    const [rows] = (await connection.query(
      `SELECT order_items.id,
              order_items.order_id,
              order_items.product_id,
              order_items.quantity,
              order_items.price,
              COALESCE(order_items.product_name, products.name) AS name,
              COALESCE(order_items.product_image, products.image_url) AS image_url
       FROM order_items
       JOIN products ON products.id = order_items.product_id
       WHERE order_items.order_id = ?`,
      [orderId]
    )) as [OrderItemDetailsRow[], unknown];

    return rows;
  }

  async cancelSale(
    conn: PoolConnection,
    orderId: number
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `UPDATE orders
       SET status = 'cancelled', cancelled_at = NOW()
       WHERE id = ?
         AND source = 'pos'`,
      [orderId]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async getOpenSessionByUser(userId: number): Promise<CashSessionRow | null> {
    const [rows] = (await connection.query(
      `SELECT sessions.*,
              opened_by.name AS opened_by_user_name,
              closed_by.name AS closed_by_user_name,
              COALESCE(SUM(CASE WHEN orders.status <> 'cancelled' THEN orders.payment_cash_amount ELSE 0 END), 0) AS cash_sales_total,
              COALESCE(SUM(CASE WHEN orders.status <> 'cancelled' THEN orders.payment_card_amount ELSE 0 END), 0) AS card_sales_total,
              COALESCE(SUM(CASE WHEN orders.status <> 'cancelled' THEN orders.payment_pix_amount ELSE 0 END), 0) AS pix_sales_total,
              COUNT(DISTINCT CASE WHEN orders.status <> 'cancelled' THEN orders.id END) AS sales_count,
              COALESCE((SELECT SUM(amount) FROM pos_cash_movements WHERE session_id = sessions.id AND type = 'supply'), 0) AS supply_total,
              COALESCE((SELECT SUM(amount) FROM pos_cash_movements WHERE session_id = sessions.id AND type = 'withdrawal'), 0) AS withdrawal_total
       FROM pos_cash_sessions AS sessions
       JOIN users AS opened_by ON opened_by.id = sessions.opened_by_user_id
       LEFT JOIN users AS closed_by ON closed_by.id = sessions.closed_by_user_id
       LEFT JOIN orders ON orders.pos_cash_session_id = sessions.id
       WHERE sessions.opened_by_user_id = ?
         AND sessions.closed_at IS NULL
       GROUP BY sessions.id
       LIMIT 1`,
      [userId]
    )) as [CashSessionRow[], unknown];

    return rows[0] ?? null;
  }

  async getSessionById(sessionId: number): Promise<CashSessionRow | null> {
    const [rows] = (await connection.query(
      `SELECT sessions.*,
              opened_by.name AS opened_by_user_name,
              closed_by.name AS closed_by_user_name,
              COALESCE(SUM(CASE WHEN orders.status <> 'cancelled' THEN orders.payment_cash_amount ELSE 0 END), 0) AS cash_sales_total,
              COALESCE(SUM(CASE WHEN orders.status <> 'cancelled' THEN orders.payment_card_amount ELSE 0 END), 0) AS card_sales_total,
              COALESCE(SUM(CASE WHEN orders.status <> 'cancelled' THEN orders.payment_pix_amount ELSE 0 END), 0) AS pix_sales_total,
              COUNT(DISTINCT CASE WHEN orders.status <> 'cancelled' THEN orders.id END) AS sales_count,
              COALESCE((SELECT SUM(amount) FROM pos_cash_movements WHERE session_id = sessions.id AND type = 'supply'), 0) AS supply_total,
              COALESCE((SELECT SUM(amount) FROM pos_cash_movements WHERE session_id = sessions.id AND type = 'withdrawal'), 0) AS withdrawal_total
       FROM pos_cash_sessions AS sessions
       JOIN users AS opened_by ON opened_by.id = sessions.opened_by_user_id
       LEFT JOIN users AS closed_by ON closed_by.id = sessions.closed_by_user_id
       LEFT JOIN orders ON orders.pos_cash_session_id = sessions.id
       WHERE sessions.id = ?
       GROUP BY sessions.id
       LIMIT 1`,
      [sessionId]
    )) as [CashSessionRow[], unknown];

    return rows[0] ?? null;
  }

  async getCashSessions(status: "open" | "closed" | "all" = "open"): Promise<CashSessionRow[]> {
    const conditions: string[] = [];

    if (status === "open") {
      conditions.push("sessions.closed_at IS NULL");
    }

    if (status === "closed") {
      conditions.push("sessions.closed_at IS NOT NULL");
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rows] = (await connection.query(
      `SELECT sessions.*,
              opened_by.name AS opened_by_user_name,
              closed_by.name AS closed_by_user_name,
              COALESCE(SUM(CASE WHEN orders.status <> 'cancelled' THEN orders.payment_cash_amount ELSE 0 END), 0) AS cash_sales_total,
              COALESCE(SUM(CASE WHEN orders.status <> 'cancelled' THEN orders.payment_card_amount ELSE 0 END), 0) AS card_sales_total,
              COALESCE(SUM(CASE WHEN orders.status <> 'cancelled' THEN orders.payment_pix_amount ELSE 0 END), 0) AS pix_sales_total,
              COUNT(DISTINCT CASE WHEN orders.status <> 'cancelled' THEN orders.id END) AS sales_count,
              COALESCE((SELECT SUM(amount) FROM pos_cash_movements WHERE session_id = sessions.id AND type = 'supply'), 0) AS supply_total,
              COALESCE((SELECT SUM(amount) FROM pos_cash_movements WHERE session_id = sessions.id AND type = 'withdrawal'), 0) AS withdrawal_total
       FROM pos_cash_sessions AS sessions
       JOIN users AS opened_by ON opened_by.id = sessions.opened_by_user_id
       LEFT JOIN users AS closed_by ON closed_by.id = sessions.closed_by_user_id
       LEFT JOIN orders ON orders.pos_cash_session_id = sessions.id
       ${where}
       GROUP BY sessions.id
       ORDER BY sessions.opened_at DESC`
    )) as [CashSessionRow[], unknown];

    return rows;
  }

  async getCashSessionUsage(sessionId: number): Promise<CashSessionUsage> {
    const [rows] = (await connection.query(
      `SELECT
         COUNT(DISTINCT CASE WHEN orders.status <> 'cancelled' THEN orders.id END) AS sales_count,
         COUNT(DISTINCT movements.id) AS movements_count
       FROM pos_cash_sessions AS sessions
       LEFT JOIN orders ON orders.pos_cash_session_id = sessions.id
       LEFT JOIN pos_cash_movements AS movements ON movements.session_id = sessions.id
       WHERE sessions.id = ?`,
      [sessionId]
    )) as [CashSessionUsageRow[], unknown];

    return {
      sales_count: Number(rows[0]?.sales_count ?? 0),
      movements_count: Number(rows[0]?.movements_count ?? 0),
    };
  }

  async detachCancelledSalesFromCashSession(
    conn: PoolConnection,
    sessionId: number
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `UPDATE orders
       SET pos_cash_session_id = NULL
       WHERE pos_cash_session_id = ?
         AND status = 'cancelled'`,
      [sessionId]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async deleteCashSession(
    conn: PoolConnection,
    sessionId: number
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `DELETE FROM pos_cash_sessions
       WHERE id = ?`,
      [sessionId]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async createCashSession(
    conn: PoolConnection,
    userId: number,
    openingAmount: number,
    notes: string | null
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `INSERT INTO pos_cash_sessions
        (opened_by_user_id, opening_amount, notes)
       VALUES (?, ?, ?)`,
      [userId, openingAmount, notes]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async closeCashSession(
    conn: PoolConnection,
    sessionId: number,
    userId: number,
    closingAmount: number,
    expectedAmount: number,
    differenceAmount: number,
    notes: string | null
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `UPDATE pos_cash_sessions
       SET closed_by_user_id = ?,
           closing_amount = ?,
           expected_amount = ?,
           difference_amount = ?,
           notes = ?,
           closed_at = NOW()
       WHERE id = ?
         AND closed_at IS NULL`,
      [userId, closingAmount, expectedAmount, differenceAmount, notes, sessionId]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async getCashMovements(sessionId: number): Promise<CashMovementRow[]> {
    const [rows] = (await connection.query(
      `SELECT movements.id,
              movements.session_id,
              movements.user_id,
              users.name AS user_name,
              movements.type,
              movements.amount,
              movements.reason,
              movements.created_at
       FROM pos_cash_movements AS movements
       JOIN users ON users.id = movements.user_id
       WHERE movements.session_id = ?
       ORDER BY movements.created_at DESC`,
      [sessionId]
    )) as [CashMovementRow[], unknown];

    return rows;
  }
}
