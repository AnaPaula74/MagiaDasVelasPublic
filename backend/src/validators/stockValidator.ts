import { z } from "zod";

const stockMovementTypeSchema = z.enum([
  "entry",
  "sale_online",
  "sale_pos",
  "sale_cancelled",
  "adjustment",
  "loss",
  "inventory",
]);

export const stockMovementsQuerySchema = z.object({
  productId: z.coerce.number().int().positive().optional(),
  type: stockMovementTypeSchema.optional(),
  limit: z.coerce.number().int().positive().max(200).optional(),
});

export const stockAdjustmentSchema = z.object({
  productId: z.coerce.number().int().positive(),
  expectedStock: z.coerce.number().int().nonnegative().optional(),
  nextStock: z.coerce.number().int().nonnegative(),
  reason: z.string().trim().min(1, "Informe o motivo do ajuste de estoque").max(255),
  type: stockMovementTypeSchema.optional(),
});
