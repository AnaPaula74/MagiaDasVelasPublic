import { Router } from "express";

import controller from "../controllers/storeContentController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { roleMiddleware } from "../middlewares/roleMiddleware.js";
import { upload } from "../middlewares/uploadMiddleware.js";

const router = Router();

router.get("/", (req, res) => controller.getContent(req, res));

router.put(
  "/",
  authMiddleware,
  roleMiddleware("cashier"),
  upload.any(),
  (req, res) => controller.updateContent(req, res)
);

export default router;
