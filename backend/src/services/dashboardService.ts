import { ValidationError } from "../errors/customErrors.js";
import DashboardRepository from "../repositories/dashboardRepository.js";

export default class DashboardService {
  constructor(private dashboardRepository = new DashboardRepository()) {}

  async getStats() {
    const stats = await this.dashboardRepository.getStats();

    if (!stats) {
      throw new ValidationError("Não foi possível calcular estatísticas");
    }

    return stats;
  }

  async topProducts(limit = 5) {
    const rows = await this.dashboardRepository.topProducts(limit);

    return rows;
  }

  async getExecutiveDashboard() {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfPreviousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfPreviousMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    const [today, month, previousMonth] = await Promise.all([
      this.getSalesReport(startOfDay, now),
      this.getSalesReport(startOfMonth, now),
      this.getSalesReport(startOfPreviousMonth, endOfPreviousMonth),
    ]);

    const previousSales = Number(previousMonth.totalSales || 0);
    const salesGrowthPercent =
      previousSales > 0
        ? ((Number(month.totalSales) - previousSales) / previousSales) * 100
        : Number(month.totalSales) > 0
        ? 100
        : 0;

    return {
      today,
      month,
      previousMonth,
      comparison: {
        salesGrowthPercent,
      },
    };
  }

  async getProductPerformance(limit = 10) {
    const [mostSold, leastSold, mostProfitable, stagnant30, stagnant60, stagnant90, stockAge] =
      await Promise.all([
        this.dashboardRepository.topProducts(limit),
        this.dashboardRepository.leastSellingProducts(limit),
        this.dashboardRepository.topProfitableProducts(limit),
        this.dashboardRepository.stagnantProducts(30),
        this.dashboardRepository.stagnantProducts(60),
        this.dashboardRepository.stagnantProducts(90),
        this.dashboardRepository.getAverageStockAge(),
      ]);

    return {
      mostSold,
      leastSold,
      mostProfitable,
      stagnant: {
        days30: stagnant30,
        days60: stagnant60,
        days90: stagnant90,
      },
      averageDaysInStock: Number(stockAge.averageDaysInStock ?? 0),
    };
  }

  simulatePricing(input: {
    cost: number;
    desiredMarginPercent: number;
    onlineFeePercent?: number;
    shippingCost?: number;
    operationalCost?: number;
  }) {
    if (input.cost <= 0) {
      throw new ValidationError("Custo deve ser maior que zero");
    }

    if (input.desiredMarginPercent < 0) {
      throw new ValidationError("Lucro desejado não pode ser negativo");
    }

    const multiplier = 1 + input.desiredMarginPercent / 100;
    const onlineFee = Math.min(Math.max(input.onlineFeePercent ?? 0, 0), 95) / 100;
    const shippingCost = Math.max(input.shippingCost ?? 0, 0);
    const operationalCost = Math.max(input.operationalCost ?? 0, 0);
    const physicalPrice = input.cost * multiplier;
    const onlineBase = (input.cost + shippingCost + operationalCost) * multiplier;
    const onlinePrice = onlineFee < 1 ? onlineBase / (1 - onlineFee) : onlineBase;

    return {
      physicalPrice,
      onlinePrice,
      physicalProfit: physicalPrice - input.cost,
      onlineProfit: onlinePrice * (1 - onlineFee) - input.cost - shippingCost - operationalCost,
      onlineFeeAmount: onlinePrice * onlineFee,
    };
  }

  async getSalesReport(startDate?: Date, endDate?: Date) {
    if (startDate && endDate && startDate > endDate) {
      throw new ValidationError("Data inicial não pode ser maior que a data final");
    }

    const report = await this.dashboardRepository.getSalesReport(startDate, endDate);

    if (!report) {
      throw new ValidationError("Não foi possível gerar relatório de vendas");
    }

    return report;
  }

  async getUserMetrics() {
    const metrics = await this.dashboardRepository.getUserMetrics();

    if (!metrics) {
      throw new ValidationError("Não foi possível calcular métricas de usuários");
    }

    return metrics;
  }
}
