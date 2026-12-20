import { ValidationError } from "../errors/customErrors.js";
import DashboardRepository from "../repositories/dashboardRepository.js";
import {
  FinanceRepository,
  type FinanceEntryStatus,
  type FinanceEntryType,
} from "../repositories/financeRepository.js";

export class FinanceService {
  constructor(
    private financeRepository = new FinanceRepository(),
    private dashboardRepository = new DashboardRepository()
  ) {}

  async createEntry(data: {
    type: FinanceEntryType;
    category: string;
    description: string;
    amount: number;
    dueDate?: Date | null;
    paidAt?: Date | null;
    status?: FinanceEntryStatus;
    userId: number;
  }) {
    if (!["income", "expense", "payable", "receivable"].includes(data.type)) {
      throw new ValidationError("Tipo financeiro inválido");
    }

    if (!data.category.trim()) {
      throw new ValidationError("Categoria é obrigatória");
    }

    if (!data.description.trim()) {
      throw new ValidationError("Descrição é obrigatória");
    }

    if (!Number.isFinite(data.amount) || data.amount <= 0) {
      throw new ValidationError("Valor deve ser maior que zero");
    }

    const status = data.status ?? (data.type === "expense" || data.type === "income" ? "paid" : "pending");

    const result = await this.financeRepository.create({
      type: data.type,
      category: data.category.trim(),
      description: data.description.trim(),
      amount: data.amount,
      dueDate: data.dueDate ?? null,
      paidAt: data.paidAt ?? (status === "paid" ? new Date() : null),
      status,
      createdByUserId: data.userId,
    });

    return { id: result.insertId };
  }

  async listEntries(filters: {
    type?: FinanceEntryType;
    status?: FinanceEntryStatus;
    limit?: number;
  }) {
    const query: {
      type?: FinanceEntryType;
      status?: FinanceEntryStatus;
      limit: number;
    } = {
      limit: Math.min(200, Math.max(1, filters.limit ?? 100)),
    };

    if (filters.type) {
      query.type = filters.type;
    }

    if (filters.status) {
      query.status = filters.status;
    }

    return this.financeRepository.findAll(query);
  }

  async getSummary() {
    const [stats, finance] = await Promise.all([
      this.dashboardRepository.getStats(),
      this.financeRepository.getSummary(),
    ]);

    const onlineIncome = Number(stats?.totalOnlineSales ?? 0);
    const posIncome = Number(stats?.totalPosSales ?? 0);
    const salesProfit = Number(stats?.totalProfit ?? 0);
    const manualIncome = Number(finance.manualIncome ?? 0);
    const expenses = Number(finance.manualExpenses ?? 0);
    const grossIncome = onlineIncome + posIncome + manualIncome;

    return {
      onlineIncome,
      posIncome,
      manualIncome,
      grossIncome,
      expenses,
      pendingPayables: Number(finance.pendingPayables ?? 0),
      pendingReceivables: Number(finance.pendingReceivables ?? 0),
      overduePayables: Number(finance.overduePayables ?? 0),
      overdueReceivables: Number(finance.overdueReceivables ?? 0),
      currentBalance: grossIncome - expenses,
      estimatedNetProfit: salesProfit + manualIncome - expenses,
    };
  }
}
