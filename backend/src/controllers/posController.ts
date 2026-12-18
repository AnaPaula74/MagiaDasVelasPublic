import type { Request, Response } from "express";
import { PosService } from "../services/posService.js";
import AuditService from "../services/auditService.js";
import { success, failure } from "../utils/httpResponses.js";
import { getErrorMessage, getErrorStatus } from "../utils/errorHandler.js";
import { logger } from "../utils/logger.js";
import type { CreatePosSaleDTO } from "../dtos/pos/createPosSale.dto.js";

export class PosController {
  constructor(
    private posService = new PosService(),
    private auditService = new AuditService()
  ) {}

  async createSale(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const dto: CreatePosSaleDTO = req.body;

      const result = await this.posService.createSale(dto, req.user.id, req.user.role);

      await this.auditService.log(
        req.user.id,
        "POS_SALE_CREATE",
        `Venda loja física criada: ${result.orderId}`
      );

      return success(res, 201, "Venda da loja física criada com sucesso", result);
    } catch (error: unknown) {
      logger.error("Erro ao criar venda da loja física", {
        userId: req.user?.id,
        error,
      });

      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao criar venda da loja física")
      );
    }
  }

  async getSales(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const filters = req.query as {
        paymentMethod?: string;
        status?: string;
        cashSessionId?: number;
      };

      const sales = await this.posService.getSales(req.user.id, req.user.role, filters);

      return success(res, 200, "Vendas da loja física listadas com sucesso", sales);
    } catch (error: unknown) {
      logger.error("Erro ao listar vendas da loja física", {
        userId: req.user?.id,
        error,
      });

      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao listar vendas da loja física")
      );
    }
  }

  async getCashSessions(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const status = (req.query.status as "open" | "closed" | "all" | undefined) ?? "open";
      const sessions = await this.posService.getCashSessions(status);

      return success(res, 200, "Caixas retornados com sucesso", sessions);
    } catch (error: unknown) {
      logger.error("Erro ao listar caixas", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao listar caixas")
      );
    }
  }

  async getCashSessionById(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const session = await this.posService.getCashSessionById(Number(req.params.id));

      return success(res, 200, "Caixa retornado com sucesso", session);
    } catch (error: unknown) {
      logger.error("Erro ao buscar caixa", {
        userId: req.user?.id,
        sessionId: req.params.id,
        error,
      });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao buscar caixa")
      );
    }
  }

  async deleteCashSession(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const sessionId = Number(req.params.id);
      const result = await this.posService.deleteCashSession(sessionId);

      await this.auditService.log(
        req.user.id,
        "POS_CASH_DELETE",
        `Caixa apagado: ${sessionId}`
      );

      return success(res, 200, "Caixa apagado com sucesso", result);
    } catch (error: unknown) {
      logger.error("Erro ao apagar caixa", {
        userId: req.user?.id,
        sessionId: req.params.id,
        error,
      });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao apagar caixa")
      );
    }
  }

  async getSaleById(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const orderId = Number(req.params.id);

      const sale = await this.posService.getSaleById(orderId, req.user.id, req.user.role);

      return success(res, 200, "Venda da loja física encontrada", sale);
    } catch (error: unknown) {
      logger.error("Erro ao buscar venda da loja física", {
        userId: req.user?.id,
        saleId: req.params.id,
        error,
      });

      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao buscar venda da loja física")
      );
    }
  }

  async cancelSale(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const orderId = Number(req.params.id);

      const result = await this.posService.cancelSale(orderId);

      await this.auditService.log(
        req.user.id,
        "POS_SALE_CANCEL",
        `Venda loja física cancelada: ${orderId}`
      );

      return success(res, 200, "Venda cancelada com sucesso", result);
    } catch (error: unknown) {
      logger.error("Erro ao cancelar venda POS", {
        userId: req.user?.id,
        saleId: req.params.id,
        error,
      });

      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao cancelar venda POS")
      );
    }
  }

  async getCurrentSession(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const session = await this.posService.getCurrentSession(req.user.id);

      return success(res, 200, "Caixa atual retornado", session);
    } catch (error: unknown) {
      logger.error("Erro ao buscar caixa atual", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao buscar caixa atual")
      );
    }
  }

  async openSession(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const session = await this.posService.openSession(
        req.body,
        req.user.id
      );

      await this.auditService.log(
        req.user.id,
        "POS_CASH_OPEN",
        `Caixa aberto: ${session.id}`
      );

      return success(res, 201, "Caixa aberto com sucesso", session);
    } catch (error: unknown) {
      logger.error("Erro ao abrir caixa", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao abrir caixa")
      );
    }
  }

  async closeSession(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const session = await this.posService.closeCurrentSession(
        req.body,
        req.user.id
      );

      await this.auditService.log(
        req.user.id,
        "POS_CASH_CLOSE",
        `Caixa fechado: ${session.id}`
      );

      return success(res, 200, "Caixa fechado com sucesso", session);
    } catch (error: unknown) {
      logger.error("Erro ao fechar caixa", { userId: req.user?.id, error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao fechar caixa")
      );
    }
  }

}

const controller = new PosController();
export default controller;
