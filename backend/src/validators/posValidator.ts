import { z } from "zod";
import {
  parseDecimalInput,
  parseOptionalDecimalInput,
} from "../utils/decimalParser.js";

const requiredNonNegativeMoney = (message: string) =>
  z.preprocess(parseDecimalInput, z.number().nonnegative(message));

const optionalNonNegativeMoney = (message: string) =>
  z.preprocess(parseOptionalDecimalInput, z.number().nonnegative(message).optional());

export const createPosSaleSchema = z.object({
  customerName: z.string().trim().optional(),
  customerPhone: z.string().trim().optional(),
  saleType: z.enum(["sale", "custom_order_deposit"]).optional(),
  customOrder: z
    .object({
      expectedDeliveryDate: z.coerce.date({
        message: "Data prevista para entrega inválida",
      }),
      productType: z.string().trim().min(1, "Tipo de produto é obrigatório").max(180),
      depositAmount: requiredNonNegativeMoney("Valor do sinal inválido"),
      productAmount: requiredNonNegativeMoney("Valor do produto inválido"),
    })
    .optional(),
  paymentMethod: z.enum(["cash", "card", "pix", "mercadopago", "mixed"]),
  paymentBreakdown: z
    .object({
      cash: optionalNonNegativeMoney("Valor em dinheiro inválido"),
      card: optionalNonNegativeMoney("Valor em cartão inválido"),
      pix: optionalNonNegativeMoney("Valor em pix inválido"),
    })
    .optional(),
  discountAmount: optionalNonNegativeMoney("Valor do desconto inválido"),
  discountReason: z.string().trim().max(255).optional(),
  cashReceived: optionalNonNegativeMoney("Valor recebido inválido"),
  items: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().positive(),
      })
    )
    .min(1, "Informe ao menos um item para a venda"),
});

export const openCashSessionSchema = z.object({
  openingAmount: requiredNonNegativeMoney("Valor de abertura inválido"),
  notes: z.string().trim().optional(),
});

export const closeCashSessionSchema = z.object({
  closingAmount: requiredNonNegativeMoney("Valor de fechamento inválido"),
  notes: z.string().trim().optional(),
});

export const posSalesQuerySchema = z.object({
  paymentMethod: z.enum(["cash", "card", "pix", "mercadopago", "mixed"]).optional(),
  status: z
    .enum(["pending", "paid", "cancelled", "shipped", "delivered"])
    .optional(),
  cashSessionId: z.coerce.number().int().positive().optional(),
});

export const cashSessionsQuerySchema = z.object({
  status: z.enum(["open", "closed", "all"]).optional(),
});

export const createPosCustomOrderSchema = z.object({
  customerName: z.string().trim().min(1, "Nome do cliente é obrigatório").max(160),
  orderDate: z.coerce.date({ message: "Data do pedido inválida" }),
  expectedDeliveryDate: z.coerce.date({
    message: "Data prevista para entrega inválida",
  }),
  productType: z.string().trim().min(1, "Tipo de produto é obrigatório").max(180),
  depositAmount: requiredNonNegativeMoney("Valor do sinal inválido"),
  productAmount: requiredNonNegativeMoney("Valor do produto inválido"),
});
