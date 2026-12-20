import { Router } from "express";

import stockController from "../controllers/stockController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { roleMiddleware } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  stockAdjustmentSchema,
  stockMovementsQuerySchema,
} from "../validators/stockValidator.js";

const router = Router();

router.use(authMiddleware, roleMiddleware("cashier"));

router.get(
  "/movements",
  validate(stockMovementsQuerySchema, "query"),
  (req, res) => stockController.getMovements(req, res)
);

router.post(
  "/adjustments",
  validate(stockAdjustmentSchema),
  (req, res) => stockController.adjustStock(req, res)
);

export default router;
