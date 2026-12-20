import { api } from "./api";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export type FinanceEntryType = "income" | "expense" | "payable" | "receivable";
export type FinanceEntryStatus = "pending" | "paid" | "cancelled";

export interface FinanceSummary {
  onlineIncome: number;
  posIncome: number;
  manualIncome: number;
  grossIncome: number;
  expenses: number;
  pendingPayables: number;
  pendingReceivables: number;
  overduePayables: number;
  overdueReceivables: number;
  currentBalance: number;
  estimatedNetProfit: number;
}

export interface FinanceEntry {
  id: number;
  type: FinanceEntryType;
  category: string;
  description: string;
  amount: number;
  due_date: string | null;
  paid_at: string | null;
  status: FinanceEntryStatus;
  created_by_user_name: string | null;
  created_at: string;
}

export async function getFinanceSummary(): Promise<FinanceSummary> {
  const response = await api.get<ApiResponse<FinanceSummary>>("/finance/summary");

  return response.data.data;
}

export async function getFinanceEntries(): Promise<FinanceEntry[]> {
  const response = await api.get<ApiResponse<FinanceEntry[]>>(
    "/finance/entries?limit=100"
  );

  return response.data.data;
}

export async function createFinanceEntry(data: {
  type: FinanceEntryType;
  category: string;
  description: string;
  amount: number;
  dueDate?: string;
  status?: FinanceEntryStatus;
}): Promise<void> {
  await api.post("/finance/entries", data);
}
