import { connection } from "../config/database.js";
import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";

export interface OrderCartItemRow extends RowDataPacket {
  product_id: number;
  quantity: number;
  price: number;
}

export interface ProductStockRow extends RowDataPacket {
  stock: number;
}

export interface PublicCheckoutProductRow extends RowDataPacket {
  id: number;
  name: string;
  price: number;
  stock: number;
}

export interface OrderPaymentRow extends RowDataPacket {
  id: number;
  user_id: number;
  total: number;
  status: string;
  created_at: Date;
}

export interface AdminOrderRow extends RowDataPacket {
  id: number;
  user_id: number | null;
  user_name: string | null;
  user_email: string | null;
  total: number;
  subtotal: number | null;
  discount_amount: number;
  delivery_fee: number;
  payment_fee: number;
  status: string;
  source: string;
  payment_method: string | null;
  fulfillment_type: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  delivery_address_text: string | null;
  online_order_notes: string | null;
  online_order_token: string | null;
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

export default class OrderRepository {
  async getConnection(): Promise<PoolConnection> {
    return await connection.getConnection();
  }

  async getCartItemsForCheckout(
    conn: PoolConnection,
    userId: number,
  ): Promise<OrderCartItemRow[]> {
    const [rows] = (await conn.query(
      `SELECT cart_items.product_id,
              cart_items.quantity,
              products.price
       FROM cart_items
       JOIN products
         ON products.id = cart_items.product_id
       WHERE cart_items.user_id = ? ORDER BY cart_items.product_id FOR UPDATE`,
      [userId],
    )) as [OrderCartItemRow[], unknown];

    return rows;
  }

  async getProductStockForUpdate(
    conn: PoolConnection,
    productId: number,
  ): Promise<ProductStockRow | null> {
    const [rows] = (await conn.query(
      `SELECT stock
       FROM products
       WHERE id = ? AND active = TRUE
       FOR UPDATE`,
      [productId],
    )) as [ProductStockRow[], unknown];

    return rows[0] ?? null;
  }

  async findCheckout(conn: PoolConnection, userId: number, key: string) {
    const [rows] = await conn.query<OrderPaymentRow[]>(
      "SELECT id,total,status FROM orders WHERE user_id=? AND online_idempotency_key=? FOR UPDATE",
      [userId, key],
    );
    return rows[0];
  }

  async createOrder(
    conn: PoolConnection,
    userId: number,
    total: number,
    status: string,
    checkoutKey?: string,
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `INSERT INTO orders
        (user_id, subtotal, total, status, fulfillment_type, online_idempotency_key)
       VALUES (?, ?, ?, ?, 'pickup', ?)`,
      [userId, total, total, status, checkoutKey ?? null],
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async getProductForPublicCheckout(
    conn: PoolConnection,
    productId: number,
  ): Promise<PublicCheckoutProductRow | null> {
    const [rows] = (await conn.query(
      `SELECT id, name, price, stock
       FROM products
       WHERE id = ?
         AND active = TRUE
       FOR UPDATE`,
      [productId],
    )) as [PublicCheckoutProductRow[], unknown];

    return rows[0] ?? null;
  }

  async createPublicOrder(
    conn: PoolConnection,
    data: {
      total: number;
      subtotal: number;
      discountAmount: number;
      deliveryFee: number;
      paymentFee: number;
      status: string;
      paymentMethod: string;
      customerName: string;
      customerPhone: string;
      customerEmail: string | null;
      fulfillmentType: string;
      addressText: string | null;
      notes: string | null;
      cashReceived: number | null;
      changeAmount: number | null;
      onlineOrderToken: string;
      idempotencyKey: string;
    },
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `INSERT INTO orders
        (user_id, address_id, total, subtotal, discount_amount, delivery_fee, payment_fee,
         status, source, payment_method, fulfillment_type, customer_name,
         customer_phone, customer_email, delivery_address_text, online_order_notes,
         cash_received, change_amount, online_order_token, online_idempotency_key)
       VALUES
        (NULL, NULL, ?, ?, ?, ?, ?, ?, 'online', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.total,
        data.subtotal,
        data.discountAmount,
        data.deliveryFee,
        data.paymentFee,
        data.status,
        data.paymentMethod,
        data.fulfillmentType,
        data.customerName,
        data.customerPhone,
        data.customerEmail,
        data.addressText,
        data.notes,
        data.cashReceived,
        data.changeAmount,
        data.onlineOrderToken,
        data.idempotencyKey,
      ],
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async createOrderItem(
    conn: PoolConnection,
    orderId: number,
    productId: number,
    quantity: number,
    price: number,
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `INSERT INTO order_items
        (order_id, product_id, quantity, price, product_name, product_image, unit_cost)
       SELECT ?, id, ?, ?, name, image_url, cost_price FROM products WHERE id = ?`,
      [orderId, quantity, price, productId],
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async decreaseStock(
    conn: PoolConnection,
    productId: number,
    quantity: number,
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `UPDATE products
       SET stock = stock - ?
       WHERE id = ?`,
      [quantity, productId],
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async clearCart(
    conn: PoolConnection,
    userId: number,
  ): Promise<ResultSetHeader> {
    const [result] = (await conn.query(
      `DELETE FROM cart_items
       WHERE user_id = ?`,
      [userId],
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async getOrdersByUser(userId: number): Promise<OrderPaymentRow[]> {
    const [orders] = (await connection.query(
      `SELECT *
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [userId],
    )) as [OrderPaymentRow[], unknown];

    return orders;
  }

  async getAllOrders(source?: "online" | "pos"): Promise<AdminOrderRow[]> {
    const sourceFilter = source ? "WHERE orders.source = ?" : "";
    const params = source ? [source] : [];

    const [rows] = (await connection.query(
      `SELECT orders.id,
              orders.user_id,
              users.name AS user_name,
              users.email AS user_email,
              orders.total,
              orders.status,
              orders.source,
              orders.customer_name,
              orders.customer_phone,
              orders.subtotal,
              orders.discount_amount,
              orders.delivery_fee,
              orders.payment_fee,
              orders.payment_method,
              orders.fulfillment_type,
              orders.customer_email,
              orders.delivery_address_text,
              orders.online_order_notes,
              orders.online_order_token,
              orders.created_at
       FROM orders
       LEFT JOIN users
         ON users.id = orders.user_id
       ${sourceFilter}
       ORDER BY orders.created_at DESC`,
      params,
    )) as [AdminOrderRow[], unknown];

    return rows;
  }

  async getOrderByIdForAdmin(orderId: number): Promise<AdminOrderRow | null> {
    const [rows] = (await connection.query(
      `SELECT orders.id,
              orders.user_id,
              users.name AS user_name,
              users.email AS user_email,
              orders.total,
              orders.status,
              orders.source,
              orders.customer_name,
              orders.customer_phone,
              orders.subtotal,
              orders.discount_amount,
              orders.delivery_fee,
              orders.payment_fee,
              orders.payment_method,
              orders.fulfillment_type,
              orders.customer_email,
              orders.delivery_address_text,
              orders.online_order_notes,
              orders.online_order_token,
              orders.created_at
       FROM orders
       LEFT JOIN users
         ON users.id = orders.user_id
       WHERE orders.id = ?
       LIMIT 1`,
      [orderId],
    )) as [AdminOrderRow[], unknown];

    return rows[0] ?? null;
  }

  async getOrderByIdForUser(
    orderId: number,
    userId: number,
  ): Promise<OrderPaymentRow | null> {
    const [rows] = (await connection.query(
      `SELECT id,
              user_id,
              fulfillment_type,
              (SELECT payment_id FROM payments WHERE payments.order_id=orders.id ORDER BY payments.id DESC LIMIT 1) AS paymentId,
              (SELECT method FROM payments WHERE payments.order_id=orders.id ORDER BY payments.id DESC LIMIT 1) AS paymentMethod,
              (SELECT status FROM payments WHERE payments.order_id=orders.id ORDER BY payments.id DESC LIMIT 1) AS paymentStatus,
              total,
              status,
              created_at
       FROM orders
       WHERE id = ?
         AND user_id = ?`,
      [orderId, userId],
    )) as [OrderPaymentRow[], unknown];

    return rows[0] ?? null;
  }

  async findByIdForUser(
    orderId: number,
    userId: number,
  ): Promise<OrderPaymentRow | null> {
    const [rows] = (await connection.query(
      `SELECT id,
              user_id,
              total,
              status,
              created_at
       FROM orders
       WHERE id = ?
         AND user_id = ?`,
      [orderId, userId],
    )) as [OrderPaymentRow[], unknown];

    return rows[0] ?? null;
  }

  async findPublicOrderByToken(token: string): Promise<AdminOrderRow | null> {
    const [rows] = (await connection.query(
      `SELECT orders.id,
              orders.user_id,
              users.name AS user_name,
              users.email AS user_email,
              orders.total,
              orders.subtotal,
              orders.discount_amount,
              orders.delivery_fee,
              orders.payment_fee,
              orders.status,
              orders.source,
              orders.payment_method,
              orders.fulfillment_type,
              orders.customer_name,
              orders.customer_phone,
              orders.customer_email,
              orders.delivery_address_text,
              orders.online_order_notes,
              orders.online_order_token,
              orders.created_at
       FROM orders
       LEFT JOIN users
         ON users.id = orders.user_id
       WHERE orders.online_order_token = ?
         AND orders.source = 'online'
       LIMIT 1`,
      [token],
    )) as [AdminOrderRow[], unknown];

    return rows[0] ?? null;
  }

  async findPublicOrderByTokenOrId(
    reference: string | number,
  ): Promise<AdminOrderRow | null> {
    const numericId = Number(reference);
    const orderId =
      Number.isInteger(numericId) && numericId > 0 ? numericId : -1;

    const [rows] = (await connection.query(
      `SELECT orders.id,
              orders.user_id,
              users.name AS user_name,
              users.email AS user_email,
              orders.total,
              orders.subtotal,
              orders.discount_amount,
              orders.delivery_fee,
              orders.payment_fee,
              orders.status,
              orders.source,
              orders.payment_method,
              orders.fulfillment_type,
              orders.customer_name,
              orders.customer_phone,
              orders.customer_email,
              orders.delivery_address_text,
              orders.online_order_notes,
              orders.online_order_token,
              orders.created_at
       FROM orders
       LEFT JOIN users
         ON users.id = orders.user_id
       WHERE (orders.id = ? OR orders.online_order_token = ?)
         AND orders.source = 'online'
       LIMIT 1`,
      [orderId, String(reference)],
    )) as [AdminOrderRow[], unknown];

    return rows[0] ?? null;
  }

  async findPublicOrderByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<AdminOrderRow | null> {
    const [rows] = (await connection.query(
      `SELECT orders.id,
              orders.user_id,
              users.name AS user_name,
              users.email AS user_email,
              orders.total,
              orders.subtotal,
              orders.discount_amount,
              orders.delivery_fee,
              orders.payment_fee,
              orders.status,
              orders.source,
              orders.payment_method,
              orders.fulfillment_type,
              orders.customer_name,
              orders.customer_phone,
              orders.customer_email,
              orders.delivery_address_text,
              orders.online_order_notes,
              orders.online_order_token,
              orders.created_at
       FROM orders
       LEFT JOIN users
         ON users.id = orders.user_id
       WHERE orders.online_idempotency_key = ?
         AND orders.source = 'online'
       LIMIT 1`,
      [idempotencyKey],
    )) as [AdminOrderRow[], unknown];

    return rows[0] ?? null;
  }

  async getOrderItems(orderId: number): Promise<OrderItemDetailsRow[]> {
    const [rows] = (await connection.query(
      `SELECT order_items.id,
              order_items.order_id,
              order_items.product_id,
              order_items.quantity,
              order_items.price,
              COALESCE(order_items.product_name, products.name) AS name,
              COALESCE(order_items.product_image, products.image_url) AS image_url
       FROM order_items
       JOIN products
         ON products.id = order_items.product_id
       WHERE order_items.order_id = ?`,
      [orderId],
    )) as [OrderItemDetailsRow[], unknown];

    return rows;
  }
}
