import type { Request, Response } from "express";

import DashboardService from "../services/dashboardService.js";
import AuditService from "../services/auditService.js";
import { success, failure } from "../utils/httpResponses.js";
import { getErrorMessage, getErrorStatus } from "../utils/errorHandler.js";
import { logger } from "../utils/logger.js";

export class DashboardController {
  constructor(
    private dashboardService = new DashboardService(),
    private auditService = new AuditService()
  ) {}

  private withoutProfitFields<T extends Record<string, unknown>>(stats: T) {
    const {
      totalProfit: _totalProfit,
      totalOnlineProfit: _totalOnlineProfit,
      totalPosProfit: _totalPosProfit,
      ...safeStats
    } = stats;

    return safeStats;
  }

  async getStats(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const stats = await this.dashboardService.getStats();
      const data =
        req.user.role === "admin" ? stats : this.withoutProfitFields(stats);

      await this.auditService.log(
        req.user.id,
        "DASHBOARD_STATS_VIEW",
        "Consultou estatísticas do dashboard"
      );

      logger.info(`Estatísticas consultadas pelo usuário ${req.user.id}`);

      return success(res, 200, "Estatísticas retornadas com sucesso", data);
    } catch (error: unknown) {
      logger.error("Erro ao obter estatísticas", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao obter estatísticas")
      );
    }
  }

  async topProducts(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      if (req.user.role !== "admin") {
        return failure(res, 403, "Acesso negado. Apenas administradores podem acessar relatórios");
      }

      const limit = Number(req.query?.limit ?? 10);

      const result = await this.dashboardService.topProducts(limit);

      await this.auditService.log(
        req.user.id,
        "DASHBOARD_TOP_PRODUCTS_VIEW",
        `Consultou ${limit} produtos mais vendidos`
      );

      logger.info(`Produtos mais vendidos consultados (top ${limit}) pelo usuário ${req.user.id}`);

      return success(res, 200, "Produtos mais vendidos retornados com sucesso", result);
    } catch (error: unknown) {
      logger.error("Erro ao obter produtos mais vendidos", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao obter produtos mais vendidos")
      );
    }
  }

  async getSalesReport(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      if (req.user.role !== "admin") {
        return failure(res, 403, "Acesso negado. Apenas administradores podem acessar relatórios");
      }

      const { startDate, endDate } = (req.query ?? {}) as {
        startDate?: Date;
        endDate?: Date;
      };

      const report = await this.dashboardService.getSalesReport(startDate, endDate);

      await this.auditService.log(
        req.user.id,
        "DASHBOARD_SALES_REPORT",
        `Relatório de vendas consultado (${startDate?.toISOString() || "sem filtro"} até ${endDate?.toISOString() || "sem filtro"})`
      );

      logger.info(`Relatório de vendas consultado pelo usuário ${req.user.id}`);

      return success(res, 200, "Relatório de vendas retornado com sucesso", report);
    } catch (error: unknown) {
      logger.error("Erro ao obter relatório de vendas", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao obter relatório de vendas")
      );
    }
  }

  async getUserMetrics(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      if (req.user.role !== "admin") {
        return failure(res, 403, "Acesso negado. Apenas administradores podem acessar métricas");
      }

      const metrics = await this.dashboardService.getUserMetrics();

      await this.auditService.log(
        req.user.id,
        "DASHBOARD_USER_METRICS",
        "Consultou métricas de usuários"
      );

      logger.info(`Métricas de usuários consultadas pelo usuário ${req.user.id}`);

      return success(res, 200, "Métricas de usuários retornadas com sucesso", metrics);
    } catch (error: unknown) {
      logger.error("Erro ao obter métricas de usuários", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao obter métricas de usuários")
      );
    }
  }

  async getExecutiveDashboard(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      if (req.user.role !== "admin") {
        return failure(res, 403, "Acesso negado. Apenas administradores podem acessar relatórios");
      }

      const result = await this.dashboardService.getExecutiveDashboard();

      return success(res, 200, "Dashboard diário e mensal retornado", result);
    } catch (error: unknown) {
      logger.error("Erro ao obter dashboard diário/mensal", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao obter dashboard diário/mensal")
      );
    }
  }

  async getProductPerformance(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      if (req.user.role !== "admin") {
        return failure(res, 403, "Acesso negado. Apenas administradores podem acessar relatórios");
      }

      const limit = Number(req.query?.limit ?? 10);
      const result = await this.dashboardService.getProductPerformance(limit);

      return success(res, 200, "Performance de produtos retornada", result);
    } catch (error: unknown) {
      logger.error("Erro ao obter performance de produtos", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao obter performance de produtos")
      );
    }
  }

  async simulatePricing(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      if (req.user.role !== "admin") {
        return failure(res, 403, "Acesso negado. Apenas administradores podem acessar simuladores");
      }

      const input: {
        cost: number;
        desiredMarginPercent: number;
        onlineFeePercent?: number;
        shippingCost?: number;
        operationalCost?: number;
      } = {
        cost: Number(req.body.cost),
        desiredMarginPercent: Number(req.body.desiredMarginPercent),
      };

      if (req.body.onlineFeePercent !== undefined) {
        input.onlineFeePercent = Number(req.body.onlineFeePercent);
      }

      if (req.body.shippingCost !== undefined) {
        input.shippingCost = Number(req.body.shippingCost);
      }

      if (req.body.operationalCost !== undefined) {
        input.operationalCost = Number(req.body.operationalCost);
      }

      const result = this.dashboardService.simulatePricing(input);

      return success(res, 200, "Simulação de preço calculada", result);
    } catch (error: unknown) {
      logger.error("Erro ao simular preço", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao simular preço")
      );
    }
  }
}

const controller = new DashboardController();
export default controller;
