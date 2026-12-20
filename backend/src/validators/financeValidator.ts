import { z } from "zod";

const financeEntryTypeSchema = z.enum([
  "income",
  "expense",
  "payable",
  "receivable",
]);

const financeEntryStatusSchema = z.enum(["pending", "paid", "cancelled"]);

const optionalDateSchema = z
  .preprocess(
    (value) => (value === "" || value === undefined ? null : value),
    z.coerce.date().nullable()
  )
  .optional();

export const financeEntriesQuerySchema = z.object({
  type: financeEntryTypeSchema.optional(),
  status: financeEntryStatusSchema.optional(),
  limit: z.coerce.number().int().positive().max(200).optional(),
});

export const createFinanceEntrySchema = z.object({
  type: financeEntryTypeSchema,
  category: z.string().trim().min(1, "Categoria é obrigatória").max(120),
  description: z.string().trim().min(1, "Descrição é obrigatória").max(255),
  amount: z.coerce.number().positive("Valor deve ser maior que zero"),
  dueDate: optionalDateSchema,
  paidAt: optionalDateSchema,
  status: financeEntryStatusSchema.optional(),
});
