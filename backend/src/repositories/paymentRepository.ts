import { connection } from "../config/database.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

export interface PaymentRow extends RowDataPacket {
  id: number;
  payment_id: string;
  provider_payment_id: string | null;
  order_id: number;
  method: string;
  amount: number;
  status: string;
  description: string | null;
  user_id: number;
  created_at: Date;
  updated_at: Date;
}

export default class PaymentRepository {
  async create(
    orderId: number,
    paymentId: string | number,
    method: string,
    amount: number,
    status: string,
    description: string
  ): Promise<ResultSetHeader> {
    const [result] = (await connection.query(
      `INSERT INTO payments
        (order_id, payment_id, method, amount, status, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [orderId, paymentId, method, amount, status, description]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async createIfNotExists(
    orderId: number,
    paymentId: string | number,
    method: string,
    amount: number,
    status: string,
    description: string
  ): Promise<ResultSetHeader> {
    const existing = await this.findByPaymentId(paymentId);

    if (existing) {
      return {
        affectedRows: 0,
        changedRows: 0,
        fieldCount: 0,
        info: "",
        insertId: existing.id,
        serverStatus: 0,
        warningStatus: 0,
      } as ResultSetHeader;
    }

    return this.create(orderId, paymentId, method, amount, status, description);
  }

  async findByIdForUser(
    id: number | string,
    userId: number
  ): Promise<PaymentRow | null> {
    return this.findByReferenceForUser(id, userId);
  }

  async findByReferenceForUser(
    reference: number | string,
    userId: number
  ): Promise<PaymentRow | null> {
    const numericId = Number(reference);
    const localId = Number.isInteger(numericId) && numericId > 0 ? numericId : -1;

    const [rows] = (await connection.query(
      `SELECT payments.*, orders.user_id
       FROM payments
       JOIN orders ON orders.id = payments.order_id
       WHERE (payments.payment_id = ? OR payments.id = ?)
         AND orders.user_id = ?
       ORDER BY CASE WHEN payments.payment_id = ? THEN 0 ELSE 1 END
       LIMIT 1`,
      [String(reference), localId, userId, String(reference)]
    )) as [PaymentRow[], unknown];

    return rows[0] ?? null;
  }

  async findByPaymentId(paymentId: string | number): Promise<PaymentRow | null> {
    const [rows] = (await connection.query(
      `SELECT payments.*, orders.user_id
       FROM payments
       JOIN orders ON orders.id = payments.order_id
       WHERE payments.payment_id = ? OR payments.provider_payment_id = ?
       LIMIT 1`,
      [String(paymentId), String(paymentId)]
    )) as [PaymentRow[], unknown];

    return rows[0] ?? null;
  }

  async findByOrderId(orderId: number): Promise<PaymentRow | null> {
    const [rows] = (await connection.query(
      `SELECT payments.*, orders.user_id
       FROM payments
       JOIN orders ON orders.id = payments.order_id
       WHERE payments.order_id = ?
       ORDER BY payments.id DESC
       LIMIT 1`,
      [orderId]
    )) as [PaymentRow[], unknown];

    return rows[0] ?? null;
  }
}
