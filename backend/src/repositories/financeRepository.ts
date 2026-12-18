import { connection } from "../config/database.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

export type FinanceEntryType = "income" | "expense" | "payable" | "receivable";
export type FinanceEntryStatus = "pending" | "paid" | "cancelled";

export interface FinanceEntryRow extends RowDataPacket {
  id: number;
  type: FinanceEntryType;
  category: string;
  description: string;
  amount: number;
  due_date: Date | null;
  paid_at: Date | null;
  status: FinanceEntryStatus;
  created_by_user_id: number | null;
  created_by_user_name: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface CreateFinanceEntryData {
  type: FinanceEntryType;
  category: string;
  description: string;
  amount: number;
  dueDate?: Date | null;
  paidAt?: Date | null;
  status: FinanceEntryStatus;
  createdByUserId: number;
}

export class FinanceRepository {
  async create(data: CreateFinanceEntryData): Promise<ResultSetHeader> {
    const [result] = (await connection.query(
      `INSERT INTO finance_entries
        (type, category, description, amount, due_date, paid_at, status, created_by_user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.type,
        data.category,
        data.description,
        data.amount,
        data.dueDate ?? null,
        data.paidAt ?? null,
        data.status,
        data.createdByUserId,
      ]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async findAll(filters: {
    type?: FinanceEntryType;
    status?: FinanceEntryStatus;
    limit: number;
  }): Promise<FinanceEntryRow[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.type) {
      conditions.push("finance_entries.type = ?");
      params.push(filters.type);
    }

    if (filters.status) {
      conditions.push("finance_entries.status = ?");
      params.push(filters.status);
    }

    params.push(filters.limit);

    const [rows] = (await connection.query(
      `SELECT finance_entries.id,
              finance_entries.type,
              finance_entries.category,
              finance_entries.description,
              finance_entries.amount,
              finance_entries.due_date,
              finance_entries.paid_at,
              finance_entries.status,
              finance_entries.created_by_user_id,
              users.name AS created_by_user_name,
              finance_entries.created_at,
              finance_entries.updated_at
       FROM finance_entries
       LEFT JOIN users ON users.id = finance_entries.created_by_user_id
       ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
       ORDER BY COALESCE(finance_entries.due_date, DATE(finance_entries.created_at)) ASC,
                finance_entries.created_at DESC
       LIMIT ?`,
      params
    )) as [FinanceEntryRow[], unknown];

    return rows;
  }

  async getSummary(): Promise<{
    manualIncome: number;
    manualExpenses: number;
    pendingPayables: number;
    pendingReceivables: number;
    overduePayables: number;
    overdueReceivables: number;
  }> {
    const [rows] = (await connection.query(
      `SELECT
        COALESCE(SUM(CASE WHEN type = 'income' AND status = 'paid' THEN amount ELSE 0 END), 0) AS manualIncome,
        COALESCE(SUM(CASE WHEN type IN ('expense', 'payable') AND status = 'paid' THEN amount ELSE 0 END), 0) AS manualExpenses,
        COALESCE(SUM(CASE WHEN type = 'payable' AND status = 'pending' THEN amount ELSE 0 END), 0) AS pendingPayables,
        COALESCE(SUM(CASE WHEN type = 'receivable' AND status = 'pending' THEN amount ELSE 0 END), 0) AS pendingReceivables,
        COALESCE(SUM(CASE WHEN type = 'payable' AND status = 'pending' AND due_date < CURDATE() THEN amount ELSE 0 END), 0) AS overduePayables,
        COALESCE(SUM(CASE WHEN type = 'receivable' AND status = 'pending' AND due_date < CURDATE() THEN amount ELSE 0 END), 0) AS overdueReceivables
       FROM finance_entries`
    )) as [
      Array<{
        manualIncome: number;
        manualExpenses: number;
        pendingPayables: number;
        pendingReceivables: number;
        overduePayables: number;
        overdueReceivables: number;
      }>,
      unknown,
    ];

    return (
      rows[0] ?? {
        manualIncome: 0,
        manualExpenses: 0,
        pendingPayables: 0,
        pendingReceivables: 0,
        overduePayables: 0,
        overdueReceivables: 0,
      }
    );
  }
}
