import type { Request, Response } from "express";

import { PosCustomOrderService } from "../services/posCustomOrderService.js";
import { failure, success } from "../utils/httpResponses.js";
import { getErrorMessage, getErrorStatus } from "../utils/errorHandler.js";
import { logger } from "../utils/logger.js";

export class PosCustomOrderController {
  constructor(private service = new PosCustomOrderService()) {}

  async list(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const orders = await this.service.list();

      return success(res, 200, "Encomendas da loja física retornadas", orders);
    } catch (error: unknown) {
      logger.error("Erro ao listar encomendas físicas", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao listar encomendas físicas")
      );
    }
  }

  async create(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const order = await this.service.create({
        customerName: req.body.customerName,
        orderDate: req.body.orderDate,
        expectedDeliveryDate: req.body.expectedDeliveryDate,
        productType: req.body.productType,
        depositAmount: req.body.depositAmount,
        productAmount: req.body.productAmount,
        createdByUserId: req.user.id,
      });

      return success(res, 201, "Encomenda criada com sucesso", order);
    } catch (error: unknown) {
      logger.error("Erro ao criar encomenda física", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao criar encomenda física")
      );
    }
  }
}

const controller = new PosCustomOrderController();
export default controller;
