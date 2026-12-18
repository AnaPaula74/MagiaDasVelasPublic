import type { Request, Response } from "express";

import { FinanceService } from "../services/financeService.js";
import { failure, success } from "../utils/httpResponses.js";
import { getErrorMessage, getErrorStatus } from "../utils/errorHandler.js";
import { logger } from "../utils/logger.js";
import type {
  FinanceEntryStatus,
  FinanceEntryType,
} from "../repositories/financeRepository.js";

export class FinanceController {
  constructor(private financeService = new FinanceService()) {}

  async getSummary(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const summary = await this.financeService.getSummary();

      return success(res, 200, "Resumo financeiro retornado", summary);
    } catch (error: unknown) {
      logger.error("Erro ao obter resumo financeiro", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao obter resumo financeiro")
      );
    }
  }

  async listEntries(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const filters = req.query as unknown as {
        type?: FinanceEntryType;
        status?: FinanceEntryStatus;
        limit?: number;
      };

      const entries = await this.financeService.listEntries(filters);

      return success(res, 200, "Lançamentos financeiros retornados", entries);
    } catch (error: unknown) {
      logger.error("Erro ao listar lançamentos financeiros", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao listar lançamentos financeiros")
      );
    }
  }

  async createEntry(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const entry = await this.financeService.createEntry({
        type: req.body.type,
        category: req.body.category,
        description: req.body.description,
        amount: req.body.amount,
        dueDate: req.body.dueDate ?? null,
        paidAt: req.body.paidAt ?? null,
        status: req.body.status,
        userId: req.user.id,
      });

      return success(res, 201, "Lançamento financeiro criado", entry);
    } catch (error: unknown) {
      logger.error("Erro ao criar lançamento financeiro", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao criar lançamento financeiro")
      );
    }
  }
}

const controller = new FinanceController();
export default controller;
