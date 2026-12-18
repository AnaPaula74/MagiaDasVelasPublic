import { z } from "zod";
import { productQuerySchema } from "../validators/commonValidator.js";
import { topProductsQuerySchema } from "../validators/dashboardValidator.js";
import { createFinanceEntrySchema, financeEntriesQuerySchema } from "../validators/financeValidator.js";
import { cashSessionsQuerySchema, closeCashSessionSchema, createPosCustomOrderSchema, openCashSessionSchema } from "../validators/posValidator.js";
import { publicCheckoutSchema } from "../validators/publicOrderValidator.js";
import { stockAdjustmentSchema, stockMovementsQuerySchema } from "../validators/stockValidator.js";

const schema = (input: z.ZodType) =>
  z.toJSONSchema(input, { target: "openapi-3.0", io: "input", unrepresentable: "any" });

function query(input: z.ZodType) {
  return Object.entries(schema(input).properties ?? {}).map(([name, value]) => ({
    name, in: "query", schema: value,
  }));
}

function body(input: z.ZodType, type = "application/json") {
  return { required: true, content: { [type]: { schema: schema(input) } } };
}

function operation(summary: string, access: "admin" | "caixa" | "público", code = 200) {
  return {
    summary,
    description: access === "caixa" ? "Caixa ou administrador" : access,
    security: access === "público" ? [] : [{ bearerAuth: [] }],
    responses: { [code]: { description: "Operação concluída" } },
  };
}

const current = { get: operation("Consultar caixa atual", "caixa") };
const open = { post: { ...operation("Abrir caixa", "caixa", 201), requestBody: body(openCashSessionSchema) } };
const close = { patch: { ...operation("Fechar caixa", "caixa"), requestBody: body(closeCashSessionSchema) } };

export const apiPaths = {
  "/products/admin": {
    get: { ...operation("Listar inventário. Custo somente para administrador", "caixa"), parameters: query(productQuerySchema) },
  },
  "/pos/cash-sessions": {
    get: { ...operation("Listar caixas", "admin"), parameters: query(cashSessionsQuerySchema) },
  },
  "/pos/cash-sessions/{id}": {
    parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
    get: operation("Consultar caixa", "admin"),
    delete: operation("Excluir sessão de caixa elegível", "admin"),
  },
  "/pos/cash-session/current": current,
  "/pos/caixa/atual": current,
  "/pos/cash-session/open": open,
  "/pos/caixa/abrir": open,
  "/pos/cash-session/close": close,
  "/pos/caixa/fechar": close,
  "/pos/custom-orders": {
    get: operation("Listar encomendas", "caixa"),
    post: { ...operation("Registrar encomenda", "caixa", 201), requestBody: body(createPosCustomOrderSchema) },
  },
  "/dashboard/executive": { get: operation("Consultar painel diário e mensal", "admin") },
  "/dashboard/product-performance": {
    get: { ...operation("Consultar desempenho de produtos", "admin"), parameters: query(topProductsQuerySchema) },
  },
  "/dashboard/pricing-simulator": {
    post: { ...operation("Simular preço", "admin"), requestBody: body(z.object({
      cost: z.number(), desiredMarginPercent: z.number(), onlineFeePercent: z.number().optional(),
      shippingCost: z.number().optional(), operationalCost: z.number().optional(),
    })) },
  },
  "/payments/infinitepay/webhook": {
    post: { ...operation("Receber confirmação InfinitePay", "público"),
      requestBody: body(z.object({ order_nsu: z.string(), amount: z.number(), paid_amount: z.number().optional() })) },
  },
  "/store-content": {
    get: operation("Consultar conteúdo da loja", "público"),
    put: { ...operation("Atualizar conteúdo e arquivos heroImage_N", "caixa"),
      requestBody: body(z.object({
        heroSlides: z.string().describe("Array JSON de destaques"), homeSectionEyebrow: z.string(),
        homeSectionTitle: z.string(), homeSectionDescription: z.string(),
      }), "multipart/form-data") },
  },
  "/stock/movements": {
    get: { ...operation("Consultar movimentos", "caixa"), parameters: query(stockMovementsQuerySchema) },
  },
  "/stock/adjustments": {
    post: { ...operation("Ajustar estoque", "caixa", 201), requestBody: body(stockAdjustmentSchema) },
  },
  "/finance/summary": { get: operation("Consultar resumo financeiro", "admin") },
  "/finance/entries": {
    get: { ...operation("Listar lançamentos", "admin"), parameters: query(financeEntriesQuerySchema) },
    post: { ...operation("Criar lançamento", "admin", 201), requestBody: body(createFinanceEntrySchema) },
  },
  "/public-orders/settings": { get: operation("Consultar configurações do pedido público", "público") },
  "/public-orders/checkout": {
    post: { ...operation("Criar pedido público", "público", 201), requestBody: body(publicCheckoutSchema) },
  },
  "/public-orders/{token}": {
    get: { ...operation("Consultar pedido público", "público"),
      parameters: [{ name: "token", in: "path", required: true, schema: { type: "string" } }] },
  },
};
