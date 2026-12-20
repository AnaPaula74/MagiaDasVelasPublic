import {
  stockAdjustmentSchema,
  stockMovementsQuerySchema,
} from "../../validators/stockValidator.js";

describe("stockValidator", () => {
  it("valida query de movimentações de estoque", () => {
    const result = stockMovementsQuerySchema.safeParse({
      productId: "10",
      type: "sale_pos",
      limit: "80",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data).toEqual({
        productId: 10,
        type: "sale_pos",
        limit: 80,
      });
    }
  });

  it("rejeita tipo inválido de movimentação", () => {
    const result = stockMovementsQuerySchema.safeParse({
      type: "supply",
    });

    expect(result.success).toBe(false);
  });

  it("valida ajuste manual de estoque", () => {
    const result = stockAdjustmentSchema.safeParse({
      productId: "4",
      nextStock: "12",
      reason: "Inventário semanal",
      type: "inventory",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data).toEqual({
        productId: 4,
        nextStock: 12,
        reason: "Inventário semanal",
        type: "inventory",
      });
    }
  });

  it("rejeita ajuste sem motivo", () => {
    const result = stockAdjustmentSchema.safeParse({
      productId: 4,
      nextStock: 12,
      reason: "",
    });

    expect(result.success).toBe(false);
  });
});
