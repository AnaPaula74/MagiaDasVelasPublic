import type { Request, Response } from "express";

import AuthService from "../services/authService.js";
import { success, failure } from "../utils/httpResponses.js";
import { getErrorMessage, getErrorStatus } from "../utils/errorHandler.js";
import { logger } from "../utils/logger.js";

import type { RegisterDTO } from "../dtos/auth/register.dto.js";
import type { LoginDTO } from "../dtos/auth/login.dto.js";
import type { ResetPasswordDTO } from "../dtos/auth/resetPassword.dto.js";
import { isProduction } from "../config/env.js";

const refreshCookieName = "magia_refresh_token";

function getRefreshTokenFromRequest(req: Request) {
  const fromBody = typeof req.body?.refreshToken === "string" ? req.body.refreshToken : "";

  if (fromBody) {
    return fromBody;
  }

  const cookieHeader = req.headers.cookie ?? "";
  const cookies = cookieHeader.split(";").reduce<Record<string, string>>(
    (acc, cookie) => {
      const [rawName, ...rawValue] = cookie.trim().split("=");

      if (rawName && rawValue.length) {
        acc[rawName] = decodeURIComponent(rawValue.join("="));
      }

      return acc;
    },
    {}
  );

  return cookies[refreshCookieName] ?? "";
}

function setRefreshCookie(res: Response, refreshToken: string) {
  res.cookie(refreshCookieName, refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/api/v1/auth",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(refreshCookieName, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/api/v1/auth",
  });
}

function authPayload(result: {
  user?: unknown;
  accessToken: string;
  refreshToken: string;
}) {
  return {
    user: result.user,
    accessToken: result.accessToken,
  };
}

export class AuthController {
  constructor(private authService = new AuthService()) {}

  async register(req: Request, res: Response) {
    try {
      const dto: RegisterDTO = req.body;

      const result = await this.authService.register(dto);

      logger.info(`Novo usuário registrado: ${dto.email}`);
      setRefreshCookie(res, result.refreshToken);

      return success(res, 201, "Usuário registrado com sucesso", {
        ...authPayload(result),
      });
    } catch (error: unknown) {
      logger.error("Erro ao registrar usuário", { error });

      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao registrar usuário")
      );
    }
  }

  async login(req: Request, res: Response) {
    try {
      const dto: LoginDTO = req.body;

      const result = await this.authService.login(dto);

      logger.info(`Login realizado: ${dto.email}`);
      setRefreshCookie(res, result.refreshToken);

      return success(res, 200, "Login realizado com sucesso", {
        ...authPayload(result),
      });
    } catch (error: unknown) {
      logger.error("Erro ao fazer login", { error });

      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao fazer login")
      );
    }
  }

  async refresh(req: Request, res: Response) {
    try {
      const refreshToken = getRefreshTokenFromRequest(req);

      const tokens = await this.authService.refresh(refreshToken);

      logger.info("Refresh token rotacionado");
      setRefreshCookie(res, tokens.refreshToken);

      return success(res, 200, "Token renovado com sucesso", {
        accessToken: tokens.accessToken,
      });
    } catch (error: unknown) {
      logger.error("Erro ao renovar token", { error });

      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao renovar token")
      );
    }
  }

  async logout(req: Request, res: Response) {
    try {
      const refreshToken = getRefreshTokenFromRequest(req);

      if (refreshToken) {
        await this.authService.logout(refreshToken);
      }

      logger.info("Logout realizado");
      clearRefreshCookie(res);

      return success(res, 200, "Logout realizado com sucesso");
    } catch (error: unknown) {
      logger.error("Erro ao fazer logout", { error });

      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao fazer logout")
      );
    }
  }

  async forgotPassword(req: Request, res: Response) {
    try {
      const { email } = req.body;

      const result = await this.authService.forgotPassword(email);

      logger.info(`Solicitação de recuperação de senha para: ${email}`);

      return success(res, 200, result.message);
    } catch (error: unknown) {
      logger.error("Erro ao solicitar recuperação de senha", { error });

      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao solicitar recuperação de senha")
      );
    }
  }

  async resetPassword(req: Request, res: Response) {
    try {
      const dto: ResetPasswordDTO = req.body;

      const result = await this.authService.resetPassword(
        dto.token,
        dto.password
      );

      logger.info("Senha redefinida com sucesso");

      return success(res, 200, result.message);
    } catch (error: unknown) {
      logger.error("Erro ao redefinir senha", { error });

      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao redefinir senha")
      );
    }
  }

  async inviteRegistration(req: Request, res: Response) {
    try {
      if (!req.user) {
        return failure(res, 401, "Usuário não autenticado");
      }

      const result = await this.authService.inviteRegistration(
        req.body.email,
        req.body.role,
        req.user.id
      );

      logger.info(`Convite de cadastro enviado: ${req.body.email}`);

      return success(res, 201, result.message);
    } catch (error: unknown) {
      logger.error("Erro ao enviar convite de cadastro", { error });

      return failure(
        res,
        getErrorStatus(error),
        getErrorMessage(error, "Erro ao enviar convite de cadastro")
      );
    }
  }
}

const controller = new AuthController();
export default controller;
