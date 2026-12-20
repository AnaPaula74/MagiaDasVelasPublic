import { money, statusLabel } from "../utils/store";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getOrders } from "../services/orderService";

import type { Order } from "../types/order";

export function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, []);

  async function loadOrders() {
    setLoading(true);
    setFailed(false);
    try {
      const data = await getOrders();
      setOrders(data);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="px-6 py-8">
      <section className="mx-auto max-w-5xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#070914]">Meus pedidos</h1>

          <p className="mt-2 text-zinc-700">
            Histórico completo dos seus pedidos.
          </p>
        </div>

        {loading && <p className="text-zinc-700">Carregando pedidos...</p>}

        {failed && (
          <p role="alert">
            Não foi possível consultar seus pedidos.{" "}
            <button className="secondary-button" onClick={loadOrders}>
              Tentar novamente
            </button>
          </p>
        )}
        {!loading && !failed && orders.length === 0 && (
          <div className="rounded-lg bg-white p-8 text-center shadow-sm">
            <p className="text-zinc-700">Você ainda não realizou pedidos.</p>
          </div>
        )}

        <div className="space-y-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-lg bg-white p-6 shadow-sm"
            >
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#070914]">
                    Pedido #{order.id}
                  </h2>

                  <p className="mt-1 text-sm text-zinc-700">
                    Status: {statusLabel(order.status)}
                  </p>

                  <p className="mt-1 text-sm text-zinc-700">
                    Total: {money(order.total)}
                  </p>
                </div>

                <Link
                  to={`/orders/${order.id}`}
                  className="rounded-full bg-[#070914] px-5 py-3 text-center font-medium text-white transition hover:bg-[#c9965a]"
                >
                  Ver detalhes
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
