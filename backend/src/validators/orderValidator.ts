import { z } from "zod";

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "pending",
    "confirmed",
    "paid",
    "preparing",
    "ready",
    "out_for_delivery",
    "cancelled",
    "shipped",
    "delivered",
  ]),
});
