import { storeDate } from "../utils/storeDate";
import { money } from "../utils/store";
import { getAssetUrl } from "../utils/assets";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  getAdminOrderById,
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

export function AdminOrderDetails() {
  const { id } = useParams();

  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (id) {
      loadOrder(Number(id));
    }
  }, [id]);

  async function loadOrder(orderId: number) {
    try {
      setLoading(true);
      setError("");

      const data = await getAdminOrderById(orderId);

      setOrder(data);
    } catch {
      setError("Não foi possível carregar o pedido.");
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(status: OrderStatus) {
    if (!order) return;

    try {
      setUpdating(true);
      setError("");
      setSuccessMessage("");

      await updateOrderStatus(order.id, status);

      setSuccessMessage("Status atualizado com sucesso.");
      await loadOrder(order.id);
    } catch {
      setError("Não foi possível atualizar o status.");
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <main className="px-6 py-8">
        <section className="mx-auto max-w-5xl">
          <p className="text-zinc-700">Carregando pedido...</p>
        </section>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="px-6 py-8">
        <section className="mx-auto max-w-5xl">
          <p className="rounded-lg bg-red-100 p-4 text-red-700">
            {error || "Pedido não encontrado."}
          </p>

          <Link
            to="/admin/orders"
            className="mt-4 inline-block text-zinc-700 hover:text-[#070914]"
          >
            Voltar para pedidos
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="px-6 py-8">
      <section className="mx-auto max-w-5xl">
        <Link
          to="/admin/orders"
          className="text-sm font-medium text-zinc-600 hover:text-[#070914]"
        >
          ← Voltar para pedidos
        </Link>

        <div className="mt-6 rounded-lg bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[#070914]">
                Pedido #{order.id}
              </h1>

              <div className="mt-4 space-y-2 text-zinc-700">
                <p>
                  Cliente:{" "}
                  <strong className="text-[#070914]">
                    {order.user_name}
                  </strong>
                </p>

                <p>E-mail: {order.user_email}</p>
                {order.fulfillment_type==="pickup" && <p>Retirada na loja</p>}

                <p>
                  Total:{" "}
                  <strong className="text-[#070914]">
                    {money(order.total)}
                  </strong>
                </p>

                <p>
                  Criado em:{" "}
                  {order.created_at
                    ? storeDate(order.created_at, true)
                    : "-"}
                </p>
              </div>
            </div>

            <div className="min-w-[220px]">
              <label htmlFor="AdminOrderDetails-field-151" className="text-sm font-medium text-[#070914]">
                Status do pedido
              </label>

              <select id="AdminOrderDetails-field-151"
                aria-label="Status do pedido" value={order.status}
                disabled={updating}
                onChange={(event) =>
                  handleStatusChange(event.target.value as OrderStatus)
                }
                className="mt-1 w-full rounded-lg border border-zinc-200 px-4 py-3 outline-none focus:border-[#c9965a] disabled:opacity-60"
              >
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p className="mt-5 rounded-lg bg-red-100 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {successMessage && (
            <p className="mt-5 rounded-lg bg-green-100 p-3 text-sm text-green-700">
              {successMessage}
            </p>
          )}
        </div>

        <div className="mt-6 rounded-lg bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#070914]">
            Itens do pedido
          </h2>

          {!order.items || order.items.length === 0 ? (
            <p className="mt-4 text-zinc-700">
              Nenhum item encontrado neste pedido.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {order.items.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col gap-4 rounded-lg border border-zinc-100 p-4 sm:flex-row sm:items-center"
                >
                  {item.image_url ? (
                    <img
                      src={getAssetUrl(item.image_url)}
                      alt={item.name}
                      className="h-24 w-full rounded-lg object-cover sm:w-24"
                    />
                  ) : (
                    <div className="flex h-24 w-full items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 sm:w-24">
                      Sem imagem
                    </div>
                  )}

                  <div className="flex-1">
                    <h3 className="font-semibold text-[#070914]">
                      {item.name}
                    </h3>

                    <p className="mt-1 text-sm text-zinc-700">
                      Quantidade: {item.quantity}
                    </p>

                    <p className="mt-1 text-sm text-zinc-700">
                      Preço unitário: {money(item.price)}
                    </p>
                  </div>

                  <strong className="text-[#070914]">
                    R$ {(Number(item.price) * item.quantity).toFixed(2)}
                  </strong>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}