import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { getAdminOrders, type AdminOrder } from "../services/adminOrderService";
import {
  getExecutiveDashboard,
  getDashboardStats,
  getProductPerformance,
  getTopProducts,
} from "../services/dashboardService";
import { getInventory } from "../services/productService";
import type {
  DashboardStats,
  ExecutiveDashboard,
  ProductPerformance,
  TopProduct,
} from "../types/dashboard";
import type { Product } from "../types/product";
import { useToast } from "../hooks/useToast";
import { getApiErrorMessage } from "../utils/validation";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function AdminReports() {
  const { showToast } = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [executive, setExecutive] = useState<ExecutiveDashboard | null>(null);
  const [performance, setPerformance] = useState<ProductPerformance | null>(null);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    setLoading(true);

    const [
      statsResult,
      topProductsResult,
      ordersResult,
      productsResult,
      executiveResult,
      performanceResult,
    ] = await Promise.allSettled([
      getDashboardStats(),
      getTopProducts(8),
      getAdminOrders(),
      getInventory(),
      getExecutiveDashboard(),
      getProductPerformance(8),
    ]);

    if (statsResult.status === "fulfilled") setStats(statsResult.value);
    if (topProductsResult.status === "fulfilled") setTopProducts(topProductsResult.value);
    if (ordersResult.status === "fulfilled") setOrders(ordersResult.value);
    if (productsResult.status === "fulfilled") setProducts(productsResult.value);
    if (executiveResult.status === "fulfilled") setExecutive(executiveResult.value);
    if (performanceResult.status === "fulfilled") setPerformance(performanceResult.value);

    const hasError = [
      statsResult,
      topProductsResult,
      ordersResult,
      productsResult,
      executiveResult,
      performanceResult,
    ].some((result) => result.status === "rejected");

    if (hasError) {
      showToast(
        getApiErrorMessage(null, "Alguns dados dos relatórios demoraram ou falharam ao carregar."),
        "error"
      );
    }

    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const lowStockProducts = useMemo(
    () => products.filter((product) => product.stock <= (product.min_stock ?? 5)),
    [products]
  );

  const cancelledOrders = useMemo(
    () => orders.filter((order) => order.status === "cancelled"),
    [orders]
  );

  const reportCards = [
    {
      title: "Relatório de vendas online",
      description: `Pedidos online, receita e lucro estimado: ${formatCurrency(Number(stats?.totalOnlineProfit ?? 0))}.`,
      value: formatCurrency(Number(stats?.totalOnlineSales ?? 0)),
      to: "/admin/orders",
    },
    {
      title: "Relatório de vendas loja física",
      description: `Vendas físicas, caixa e lucro estimado: ${formatCurrency(Number(stats?.totalPosProfit ?? 0))}.`,
      value: formatCurrency(Number(stats?.totalPosSales ?? 0)),
      to: "/admin/pos/sales",
    },
    {
      title: "Lucro estimado total",
      description: "Calculado por item vendido usando preço de venda menos custo do produto.",
      value: formatCurrency(Number(stats?.totalProfit ?? 0)),
      to: "/admin/reports/profit",
    },
    {
      title: "Produtos vendidos",
      description: "Ranking dos itens mais vendidos no período.",
      value: `${topProducts.length} produto(s)`,
      to: "/admin/products",
    },
    {
      title: "Relatório de estoque",
      description: "Produtos em alerta, ajustes manuais e histórico de movimentações.",
      value: `${lowStockProducts.length} item(ns) baixo(s)`,
      to: "/admin/low-stock",
    },
    {
      title: "Clientes loja física (encomendas)",
      description: "Cadastre encomendas feitas no balcão.",
      value: "Abrir cadastro",
      to: "/admin/physical-orders",
    },
    {
      title: "Devoluções e cancelamentos",
      description: "Pedidos e vendas canceladas para acompanhamento.",
      value: `${cancelledOrders.length} cancelado(s)`,
      to: "/admin/orders",
    },
  ];

  return (
    <main className="page-shell">
      <section className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="page-eyebrow">Administração</p>
            <h1 className="mt-2 text-3xl font-bold text-lunar-ink">
              Relatórios
            </h1>
            <p className="mt-2 max-w-3xl text-zinc-700">
              Acompanhe vendas, caixa, produtos, estoque e clientes em um só lugar.
            </p>
          </div>
          <button
            type="button"
            onClick={loadReports}
            className="secondary-button"
          >
            Atualizar relatórios
          </button>
        </div>

        {loading && (
          <p className="mb-4 rounded-lg border border-lunar-sand bg-white/70 px-4 py-3 text-sm text-zinc-700">
            Atualizando dados dos relatórios...
          </p>
        )}

        <>
            <div className="grid gap-4 md:grid-cols-2">
              {reportCards.map((card) => {
                const content = (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-bold">{card.title}</h2>
                        <p className="mt-2 text-sm text-[#6f6256]">
                          {card.description}
                        </p>
                      </div>
                      <strong className="max-w-full text-right text-lg">
                        {card.value}
                      </strong>
                    </div>
                    {card.to && (
                      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-lunar-wine">
                        Clique para abrir
                      </p>
                    )}
                  </>
                );

                return card.to ? (
                  <Link
                    key={card.title}
                    to={card.to}
                    className="surface-card rounded-lg p-5 text-lunar-ink transition hover:-translate-y-0.5 hover:border-lunar-gold hover:shadow-md"
                  >
                    {content}
                  </Link>
                ) : (
                  <article
                    key={card.title}
                    className="surface-card rounded-lg p-5 text-lunar-ink"
                  >
                    {content}
                  </article>
                );
              })}
            </div>

            <section className="surface-card mt-8 rounded-lg p-6">
              <h2 className="text-xl font-bold text-[#070914]">
                Dashboard diário e mensal
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  ["Faturamento hoje", executive?.today.totalSales ?? 0],
                  ["Lucro hoje", executive?.today.totalProfit ?? 0],
                  ["Ticket médio hoje", executive?.today.averageTicket ?? 0],
                  ["Faturamento do mês", executive?.month.totalSales ?? 0],
                  ["Lucro do mês", executive?.month.totalProfit ?? 0],
                  ["Ticket médio mês", executive?.month.averageTicket ?? 0],
                  ["Produtos vendidos mês", executive?.month.totalProductsSold ?? 0],
                  ["Comparativo mês anterior", executive?.comparison.salesGrowthPercent ?? 0],
                ].map(([label, value]) => (
                  <article key={String(label)} className="rounded-lg border border-zinc-100 p-4">
                    <p className="text-sm text-zinc-600">{label}</p>
                    <strong className="mt-2 block text-2xl text-[#070914]">
                      {String(label).includes("Produtos")
                        ? Number(value).toFixed(0)
                        : String(label).includes("Comparativo")
                        ? `${Number(value).toFixed(1)}%`
                        : formatCurrency(Number(value))}
                    </strong>
                  </article>
                ))}
              </div>
            </section>

            <div className="mt-8 grid gap-6 xl:grid-cols-2">
              <section className="surface-card rounded-lg p-6">
                <h2 className="text-xl font-bold text-[#070914]">
                  Produtos mais vendidos
                </h2>
                <div className="mt-5 space-y-3">
                  {topProducts.length === 0 ? (
                    <p className="text-zinc-700">Nenhuma venda registrada.</p>
                  ) : (
                    topProducts.map((product) => (
                      <div
                        key={product.name}
                        className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-3"
                      >
                        <span className="font-medium text-[#070914]">
                          {product.name}
                        </span>
                        <span className="text-sm text-zinc-600">
                          {product.totalSold} vendido(s)
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section id="relatorio-lucro" className="surface-card scroll-mt-24 rounded-lg p-6">
                <h2 className="text-xl font-bold text-[#070914]">
                  Produtos mais lucrativos
                </h2>
                <div className="mt-5 space-y-3">
                  {(performance?.mostProfitable ?? []).map((product) => (
                    <div
                      key={product.name}
                      className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-3"
                    >
                      <div>
                        <p className="font-medium text-[#070914]">
                          {product.name}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {product.totalSold} vendido(s) · margem {Number(product.marginPercent ?? 0).toFixed(1)}%
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-[#070914]">
                        {formatCurrency(Number(product.profit ?? 0))}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="surface-card rounded-lg p-6">
                <h2 className="text-xl font-bold text-[#070914]">
                  Produtos com menor saída
                </h2>
                <div className="mt-5 space-y-3">
                  {(performance?.leastSold ?? []).map((product) => (
                    <div
                      key={product.name}
                      className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-3"
                    >
                      <span className="font-medium text-[#070914]">
                        {product.name}
                      </span>
                      <span className="text-sm text-zinc-600">
                        {product.totalSold} vendido(s)
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="surface-card rounded-lg p-6">
                <h2 className="text-xl font-bold text-[#070914]">
                  Produtos parados
                </h2>
                <p className="mt-2 text-sm text-zinc-600">
                  Tempo médio em estoque: {Number(performance?.averageDaysInStock ?? 0).toFixed(0)} dia(s)
                </p>
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  {[
                    ["30 dias", performance?.stagnant.days30.length ?? 0],
                    ["60 dias", performance?.stagnant.days60.length ?? 0],
                    ["90 dias", performance?.stagnant.days90.length ?? 0],
                  ].map(([label, value]) => (
                    <div key={String(label)} className="rounded-lg border border-zinc-100 p-4">
                      <p className="text-sm text-zinc-600">{label}</p>
                      <strong className="mt-2 block text-2xl text-[#070914]">
                        {value}
                      </strong>
                    </div>
                  ))}
                </div>
              </section>

              <section className="surface-card rounded-lg p-6 xl:col-span-2">
                <h2 className="text-xl font-bold text-[#070914]">
                  Resumo do PDV
                </h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-lg border border-zinc-100 p-4">
                    <p className="text-sm text-zinc-600">Vendas Loja Online</p>
                    <strong className="mt-2 block text-2xl text-[#070914]">
                      {stats?.totalOnlineOrders ?? 0}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-zinc-100 p-4">
                    <p className="text-sm text-zinc-600">Vendas loja física</p>
                    <strong className="mt-2 block text-2xl text-[#070914]">
                      {formatCurrency(Number(stats?.totalPosSales ?? 0))}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-zinc-100 p-4">
                    <p className="text-sm text-zinc-600">Produtos em alerta</p>
                    <strong className="mt-2 block text-2xl text-[#070914]">
                      {lowStockProducts.length}
                    </strong>
                  </div>
                </div>
              </section>
            </div>
        </>
      </section>
    </main>
  );
}
