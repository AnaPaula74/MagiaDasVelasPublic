import type { Request, Response } from "express";

import StoreContentService, {
  type StoreContentDTO,
} from "../services/storeContentService.js";
import AuditService from "../services/auditService.js";
import { failure, success } from "../utils/httpResponses.js";
import { getErrorMessage, getErrorStatus } from "../utils/errorHandler.js";
import { logger } from "../utils/logger.js";

export class StoreContentController {
  constructor(
    private storeContentService = new StoreContentService(),
    private auditService = new AuditService()
  ) {}

  async getContent(_req: Request, res: Response) {
    try {
      const content = await this.storeContentService.getContent();

      return success(res, 200, "Conteúdo da loja retornado", content);
    } catch (error) {
      logger.error("Erro ao buscar conteúdo da loja", { error });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao buscar conteúdo da loja")
      );
    }
  }

  async updateContent(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const heroSlides = JSON.parse(String(req.body.heroSlides ?? "[]"));

      const dto: StoreContentDTO = {
        heroSlides,
        homeSectionEyebrow: String(req.body.homeSectionEyebrow ?? ""),
        homeSectionTitle: String(req.body.homeSectionTitle ?? ""),
        homeSectionDescription: String(req.body.homeSectionDescription ?? ""),
      };

      if (req.files && Array.isArray(req.files)) {
        req.files.forEach((file) => {
          const match = file.fieldname.match(/^heroImage_(\d+)$/);
          const index = match ? Number(match[1]) : -1;

          if (Number.isInteger(index) && dto.heroSlides[index]) {
            dto.heroSlides[index].imageUrl = `/uploads/${file.filename}`;
          }
        });
      }

      const content = await this.storeContentService.updateContent(
        dto,
        req.user.id
      );

      await this.auditService.log({
        userId: req.user.id,
        action: "STORE_CONTENT_UPDATE",
        details: "Conteúdo da loja atualizado",
      });

      return success(res, 200, "Conteúdo atualizado com sucesso", content);
    } catch (error) {
      logger.error("Erro ao atualizar conteúdo da loja", {
        userId: req.user?.id,
        error,
      });
      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao atualizar conteúdo da loja")
      );
    }
  }
}

const controller = new StoreContentController();
export default controller;
