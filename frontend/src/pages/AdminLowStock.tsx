import { storeDate } from "../utils/storeDate";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useToast } from "../hooks/useToast";
import { getInventory } from "../services/productService";
import {
  adjustStock,
  getStockMovements,
  type StockMovement,
} from "../services/stockService";
import type { Product } from "../types/product";
import { getApiErrorMessage } from "../utils/validation";

const movementLabels: Record<string, string> = {
  entry: "Entrada",
  sale_online: "Venda online",
  sale_pos: "Venda loja física",
  sale_cancelled: "Cancelamento",
  adjustment: "Ajuste",
  loss: "Perda",
  inventory: "Inventário",
};

export function AdminLowStock() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [stockByProduct, setStockByProduct] = useState<Record<number, string>>(
    {},
  );
  const [reasonByProduct, setReasonByProduct] = useState<
    Record<number, string>
  >({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);

  const loadStock = useCallback(async () => {
    try {
      setLoading(true);
      const [productsData, movementsData] = await Promise.all([
        getInventory(),
        getStockMovements({ limit: 30 }),
      ]);

      setProducts(productsData);
      setMovements(movementsData);
      setStockByProduct(
        Object.fromEntries(
          productsData.map((product) => [product.id, String(product.stock)]),
        ),
      );
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível carregar o estoque."),
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadStock();
  }, [loadStock]);

  const lowStockProducts = useMemo(
    () =>
      products.filter((product) => product.stock <= (product.min_stock ?? 5)),
    [products],
  );

  async function handleSave(product: Product) {
    const rawStock = stockByProduct[product.id]?.trim();
    const nextStock = rawStock ? Number(rawStock) : NaN;
    const reason = reasonByProduct[product.id]?.trim() ?? "";

    if (!Number.isInteger(nextStock) || nextStock < 0) {
      showToast("Informe uma quantidade válida.", "error");
      return;
    }

    if (!reason) {
      showToast("Informe o motivo do ajuste.", "error");
      return;
    }

    try {
      setSavingId(product.id);
      await adjustStock({
        productId: product.id,
        nextStock,
        expectedStock: product.stock,
        reason,
        type: "adjustment",
      });
      showToast("Estoque atualizado com sucesso.", "success");
      setReasonByProduct((current) => ({ ...current, [product.id]: "" }));
      await loadStock();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível atualizar o estoque."),
        "error",
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main className="page-shell">
      <section className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="page-eyebrow">Estoque</p>
            <h1 className="mt-2 text-3xl font-bold text-lunar-ink">
              Produtos em alerta
            </h1>
            <p className="mt-2 max-w-2xl text-zinc-700">
              Itens aparecem aqui quando o estoque atual fica no mínimo
              cadastrado ou abaixo dele (padrão de 5 unidades).
            </p>
          </div>

          <button
            type="button"
            onClick={loadStock}
            className="secondary-button"
          >
            Atualizar lista
          </button>
        </div>

        {loading ? (
          <p className="text-zinc-700">Carregando estoque...</p>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[1.35fr_0.85fr]">
            <section className="surface-card overflow-hidden rounded-lg">
              {lowStockProducts.length === 0 ? (
                <div className="p-8 text-center text-zinc-700">
                  Nenhum produto em falta no momento.
                </div>
              ) : (
                <div tabIndex={0} className="overflow-x-auto">
                  <table className="w-full min-w-[820px] text-left">
                    <thead className="bg-lunar-light text-sm text-lunar-ink">
                      <tr>
                        <th className="px-5 py-4">Produto</th>
                        <th className="px-5 py-4">Estoque</th>{" "}
                        <th className="px-5 py-4">Nova qtd.</th>
                        <th className="px-5 py-4">Motivo</th>
                        <th className="px-5 py-4">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-lunar-sand/60 text-sm text-zinc-700">
                      {lowStockProducts.map((product) => (
                        <tr key={product.id}>
                          <td className="px-5 py-4 font-semibold text-lunar-ink">
                            {product.name}
                          </td>
                          <td className="px-5 py-4">{product.stock}</td>{" "}
                          <td className="px-5 py-4">
                            <input
                              type="number"
                              aria-label={`Novo estoque de ${product.name}`}
                              min="0"
                              value={
                                stockByProduct[product.id] ??
                                String(product.stock)
                              }
                              onChange={(event) =>
                                setStockByProduct((current) => ({
                                  ...current,
                                  [product.id]: event.target.value,
                                }))
                              }
                              className="field-control mt-0 max-w-28"
                            />
                          </td>
                          <td className="px-5 py-4">
                            <input
                              type="text"
                              aria-label={`Motivo do ajuste de ${product.name}`}
                              value={reasonByProduct[product.id] ?? ""}
                              onChange={(event) =>
                                setReasonByProduct((current) => ({
                                  ...current,
                                  [product.id]: event.target.value,
                                }))
                              }
                              placeholder="Ex: compra, inventário"
                              className="field-control mt-0 min-w-48"
                            />
                          </td>
                          <td className="px-5 py-4">
                            <button
                              type="button"
                              onClick={() => handleSave(product)}
                              disabled={savingId === product.id}
                              className="primary-button px-4 py-2 text-sm"
                            >
                              {savingId === product.id
                                ? "Salvando..."
                                : "Salvar"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="surface-card rounded-lg p-5">
              <h2 className="text-xl font-bold text-lunar-ink">
                Histórico recente
              </h2>

              {movements.length === 0 ? (
                <p className="mt-4 text-sm text-zinc-700">
                  Nenhuma movimentação registrada ainda.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {movements.map((movement) => (
                    <article
                      key={movement.id}
                      className="rounded-lg border border-lunar-sand bg-white/65 p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-lunar-ink">
                            {movement.product_name}
                          </p>
                          <p className="mt-1 text-xs text-zinc-600">
                            {movementLabels[movement.type] ?? movement.type} ·{" "}
                            {storeDate(movement.created_at, true)}
                          </p>
                        </div>
                        <strong
                          className={
                            movement.quantity_change > 0
                              ? "text-green-700"
                              : "text-[#7d1f2d]"
                          }
                        >
                          {movement.quantity_change > 0 ? "+" : ""}
                          {movement.quantity_change}
                        </strong>
                      </div>
                      <p className="mt-2 text-xs text-zinc-600">
                        {movement.previous_stock} → {movement.next_stock}
                        {movement.reason ? ` · ${movement.reason}` : ""}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </section>
    </main>
  );
}
