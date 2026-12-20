import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  getDashboardStats,
  getExecutiveDashboard,
  getProductPerformance,
} from "../services/dashboardService";
import type {
  DashboardStats,
  ExecutiveDashboard,
  ProductPerformance,
} from "../types/dashboard";
import { useToast } from "../hooks/useToast";
import { getApiErrorMessage } from "../utils/validation";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function AdminProfitReport() {
  const { showToast } = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [executive, setExecutive] = useState<ExecutiveDashboard | null>(null);
  const [performance, setPerformance] = useState<ProductPerformance | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfitReport = useCallback(async () => {
    try {
      setLoading(true);
      const [statsData, executiveData, performanceData] = await Promise.all([
        getDashboardStats(),
        getExecutiveDashboard(),
        getProductPerformance(20),
      ]);

      setStats(statsData);
      setExecutive(executiveData);
      setPerformance(performanceData);
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível carregar o relatório de lucro."),
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadProfitReport();
  }, [loadProfitReport]);

  return (
    <main className="page-shell">
      <section className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="page-eyebrow">Relatórios</p>
            <h1 className="mt-2 text-3xl font-bold text-lunar-ink">
              Relatório de lucro
            </h1>
            <p className="mt-2 max-w-3xl text-zinc-700">
              Calculado por item vendido usando preço de venda menos custo do produto.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/admin/reports" className="secondary-button text-center">
              Voltar aos relatórios
            </Link>
            <button
              type="button"
              onClick={loadProfitReport}
              className="primary-button"
            >
              Atualizar lucro
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-zinc-700">Carregando relatório de lucro...</p>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                ["Lucro estimado total", stats?.totalProfit ?? 0],
                ["Lucro loja virtual", stats?.totalOnlineProfit ?? 0],
                ["Lucro loja física", stats?.totalPosProfit ?? 0],
              ].map(([label, value]) => (
                <article key={String(label)} className="surface-card rounded-lg p-5">
                  <p className="text-sm text-[#6f6256]">{label}</p>
                  <strong className="mt-2 block text-3xl text-[#070914]">
                    {formatCurrency(Number(value))}
                  </strong>
                </article>
              ))}
            </div>

            <section className="surface-card mt-8 rounded-lg p-6">
              <h2 className="text-xl font-bold text-[#070914]">
                Indicadores de lucro
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["Lucro hoje", executive?.today.totalProfit ?? 0],
                  ["Faturamento hoje", executive?.today.totalSales ?? 0],
                  ["Lucro do mês", executive?.month.totalProfit ?? 0],
                  ["Faturamento do mês", executive?.month.totalSales ?? 0],
                ].map(([label, value]) => (
                  <article key={String(label)} className="rounded-lg border border-zinc-100 bg-white/60 p-4">
                    <p className="text-sm text-zinc-600">{label}</p>
                    <strong className="mt-2 block text-2xl text-[#070914]">
                      {formatCurrency(Number(value))}
                    </strong>
                  </article>
                ))}
              </div>
            </section>

            <section className="surface-card mt-8 rounded-lg p-6">
              <h2 className="text-xl font-bold text-[#070914]">
                Produtos mais lucrativos
              </h2>
              <div tabIndex={0} className="mt-5 overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-lunar-sand text-xs uppercase tracking-wide text-[#6f6256]">
                      <th className="py-3 pr-4">Produto</th>
                      <th className="py-3 pr-4">Vendidos</th>
                      <th className="py-3 pr-4">Lucro</th>
                      <th className="py-3 pr-4">Margem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(performance?.mostProfitable ?? []).map((product) => (
                      <tr key={product.name} className="border-b border-lunar-sand/60">
                        <td className="py-3 pr-4 font-semibold text-[#070914]">
                          {product.name}
                        </td>
                        <td className="py-3 pr-4 text-zinc-700">
                          {product.totalSold}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-[#070914]">
                          {formatCurrency(Number(product.profit ?? 0))}
                        </td>
                        <td className="py-3 pr-4 text-zinc-700">
                          {Number(product.marginPercent ?? 0).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {(performance?.mostProfitable ?? []).length === 0 && (
                  <p className="py-6 text-zinc-700">
                    Nenhuma venda com lucro calculado foi encontrada.
                  </p>
                )}
              </div>
            </section>
          </>
        )}
      </section>
    </main>
  );
}
