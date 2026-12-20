import { Router } from "express";

import financeController from "../controllers/financeController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { adminMiddleware } from "../middlewares/adminMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  createFinanceEntrySchema,
  financeEntriesQuerySchema,
} from "../validators/financeValidator.js";

const router = Router();

router.use(authMiddleware, adminMiddleware);

router.get("/summary", (req, res) => financeController.getSummary(req, res));
router.get(
  "/entries",
  validate(financeEntriesQuerySchema, "query"),
  (req, res) => financeController.listEntries(req, res)
);
router.post(
  "/entries",
  validate(createFinanceEntrySchema),
  (req, res) => financeController.createEntry(req, res)
);

export default router;
