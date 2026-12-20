import { connection } from "../config/database.js";
import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";

export type StockMovementType =
  | "entry"
  | "sale_online"
  | "sale_pos"
  | "sale_cancelled"
  | "adjustment"
  | "loss"
  | "inventory";

export interface StockMovementRow extends RowDataPacket {
  id: number;
  product_id: number;
  product_name: string;
  user_id: number | null;
  user_name: string | null;
  type: StockMovementType;
  quantity_change: number;
  previous_stock: number;
  next_stock: number;
  reason: string | null;
  reference_type: string | null;
  reference_id: number | null;
  created_at: Date;
}

export interface CreateStockMovementDTO {
  productId: number;
  userId?: number | null;
  type: StockMovementType;
  quantityChange: number;
  previousStock: number;
  nextStock: number;
  reason?: string | null;
  referenceType?: string | null;
  referenceId?: number | null;
}

export class StockMovementRepository {
  async getConnection(): Promise<PoolConnection> {
    return connection.getConnection();
  }

  async create(
    data: CreateStockMovementDTO,
    conn?: PoolConnection
  ): Promise<ResultSetHeader> {
    const executor = conn ?? connection;
    const [result] = (await executor.query(
      `INSERT INTO stock_movements
        (product_id, user_id, type, quantity_change, previous_stock, next_stock,
         reason, reference_type, reference_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.productId,
        data.userId ?? null,
        data.type,
        data.quantityChange,
        data.previousStock,
        data.nextStock,
        data.reason ?? null,
        data.referenceType ?? null,
        data.referenceId ?? null,
      ]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async findAll(filters: {
    productId?: number;
    type?: StockMovementType;
    limit: number;
  }): Promise<StockMovementRow[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.productId !== undefined) {
      conditions.push("stock_movements.product_id = ?");
      params.push(filters.productId);
    }

    if (filters.type) {
      conditions.push("stock_movements.type = ?");
      params.push(filters.type);
    }

    params.push(filters.limit);

    const [rows] = (await connection.query(
      `SELECT stock_movements.id,
              stock_movements.product_id,
              products.name AS product_name,
              stock_movements.user_id,
              users.name AS user_name,
              stock_movements.type,
              stock_movements.quantity_change,
              stock_movements.previous_stock,
              stock_movements.next_stock,
              stock_movements.reason,
              stock_movements.reference_type,
              stock_movements.reference_id,
              stock_movements.created_at
       FROM stock_movements
       JOIN products ON products.id = stock_movements.product_id
       LEFT JOIN users ON users.id = stock_movements.user_id
       ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
       ORDER BY stock_movements.created_at DESC
       LIMIT ?`,
      params
    )) as [StockMovementRow[], unknown];

    return rows;
  }
}
