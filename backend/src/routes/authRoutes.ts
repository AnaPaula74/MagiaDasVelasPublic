import { Router } from "express";
import { AuthController } from "../controllers/authController.js";
import { validate } from "../middlewares/validate.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { adminMiddleware } from "../middlewares/adminMiddleware.js";
import {
  forgotPasswordSchema,
  inviteRegistrationSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "../validators/authValidator.js";

const router = Router();
const controller = new AuthController();

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Registra um novo usuário
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Ana Paula
 *               email:
 *                 type: string
 *                 example: ana@email.com
 *               password:
 *                 type: string
 *                 example: Senha@123
 *     responses:
 *       201:
 *         description: Usuário registrado com sucesso
 *       400:
 *         description: Dados inválidos
 *       409:
 *         description: E-mail já cadastrado
 */
router.post(
  "/register",
  validate(registerSchema),
  (req, res) => controller.register(req, res)
);

/**
 * @swagger
 * /auth/invite:
 *   post:
 *     summary: Envia convite de cadastro com token
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 example: caixa@email.com
 *               role:
 *                 type: string
 *                 enum: [user, admin, cashier]
 *                 example: cashier
 *     responses:
 *       201:
 *         description: Convite enviado com sucesso
 *       401:
 *         description: Usuário não autenticado
 *       403:
 *         description: Acesso negado
 */
router.post(
  "/invite",
  authMiddleware,
  adminMiddleware,
  validate(inviteRegistrationSchema),
  (req, res) => controller.inviteRegistration(req, res)
);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Realiza login do usuário
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: ana@email.com
 *               password:
 *                 type: string
 *                 example: Senha@123
 *     responses:
 *       200:
 *         description: Login realizado com sucesso
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: E-mail ou senha inválidos
 */
router.post(
  "/login",
  validate(loginSchema),
  (req, res) => controller.login(req, res)
);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Gera um novo access token usando o cookie httpOnly de refresh
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Token atualizado com sucesso
 *       401:
 *         description: Refresh token inválido ou expirado
 */
router.post(
  "/refresh",
  (req, res) => controller.refresh(req, res)
);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Revoga o refresh token salvo em cookie httpOnly
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Logout realizado com sucesso
 */
router.post(
  "/logout",
  (req, res) => controller.logout(req, res)
);

/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Solicita recuperação de senha
 *     description: Retorna sempre uma mensagem genérica para evitar enumeração de e-mails.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 example: ana@email.com
 *     responses:
 *       200:
 *         description: Instruções enviadas caso o e-mail exista
 *       400:
 *         description: Dados inválidos
 */
router.post(
  "/forgot-password",
  validate(forgotPasswordSchema),
  (req, res) => controller.forgotPassword(req, res)
);

/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Redefine a senha usando token de recuperação
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, password]
 *             properties:
 *               token:
 *                 type: string
 *                 example: token_recebido_no_email
 *               password:
 *                 type: string
 *                 example: NovaSenha@123
 *     responses:
 *       200:
 *         description: Senha redefinida com sucesso
 *       400:
 *         description: Token inválido ou expirado
 */
router.post(
  "/reset-password",
  validate(resetPasswordSchema),
  (req, res) => controller.resetPassword(req, res)
);

export default router;
