import { connection } from "../config/database.js";
import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";

export interface PosCustomOrderRow extends RowDataPacket {
  id: number;
  customer_name: string;
  order_date: Date;
  expected_delivery_date: Date;
  product_type: string;
  deposit_amount: number;
  product_amount: number;
  status: "pending" | "delivered" | "cancelled";
  created_by_user_id: number | null;
  created_by_user_name: string | null;
  created_at: Date;
}

export interface CreatePosCustomOrderData {
  customerName: string;
  orderDate: Date;
  expectedDeliveryDate: Date;
  productType: string;
  depositAmount: number;
  productAmount: number;
  createdByUserId: number;
}

export class PosCustomOrderRepository {
  async create(
    data: CreatePosCustomOrderData,
    conn?: PoolConnection
  ): Promise<ResultSetHeader> {
    const executor = conn ?? connection;
    const [result] = (await executor.query(
      `INSERT INTO pos_custom_orders
        (customer_name, order_date, expected_delivery_date, product_type,
         deposit_amount, product_amount, created_by_user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.customerName,
        data.orderDate,
        data.expectedDeliveryDate,
        data.productType,
        data.depositAmount,
        data.productAmount,
        data.createdByUserId,
      ]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async findAll(): Promise<PosCustomOrderRow[]> {
    const [rows] = (await connection.query(
      `SELECT pos_custom_orders.id,
              pos_custom_orders.customer_name,
              pos_custom_orders.order_date,
              pos_custom_orders.expected_delivery_date,
              pos_custom_orders.product_type,
              pos_custom_orders.deposit_amount,
              pos_custom_orders.product_amount,
              pos_custom_orders.status,
              pos_custom_orders.created_by_user_id,
              users.name AS created_by_user_name,
              pos_custom_orders.created_at
       FROM pos_custom_orders
       LEFT JOIN users ON users.id = pos_custom_orders.created_by_user_id
       ORDER BY pos_custom_orders.expected_delivery_date ASC,
                pos_custom_orders.created_at DESC`
    )) as [PosCustomOrderRow[], unknown];

    return rows;
  }
}
