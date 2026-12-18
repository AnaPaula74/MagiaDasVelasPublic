import { z } from "zod";

const publicCheckoutAddressSchema = z.object({
  cep: z.string().trim().max(20).optional(),
  street: z.string().trim().max(180).optional(),
  number: z.string().trim().max(30).optional(),
  complement: z.string().trim().max(120).optional(),
  neighborhood: z.string().trim().max(120).optional(),
  city: z.string().trim().max(120).optional(),
  reference: z.string().trim().max(180).optional(),
});

export const publicCheckoutSchema = z
  .object({
    idempotencyKey: z.string().trim().min(12).max(80),
    customerName: z.string().trim().min(2).max(160),
    customerPhone: z.string().trim().min(8).max(30),
    customerEmail: z.string().trim().email().max(180).optional().or(z.literal("")),
    fulfillmentType: z.enum(["delivery", "pickup"]),
    address: publicCheckoutAddressSchema.optional(),
    paymentMethod: z.enum(["cash", "card", "pix"]),
    cardType: z.enum(["credit", "debit"]).optional(),
    cardInstallments: z.coerce.number().int().min(1).max(10).optional(),
    cashChangeFor: z.coerce.number().nonnegative().optional(),
    items: z
      .array(
        z.object({
          productId: z.coerce.number().int().positive(),
          quantity: z.coerce.number().int().positive().max(99),
          notes: z.string().trim().max(240).optional(),
        })
      )
      .min(1)
      .max(80),
  })
  .superRefine((data, ctx) => {
    if (data.fulfillmentType === "delivery") {
      const address = data.address;

      if (!address?.street || !address.number || !address.neighborhood || !address.city) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["address"],
          message: "Endereço de entrega incompleto",
        });
      }
    }

    if (data.paymentMethod === "card" && !data.cardType) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["cardType"],
        message: "Informe crédito ou débito",
      });
    }

    if (data.paymentMethod === "card" && !data.cardInstallments) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["cardInstallments"],
        message: "Informe a quantidade de parcelas",
      });
    }
  });
