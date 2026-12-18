import type { Request, Response } from "express";
import { PublicOrderService } from "../services/publicOrderService.js";
import { success, failure } from "../utils/httpResponses.js";
import { getErrorMessage, getErrorStatus } from "../utils/errorHandler.js";
import { logger } from "../utils/logger.js";

export class PublicOrderController {
  constructor(private publicOrderService = new PublicOrderService()) {}

  async getSettings(_req: Request, res: Response) {
    try {
      const result = this.publicOrderService.getSettings();
      return success(res, 200, "Configurações retornadas com sucesso", result);
    } catch (error: unknown) {
      logger.error("Erro ao buscar configurações públicas de pedido", { error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao buscar configurações")
      );
    }
  }

  async checkout(req: Request, res: Response) {
    try {
      const result = await this.publicOrderService.checkout(req.body);
      return success(res, 201, "Pedido criado com sucesso", result);
    } catch (error: unknown) {
      logger.error("Erro no checkout público", { error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao criar pedido")
      );
    }
  }

  async getByToken(req: Request, res: Response) {
    try {
      const result = await this.publicOrderService.getPublicOrder(
        String(req.params.token)
      );

      return success(res, 200, "Pedido retornado com sucesso", result);
    } catch (error: unknown) {
      logger.error("Erro ao buscar pedido público", { error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao buscar pedido")
      );
    }
  }
}

const controller = new PublicOrderController();
export default controller;
