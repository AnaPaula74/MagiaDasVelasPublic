import { storeDate } from "../utils/storeDate";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { getAdminOrders, type AdminOrder } from "../services/adminOrderService";
import { getInventory } from "../services/productService";

import {
  getExecutiveDashboard,
  getDashboardStats,
} from "../services/dashboardService";

import type {
  DashboardStats,
  ExecutiveDashboard,
} from "../types/dashboard";
import type { Product } from "../types/product";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function formatDate(date?: string) {
  if (!date) return "-";

  return storeDate(date);
}

export function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [executive, setExecutive] = useState<ExecutiveDashboard | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [latestOrders, setLatestOrders] = useState<AdminOrder[]>([]);

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      setLoading(true);
      setDetailsLoading(false);
      setError("");
      const statsData = await getDashboardStats();
      setStats(statsData);
      setLoading(false);

      setDetailsLoading(true);
      const [executiveData, productsData, ordersData] = await Promise.all([
        getExecutiveDashboard(),
        getInventory(),
        getAdminOrders(),
      ]);

      setExecutive(executiveData);
      setProducts(productsData);
      setLatestOrders(ordersData);
    } catch {
      setError("Não foi possível carregar o dashboard.");
    } finally {
      setLoading(false);
      setDetailsLoading(false);
    }
  }

  const lowStockProducts = useMemo(
    () => products.filter((product) => product.stock <= (product.min_stock ?? 5)),
    [products]
  );

  const recentEncomendas = useMemo(
    () =>
      latestOrders
        .filter((order) => order.customer_name === "Encomenda")
        .slice(0, 5),
    [latestOrders]
  );

  const dashboardActions = [
    {
      label: "Editar página principal",
      description: "Banners, textos e destaques da vitrine.",
      to: "/admin/content",
    },
    {
      label: "Produtos e custos",
      description: "Cadastro, preços, custo, lucro e imagens.",
      to: "/admin/products",
    },
    {
      label: "Categorias",
      description: "Organização dos produtos da loja.",
      to: "/admin/categories",
    },
    {
      label: "Relatórios e lucro",
      description: "Vendas, lucro, estoque e indicadores.",
      to: "/admin/reports",
    },
    {
      label: "Vendas online e encomendas",
      description: "Pedidos da loja virtual.",
      to: "/admin/orders",
    },
    {
      label: "Clientes loja física (encomendas)",
      description: "Cadastre encomendas feitas no balcão.",
      to: "/admin/physical-orders",
    },
    {
      label: "Estoque e alertas",
      description: "Baixa disponibilidade e movimentações.",
      to: "/admin/low-stock",
    },
    {
      label: "Controle financeiro",
      description: "Despesas, contas, saldo e lucro líquido.",
      to: "/admin/finance",
    },
    {
      label: "Simulador de precificação",
      description: "Calcule preço físico e virtual pela margem.",
      to: "/admin/pricing",
    },
  ];

  const metricCards = [
    {
      label: "Vendas Loja Online",
      value: formatCurrency(Number(stats?.totalOnlineSales ?? 0)),
      detail: `${stats?.totalOnlineOrders ?? 0} pedido(s) online`,
    },
    {
      label: "Vendas loja física",
      value: formatCurrency(Number(stats?.totalPosSales ?? 0)),
      detail: `${stats?.totalPosOrders ?? 0} venda(s) no PDV`,
    },
    {
      label: "Produtos em alerta",
      value: String(lowStockProducts.length),
      detail: "Produtos com baixa disponibilidade",
    },
    {
      label: "Lucro estimado total",
      value: formatCurrency(Number(stats?.totalProfit ?? 0)),
      detail: "Preço vendido menos custo do produto",
    },
    {
      label: "Lucro loja online",
      value: formatCurrency(Number(stats?.totalOnlineProfit ?? 0)),
      detail: "Lucro estimado dos pedidos online",
    },
    {
      label: "Lucro loja física",
      value: formatCurrency(Number(stats?.totalPosProfit ?? 0)),
      detail: "Lucro estimado das vendas no PDV",
    },
    {
      label: "Usuários",
      value: String(stats?.totalUsers ?? 0),
      detail: "Contas cadastradas",
    },
    {
      label: "Produtos",
      value: String(stats?.totalProducts ?? 0),
      detail: "Produtos ativos no catálogo",
    },
  ];

  return (
    <main className="page-shell">
      <section className="mx-auto max-w-7xl">
        <div className="mb-8 rounded-lg border border-[#9f3444] bg-[#7d1f2d] p-5 text-lunar-light shadow-[0_16px_42px_rgba(125,31,45,0.20)] sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-lunar-sand">
                Área administrativa
              </p>

              <h1 className="mt-2 text-3xl font-bold text-lunar-light sm:text-4xl">
                Dashboard
              </h1>

              <p className="mt-2 max-w-2xl text-sm text-lunar-light/82">
                Controle a loja virtual, a loja física, encomendas, produtos, estoque e relatórios em um só lugar.
              </p>
            </div>

            <button
              type="button"
              onClick={loadDashboard}
              className="w-full rounded border border-lunar-sand bg-lunar-light px-4 py-3 text-sm font-bold text-[#7d1f2d] transition hover:bg-white lg:w-auto"
            >
              Atualizar dados
            </button>
          </div>
        </div>

        {loading && (
          <p className="text-zinc-700">Carregando dashboard...</p>
        )}

        {error && (
          <p className="rounded-lg bg-red-100 p-4 text-red-700">
            {error}
          </p>
        )}

        <section className="mb-8">
              <div className="surface-card rounded-lg p-5">
                <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>                    <h2 className="mt-1 text-2xl font-bold text-lunar-ink">
                      Gestão da loja
                    </h2>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {dashboardActions.map((action) => (
                    <Link
                      key={action.label}
                      to={action.to}
                      className="rounded-lg border border-lunar-sand bg-lunar-light/75 p-4 text-lunar-ink transition hover:-translate-y-0.5 hover:border-lunar-gold hover:bg-white"
                    >
                      <span className="block text-sm font-bold">
                        {action.label}
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-[#6f6256]">
                        {action.description}
                      </span>
                    </Link>
                  ))}
                  <Link
                    to="/admin/pos"
                    className="rounded-lg border border-[#9f3444] bg-[#7d1f2d] p-4 text-lunar-light shadow-[0_10px_24px_rgba(125,31,45,0.16)] transition hover:-translate-y-0.5 hover:bg-[#6b1725]"
                  >
                    <span className="block text-sm font-bold">
                      Abertura de caixa
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-lunar-light/82">
                      Abra o caixa antes de registrar as vendas da loja física.
                    </span>
                  </Link>
                </div>
              </div>
            </section>

            {!loading && !error && (<>
<section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {metricCards.map((card) => (
                <article
                  key={card.label}
                  className="surface-card rounded-lg p-5"
                >
                  <p className="text-sm text-zinc-600">
                    {card.label}
                  </p>

                  <strong className="mt-2 block text-3xl">
                    {card.value}
                  </strong>

                  <p className="mt-2 text-xs text-zinc-500">
                    {card.detail}
                  </p>
                </article>
              ))}
            </section>

            <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
              <div className="surface-card rounded-lg p-6">
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="page-eyebrow">Estoque</p>
                    <h2 className="mt-1 text-2xl font-bold text-lunar-ink">
                      Produtos em alerta
                    </h2>
                  </div>

                  <Link
                    to="/admin/low-stock"
                    className="secondary-button px-4 py-2 text-sm"
                  >
                    Gerenciar estoque
                  </Link>
                </div>

                {detailsLoading ? (
                  <p className="rounded-lg border border-lunar-sand bg-lunar-light/70 p-4 text-sm text-[#6f6256]">Carregando estoque...</p>
                ) : lowStockProducts.length === 0 ? (
                  <p className="rounded-lg border border-lunar-sand bg-lunar-light/70 p-4 text-sm text-[#6f6256]">
                    Nenhum produto em alerta no momento.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {lowStockProducts.slice(0, 6).map((product) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-lunar-sand bg-white/60 p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-lunar-ink">
                            {product.name}
                          </p>
                          <p className="text-xs text-[#6f6256]">
                            ID {product.id}
                          </p>
                        </div>
                        <strong className="rounded border border-lunar-gold px-3 py-1 text-sm text-[#7d1f2d]">
                          {product.stock}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="surface-card rounded-lg p-6">
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="page-eyebrow">Pedidos</p>
                    <h2 className="mt-1 text-2xl font-bold text-lunar-ink">
                      Encomendas
                    </h2>
                  </div>

                  <Link
                    to="/admin/orders"
                    className="secondary-button px-4 py-2 text-sm"
                  >
                    Ver pedidos
                  </Link>
                </div>

                {detailsLoading ? (
                  <p className="rounded-lg border border-lunar-sand bg-lunar-light/70 p-4 text-sm text-[#6f6256]">Carregando pedidos...</p>
                ) : recentEncomendas.length === 0 ? (
                  <p className="rounded-lg border border-lunar-sand bg-lunar-light/70 p-4 text-sm text-[#6f6256]">
                    Nenhuma encomenda encontrada.
                  </p>
                ) : (
                  <div tabIndex={0} className="overflow-x-auto">
                    <table className="w-full min-w-[620px] text-left text-sm">
                      <thead className="text-xs uppercase text-[#6f6256]">
                        <tr>
                          <th className="pb-3">Pedido</th>
                          <th className="pb-3">Cliente</th>
                          <th className="pb-3">Total</th>
                          <th className="pb-3">Data</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lunar-sand/60 text-zinc-700">
                        {recentEncomendas.map((order) => (
                          <tr key={order.id}>
                            <td className="py-3 font-semibold text-lunar-ink">
                              #{order.id}
                            </td>
                            <td className="py-3">{order.user_name}</td>
                            <td className="py-3">
                              {formatCurrency(Number(order.total))}
                            </td>
                            <td className="py-3">
                              {formatDate(order.created_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>

            <section className="surface-card mt-8 rounded-lg p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-xl font-bold text-[#070914]">
                  Indicadores
                </h2>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {detailsLoading ? <p className="mt-5 rounded-lg border border-lunar-sand bg-white/65 p-4 text-sm text-[#6f6256]">Calculando indicadores...</p> : [
                  ["Faturamento hoje", executive?.today.totalSales ?? 0],
                  ["Lucro hoje", executive?.today.totalProfit ?? 0],
                  ["Pedidos hoje", executive?.today.totalOrders ?? 0],
                  ["Ticket médio hoje", executive?.today.averageTicket ?? 0],
                  ["Faturamento mês", executive?.month.totalSales ?? 0],
                  ["Lucro mês", executive?.month.totalProfit ?? 0],
                  ["Pedidos mês", executive?.month.totalOrders ?? 0],
                  ["Comparativo mês", executive?.comparison.salesGrowthPercent ?? 0],
                ].map(([label, value]) => (
                  <article key={String(label)} className="rounded-lg border border-lunar-sand bg-white/65 p-4">
                    <p className="text-sm text-zinc-600">{label}</p>
                    <strong className="mt-2 block text-2xl text-[#070914]">
                      {String(label).includes("Pedidos")
                        ? Number(value).toFixed(0)
                        : String(label).includes("Comparativo")
                        ? `${Number(value).toFixed(1)}%`
                        : formatCurrency(Number(value))}
                    </strong>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </section>
    </main>
  );
}
