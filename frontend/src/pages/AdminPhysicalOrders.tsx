import { calendarDate, storeToday } from "../utils/storeDate";
import { FormEvent, useCallback, useEffect, useState } from "react";

import { useToast } from "../hooks/useToast";
import {
  createPosCustomOrder,
  getPosCustomOrders,
} from "../services/posService";
import type { PosCustomOrder } from "../types/pos";
import { getApiErrorMessage } from "../utils/validation";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function AdminPhysicalOrders() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<PosCustomOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [orderDate, setOrderDate] = useState(storeToday());
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [productType, setProductType] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [productAmount, setProductAmount] = useState("");

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setOrders(await getPosCustomOrders());
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível carregar encomendas."),
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    try {
      setSaving(true);
      await createPosCustomOrder({
        customerName,
        orderDate,
        expectedDeliveryDate,
        productType,
        depositAmount: Number(depositAmount || 0),
        productAmount: Number(productAmount || 0),
      });
      setCustomerName("");
      setExpectedDeliveryDate("");
      setProductType("");
      setDepositAmount("");
      setProductAmount("");
      showToast("Encomenda criada com sucesso.", "success");
      await loadOrders();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível criar a encomenda."),
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="page-eyebrow">Loja física</p>
          <h1 className="mt-2 text-3xl font-bold text-lunar-ink">
            Clientes loja física (encomendas)
          </h1>
          <p className="mt-2 max-w-3xl text-zinc-700">
            Cadastre encomendas feitas no balcão com cliente, datas, tipo de produto, sinal e valor final.
          </p>
        </div>

        <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
          <form onSubmit={handleSubmit} className="surface-card rounded-lg p-6">
            <h2 className="text-xl font-bold text-lunar-ink">Nova encomenda</h2>
            <div className="mt-5 grid gap-4">
              <label className="text-sm font-medium text-lunar-ink">
                Nome do cliente
                <input
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  className="field-control"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-lunar-ink">
                  Data do pedido
                  <input
                    type="date"
                    value={orderDate}
                    onChange={(event) => setOrderDate(event.target.value)}
                    className="field-control"
                  />
                </label>
                <label className="text-sm font-medium text-lunar-ink">
                  Data prevista para entrega
                  <input
                    type="date"
                    value={expectedDeliveryDate}
                    onChange={(event) => setExpectedDeliveryDate(event.target.value)}
                    className="field-control"
                  />
                </label>
              </div>
              <label className="text-sm font-medium text-lunar-ink">
                Tipo de produto
                <input
                  value={productType}
                  onChange={(event) => setProductType(event.target.value)}
                  className="field-control"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-lunar-ink">
                  Valor do sinal
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={depositAmount}
                    onChange={(event) => setDepositAmount(event.target.value)}
                    className="field-control"
                  />
                </label>
                <label className="text-sm font-medium text-lunar-ink">
                  Valor do produto
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={productAmount}
                    onChange={(event) => setProductAmount(event.target.value)}
                    className="field-control"
                  />
                </label>
              </div>
              <button disabled={saving} className="primary-button">
                {saving ? "Salvando..." : "Criar encomenda"}
              </button>
            </div>
          </form>

          <section className="surface-card overflow-hidden rounded-lg">
            <div className="border-b border-lunar-sand p-5">
              <h2 className="text-xl font-bold text-lunar-ink">
                Encomendas cadastradas
              </h2>
            </div>
            {loading ? (
              <p className="p-5 text-zinc-700">Carregando encomendas...</p>
            ) : orders.length === 0 ? (
              <p className="p-5 text-zinc-700">Nenhuma encomenda cadastrada.</p>
            ) : (
              <div tabIndex={0} className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-lunar-light text-lunar-ink">
                    <tr>
                      <th className="px-5 py-4">Cliente</th>
                      <th className="px-5 py-4">Produto</th>
                      <th className="px-5 py-4">Pedido</th>
                      <th className="px-5 py-4">Entrega</th>
                      <th className="px-5 py-4">Sinal</th>
                      <th className="px-5 py-4">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lunar-sand/60 text-zinc-700">
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td className="px-5 py-4 font-semibold text-lunar-ink">
                          {order.customer_name}
                        </td>
                        <td className="px-5 py-4">{order.product_type}</td>
                        <td className="px-5 py-4">
                          {calendarDate(order.order_date)}
                        </td>
                        <td className="px-5 py-4">
                          {calendarDate(order.expected_delivery_date)}
                        </td>
                        <td className="px-5 py-4">
                          {formatCurrency(Number(order.deposit_amount))}
                        </td>
                        <td className="px-5 py-4">
                          {formatCurrency(Number(order.product_amount))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
