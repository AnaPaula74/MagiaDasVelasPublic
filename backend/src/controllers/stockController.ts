import type { Request, Response } from "express";

import { StockService } from "../services/stockService.js";
import { success, failure } from "../utils/httpResponses.js";
import { getErrorMessage, getErrorStatus } from "../utils/errorHandler.js";
import { logger } from "../utils/logger.js";
import type { StockMovementType } from "../repositories/stockMovementRepository.js";

export class StockController {
  constructor(private stockService = new StockService()) {}

  async getMovements(req: Request, res: Response) {
    try {
      const filters = req.query as unknown as {
        productId?: number;
        type?: StockMovementType;
        limit?: number;
      };

      const movements = await this.stockService.listMovements(filters);

      return success(res, 200, "Movimentações de estoque listadas", movements);
    } catch (error: unknown) {
      logger.error("Erro ao listar movimentações de estoque", { error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao listar movimentações de estoque")
      );
    }
  }

  async adjustStock(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const result = await this.stockService.adjustStock({
        productId: req.body.productId,
        expectedStock: req.body.expectedStock,
        nextStock: req.body.nextStock,
        reason: req.body.reason,
        type: req.body.type,
        userId: req.user.id,
      });

      return success(res, 201, "Estoque ajustado com sucesso", result);
    } catch (error: unknown) {
      logger.error("Erro ao ajustar estoque", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao ajustar estoque")
      );
    }
  }
}

const controller = new StockController();
export default controller;
