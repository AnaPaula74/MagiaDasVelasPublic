import { Router } from "express";
import controller from "../controllers/posController.js";
import customOrderController from "../controllers/posCustomOrderController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { adminMiddleware } from "../middlewares/adminMiddleware.js";
import { roleMiddleware } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  closeCashSessionSchema,
  createPosCustomOrderSchema,
  createPosSaleSchema,
  cashSessionsQuerySchema,
  openCashSessionSchema,
  posSalesQuerySchema,
} from "../validators/posValidator.js";
import { idParamSchema } from "../validators/commonValidator.js";

const router = Router();

router.get(
  "/cash-sessions",
  authMiddleware,
  adminMiddleware,
  validate(cashSessionsQuerySchema, "query"),
  (req, res) => controller.getCashSessions(req, res)
);

router.get(
  "/cash-sessions/:id",
  authMiddleware,
  adminMiddleware,
  validate(idParamSchema, "params"),
  (req, res) => controller.getCashSessionById(req, res)
);

router.delete(
  "/cash-sessions/:id",
  authMiddleware,
  adminMiddleware,
  validate(idParamSchema, "params"),
  (req, res) => controller.deleteCashSession(req, res)
);

router.get(
  "/cash-session/current",
  authMiddleware,
  roleMiddleware("admin", "cashier"),
  (req, res) => controller.getCurrentSession(req, res)
);

router.get(
  "/caixa/atual",
  authMiddleware,
  roleMiddleware("admin", "cashier"),
  (req, res) => controller.getCurrentSession(req, res)
);

router.post(
  "/cash-session/open",
  authMiddleware,
  roleMiddleware("admin", "cashier"),
  validate(openCashSessionSchema),
  (req, res) => controller.openSession(req, res)
);

router.post(
  "/caixa/abrir",
  authMiddleware,
  roleMiddleware("admin", "cashier"),
  validate(openCashSessionSchema),
  (req, res) => controller.openSession(req, res)
);

router.patch(
  "/cash-session/close",
  authMiddleware,
  roleMiddleware("admin", "cashier"),
  validate(closeCashSessionSchema),
  (req, res) => controller.closeSession(req, res)
);

router.patch(
  "/caixa/fechar",
  authMiddleware,
  roleMiddleware("admin", "cashier"),
  validate(closeCashSessionSchema),
  (req, res) => controller.closeSession(req, res)
);

router.get(
  "/custom-orders",
  authMiddleware,
  roleMiddleware("admin", "cashier"),
  (req, res) => customOrderController.list(req, res)
);

router.post(
  "/custom-orders",
  authMiddleware,
  roleMiddleware("admin", "cashier"),
  validate(createPosCustomOrderSchema),
  (req, res) => customOrderController.create(req, res)
);

/**
 * @swagger
 * /pos/sales:
 *   post:
 *     summary: Cria uma venda no ponto de venda (PDV)
 *     tags: [POS]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               customerName:
 *                 type: string
 *               customerPhone:
 *                 type: string
 *               paymentMethod:
 *                 type: string
 *                 enum: [cash, card, pix, mercadopago]
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     productId:
 *                       type: integer
 *                     quantity:
 *                       type: integer
 *     responses:
 *       201:
 *         description: Venda criada com sucesso
 *       400:
 *         description: Erro de validação
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: Acesso negado
 */
router.post(
  "/sales",
  authMiddleware,
  roleMiddleware("admin", "cashier"),
  validate(createPosSaleSchema),
  (req, res) => controller.createSale(req, res)
);

/**
 * @swagger
 * /pos/sales:
 *   get:
 *     summary: Lista vendas de PDV
 *     tags: [POS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: paymentMethod
 *         schema:
 *           type: string
 *           enum: [cash, card, pix, mercadopago]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, paid, cancelled, shipped, delivered]
 *     responses:
 *       200:
 *         description: Lista de vendas retornada
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: Acesso negado
 */
router.get(
  "/sales",
  authMiddleware,
  roleMiddleware("admin", "cashier"),
  validate(posSalesQuerySchema, "query"),
  (req, res) => controller.getSales(req, res)
);

/**
 * @swagger
 * /pos/sales/{id}:
 *   get:
 *     summary: Busca uma venda de PDV por ID
 *     tags: [POS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Venda retornada com sucesso
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: Acesso negado
 *       404:
 *         description: Venda não encontrada
 */
router.get(
  "/sales/:id",
  authMiddleware,
  roleMiddleware("admin", "cashier"),
  validate(idParamSchema, "params"),
  (req, res) => controller.getSaleById(req, res)
);

/**
 * @swagger
 * /pos/sales/{id}/cancel:
 *   patch:
 *     summary: Cancela uma venda POS finalizada
 *     tags: [POS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Venda cancelada com sucesso
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: Acesso negado
 *       404:
 *         description: Venda não encontrada
 */
router.patch(
  "/sales/:id/cancel",
  authMiddleware,
  roleMiddleware("admin", "cashier"),
  validate(idParamSchema, "params"),
  (req, res) => controller.cancelSale(req, res)
);

export default router;
