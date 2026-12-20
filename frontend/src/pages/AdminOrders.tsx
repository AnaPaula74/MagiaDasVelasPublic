import { storeDate } from "../utils/storeDate";
import { money } from "../utils/store";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  getAdminOrders,
  updateOrderStatus,
  type AdminOrder,
  type OrderStatus,
} from "../services/adminOrderService";

const statusOptions: OrderStatus[] = [
  "pending",
  "paid",
  "cancelled",
  "shipped",
  "delivered",
];

const statusLabels: Record<OrderStatus, string> = {
  pending: "Pendente",
  paid: "Pago",
  cancelled: "Cancelado",
  shipped: "Enviado",
  delivered: "Entregue",
};

export function AdminOrders() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    loadOrders();
  }, []);

  async function loadOrders() {
    try {
      setLoading(true);
      setError("");

      const data = await getAdminOrders();

      setOrders(data);
    } catch {
      setError("Não foi possível carregar os pedidos.");
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(orderId: number, status: OrderStatus) {
    try {
      setUpdatingId(orderId);
      setError("");
      setSuccessMessage("");

      await updateOrderStatus(orderId, status);

      setSuccessMessage(`Pedido #${orderId} atualizado com sucesso!`);
      await loadOrders();
    } catch {
      setError("Não foi possível atualizar o status do pedido.");
    } finally {
      setUpdatingId(null);
    }
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus = statusFilter ? order.status === statusFilter : true;

      const normalizedSearch = search.trim().toLowerCase();

      const matchesSearch = normalizedSearch
        ? String(order.id).includes(normalizedSearch) ||
          String(order.user_id).includes(normalizedSearch) ||
          (order.user_name ?? order.customer_name ?? "")
            .toLowerCase()
            .includes(normalizedSearch) ||
          (order.user_email ?? "").toLowerCase().includes(normalizedSearch)
        : true;

      return matchesStatus && matchesSearch;
    });
  }, [orders, statusFilter, search]);

  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(filteredOrders.length / 25));
  const current = Math.min(page, pages);
  return (
    <main className="page-shell">
      <section className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#070914]">
            Administração de pedidos
          </h1>

          <p className="mt-2 text-zinc-700">
            Vendas online e encomendas. Gerencie pedidos, consulte clientes e
            altere status.
          </p>
        </div>

        <div className="surface-card mb-6 grid gap-4 rounded-lg p-5 md:grid-cols-[1fr_240px_auto]">
          <div>
            <label
              htmlFor="AdminOrders-field-111"
              className="text-sm font-medium text-[#070914]"
            >
              Buscar
            </label>

            <input
              id="AdminOrders-field-111"
              type="text"
              value={search}
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
              placeholder="Pedido, usuário, nome ou e-mail"
              className="field-control"
            />
          </div>

          <div>
            <label
              htmlFor="AdminOrders-field-125"
              className="text-sm font-medium text-[#070914]"
            >
              Status
            </label>

            <select
              id="AdminOrders-field-125"
              value={statusFilter}
              onChange={(event) => {
                setPage(1);
                setStatusFilter(event.target.value);
              }}
              className="field-control"
            >
              <option value="">Todos</option>

              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {statusLabels[status]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("");
              }}
              className="secondary-button w-full"
            >
              Limpar
            </button>
          </div>
        </div>

        {error && (
          <p className="mb-4 rounded-lg bg-red-100 p-4 text-red-700">{error}</p>
        )}

        {successMessage && (
          <p className="mb-4 rounded-lg bg-green-100 p-4 text-green-700">
            {successMessage}
          </p>
        )}

        {loading && <p className="text-zinc-700">Carregando pedidos...</p>}

        {!loading && !error && filteredOrders.length === 0 && (
          <div className="surface-card rounded-lg p-8 text-center">
            <p className="text-zinc-700">Nenhum pedido encontrado.</p>
          </div>
        )}

        {!loading && !error && filteredOrders.length > 0 && (
          <div className="surface-card overflow-hidden rounded-lg">
            <div tabIndex={0} className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="bg-zinc-100 text-sm text-[#070914]">
                  <tr>
                    <th className="px-5 py-4">Pedido</th>
                    <th className="px-5 py-4">Cliente</th>
                    <th className="px-5 py-4">E-mail</th>
                    <th className="px-5 py-4">Total</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Criado em</th>
                    <th className="px-5 py-4">Ações</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-100">
                  {filteredOrders
                    .slice((current - 1) * 25, current * 25)
                    .map((order) => (
                      <tr key={order.id} className="text-sm text-zinc-700">
                        <td className="px-5 py-4 font-semibold text-[#070914]">
                          #{order.id}
                        </td>

                        <td className="px-5 py-4">
                          {order.user_name || order.customer_name || "—"}
                        </td>

                        <td className="px-5 py-4">{order.user_email || "—"}</td>

                        <td className="px-5 py-4">{money(order.total)}</td>

                        <td className="px-5 py-4">
                          <select
                            aria-label={`Status do pedido ${order.id}`}
                            value={order.status}
                            disabled={updatingId === order.id}
                            onChange={(event) =>
                              handleStatusChange(
                                order.id,
                                event.target.value as OrderStatus,
                              )
                            }
                            className="rounded-lg border border-zinc-200 px-3 py-2 outline-none focus:border-[#c9965a] disabled:opacity-60"
                          >
                            {statusOptions.map((status) => (
                              <option key={status} value={status}>
                                {statusLabels[status]}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-5 py-4">
                          {order.created_at ? storeDate(order.created_at) : "-"}
                        </td>

                        <td className="px-5 py-4">
                          <Link
                            to={`/admin/orders/${order.id}`}
                            className="rounded-full bg-[#070914] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#c9965a]"
                          >
                            Detalhes
                          </Link>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            {pages > 1 && (
              <nav
                className="flex flex-wrap justify-center items-center gap-3 py-3"
                aria-label="Páginas de pedidos"
              >
                <button
                  className="secondary-button"
                  disabled={current === 1}
                  onClick={() => setPage(current - 1)}
                >
                  Anterior
                </button>
                <span aria-live="polite">
                  {current} de {pages}
                </span>
                <button
                  className="secondary-button"
                  disabled={current === pages}
                  onClick={() => setPage(current + 1)}
                >
                  Próxima
                </button>
              </nav>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
