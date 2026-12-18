import { money, statusLabel } from "../utils/store";
import { getAssetUrl } from "../utils/assets";
import { useEffect, useState } from "react";
import { pickupAddress } from "../utils/store";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";

import { getOrderById, getPublicOrder } from "../services/orderService";

import type { Order } from "../types/order";

export function OrderDetails({
  publicReturn = false,
}: {
  publicReturn?: boolean;
}) {
  const { id } = useParams();
  const [params] = useSearchParams();
  const reference = publicReturn ? params.get("pedido") : id;
  if (!reference) return <Navigate to="/" replace />;
  return (
    <OrderView
      key={String(publicReturn) + reference}
      reference={reference}
      publicReturn={publicReturn}
    />
  );
}

function OrderView({
  reference,
  publicReturn,
}: {
  reference: string;
  publicReturn: boolean;
}) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const request = publicReturn
      ? getPublicOrder(reference)
      : getOrderById(Number(reference));
    request
      .then((result) => {
        if (active) setOrder(result);
      })
      .catch(() => {
        if (active) setOrder(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reference, publicReturn]);

  if (loading) {
    return (
      <main className="px-6 py-8">
        <p>Carregando pedido...</p>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="px-6 py-8">
        <p>Pedido não encontrado.</p>
      </main>
    );
  }

  return (
    <main className="px-6 py-8">
      <section className="mx-auto max-w-5xl">
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <h1 className="text-3xl font-bold text-[#070914]">
            Pedido #{order.id}
          </h1>

          <div className="mt-4 space-y-2 text-zinc-700">
            <p>Status: {statusLabel(order.status)}</p>
            {order.fulfillment_type === "pickup" && (
              <p>Retirada na loja · {pickupAddress}</p>
            )}
            {order.paymentStatus && (
              <p>Pagamento · {statusLabel(order.paymentStatus)}</p>
            )}
            {!publicReturn &&
              order.status === "pending" &&
              !["approved", "paid"].includes(order.paymentStatus ?? "") && (
                <Link
                  className="primary-button inline-block"
                  to={"/payment/" + order.id}
                >
                  Continuar pagamento
                </Link>
              )}

            <p>Total: {money(order.total)}</p>
          </div>

          <div className="mt-8 space-y-4">
            {order.items?.map((item) => (
              <article
                key={item.id}
                className="flex items-center gap-4 rounded-lg border border-zinc-100 p-4"
              >
                <img
                  src={getAssetUrl(item.image_url)}
                  alt={item.name}
                  className="h-20 w-20 rounded-lg object-cover"
                />

                <div className="flex-1">
                  <h2 className="font-semibold text-[#070914]">{item.name}</h2>

                  <p className="mt-1 text-sm text-zinc-700">
                    Quantidade: {item.quantity}
                  </p>
                </div>

                <strong className="text-[#070914]">{money(item.price)}</strong>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
