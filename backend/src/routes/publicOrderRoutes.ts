import { Router } from "express";
import rateLimit from "express-rate-limit";
import controller from "../controllers/publicOrderController.js";
import { validate } from "../middlewares/validate.js";
import { publicCheckoutSchema } from "../validators/publicOrderValidator.js";

const router = Router();

const publicCheckoutLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    error: "Muitas tentativas de pedido, tente novamente em alguns minutos.",
  },
});

router.get("/settings", (req, res) => controller.getSettings(req, res));

router.post(
  "/checkout",
  publicCheckoutLimiter,
  validate(publicCheckoutSchema),
  (req, res) => controller.checkout(req, res)
);

router.get("/:token", (req, res) => controller.getByToken(req, res));

export default router;
