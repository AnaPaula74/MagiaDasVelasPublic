import { z } from "zod";
import {
  parseDecimalInput,
  parseOptionalDecimalInput,
} from "../utils/decimalParser.js";

const requiredMoney = (message: string) =>
  z.preprocess(parseDecimalInput, z.number().positive(message));

const optionalPositiveMoney = (message: string) =>
  z.preprocess(parseOptionalDecimalInput, z.number().positive(message).optional());

const optionalNonNegativeMoney = (message: string) =>
  z.preprocess(parseOptionalDecimalInput, z.number().nonnegative(message).optional());

export const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nome do produto deve ter no mínimo 3 caracteres"),

  sku: z
    .string()
    .trim()
    .max(80, "SKU deve ter no máximo 80 caracteres")
    .optional(),

  barcode: z
    .string()
    .trim()
    .max(80, "Código de barras deve ter no máximo 80 caracteres")
    .optional(),

  description: z
    .string()
    .trim()
    .min(5, "Descrição muito curta"),

  price: requiredMoney("Preço deve ser positivo"),

  physicalPrice: optionalPositiveMoney("Preço da loja física deve ser positivo"),

  physical_price: optionalPositiveMoney("Preço da loja física deve ser positivo"),

  costPrice: optionalNonNegativeMoney("Custo do produto não pode ser negativo"),

  cost_price: optionalNonNegativeMoney("Custo do produto não pode ser negativo"),

  stock: z.coerce
    .number()
    .int()
    .nonnegative("Estoque não pode ser negativo"),

  minStock: z.coerce
    .number()
    .int()
    .nonnegative("Estoque mínimo não pode ser negativo")
    .optional(),

  min_stock: z.coerce
    .number()
    .int()
    .nonnegative("Estoque mínimo não pode ser negativo")
    .optional(),

  categoryId: z.coerce
    .number()
    .int()
    .positive("Categoria inválida")
    .optional(),

  image_url: z
    .string()
    .optional(),

  removeImage: z.coerce.boolean().optional(),
});

export const updateProductSchema = productSchema
  .partial()
  .extend({
    categoryId: z.preprocess(value => value === "" ? null : value,
      z.coerce.number().int().positive().nullable().optional()),
    expectedStock: z.coerce.number().int().nonnegative().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualizar",
  });
