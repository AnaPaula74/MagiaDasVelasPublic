import { storeDate } from "../utils/storeDate";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useToast } from "../hooks/useToast";
import { getPosSaleById, cancelPosSale } from "../services/posService";
import type { PosSale, PosSaleItem } from "../types/pos";
import { useAuth } from "../hooks/useAuth";

const paymentMethodLabels: Record<string, string> = {
  cash: "Dinheiro",
  card: "Cartão",
  pix: "Pix",
  mercadopago: "Mercado Pago",
};

const statusLabels: Record<string, string> = {
  paid: "Pago",
  cancelled: "Cancelado",
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function PosSaleDetails() {
  const { id } = useParams();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [sale, setSale] = useState<PosSale | null>(null);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadSale = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);
      const saleData = await getPosSaleById(Number(id));
      setSale(saleData);
    } catch {
      showToast("Não foi possível carregar a venda.", "error");
      navigate("/admin/pos/sales");
    } finally {
      setLoading(false);
    }
  }, [id, navigate, showToast]);

  useEffect(() => {
    void loadSale();
  }, [loadSale]);

  async function handleCancel() {
    if (!sale) return;

    const confirmed = window.confirm("Deseja cancelar esta venda?");
    if (!confirmed) return;

    try {
      setCancelling(true);
      await cancelPosSale(sale.id);
      showToast("Venda cancelada com sucesso.", "success");
      await loadSale();
    } catch {
      showToast("Não foi possível cancelar a venda.", "error");
    } finally {
      setCancelling(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  return (
    <main className="page-shell pos-receipt-page">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between print:hidden">
          <div>
            <h1 className="text-3xl font-bold text-[#070914]">Recibo da loja física</h1>
            <p className="mt-2 text-zinc-700">
              Visualize a venda, itens e estado atual.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap md:justify-end">
            <button
              type="button"
              onClick={handlePrint}
              className="secondary-button text-sm"
            >
              Imprimir recibo
            </button>

            <Link
              to="/admin/pos"
              className="primary-button text-center text-sm"
            >
              Nova venda
            </Link>

            <button
              type="button"
              onClick={() => navigate("/admin/pos/sales")}
              className="secondary-button text-sm"
            >
              Voltar
            </button>
          </div>
        </div>

        {loading || !sale ? (
          <p className="text-zinc-700">Carregando venda...</p>
        ) : (
          <div className="space-y-6">
            <section className="receipt-card overflow-hidden rounded-lg border border-[#d8b88f] bg-white shadow-sm">
              <div className="border-b border-[#d8b88f] bg-[#7d1f2d] px-6 py-5 text-white">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#d8b88f]">
                      Magia das Velas
                    </p>
                    <h2 className="mt-1 text-3xl font-bold leading-none">
                      Recibo de venda
                    </h2>
                  </div>
                  <div className="rounded border border-white/25 bg-white/10 px-4 py-3 text-left sm:text-right">
                    <p className="text-xs text-white/72">Venda</p>
                    <strong className="text-2xl">#{sale.id}</strong>
                  </div>
                </div>
              </div>

              <div className="grid gap-0 border-b border-[#d8b88f] md:grid-cols-3">
                {[
                  ["Data", storeDate(sale.created_at, true)],
                  ["Funcionário", sale.sold_by_user_name ?? "-"],
                  ["Status", statusLabels[sale.status] ?? sale.status],
                  ["Tipo", sale.customer_name === "Encomenda" ? "Encomenda" : "Venda"],
                  ["Pagamento", paymentMethodLabels[sale.payment_method ?? ""] ?? "-"],
                  ["Pago em", sale.paid_at ? storeDate(sale.paid_at, true) : "-"],
                ].map(([label, value]) => (
                  <div key={label} className="border-b border-[#efe0cb] px-6 py-4 md:border-r md:[&:nth-child(3n)]:border-r-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#6f6256]">
                      {label}
                    </p>
                    <p className="mt-1 break-words text-sm font-bold text-[#070914]">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="p-6">
                <h3 className="text-xl font-bold text-[#070914]">Itens vendidos</h3>

                <div className="mt-4 overflow-hidden rounded-lg border border-[#d8b88f]">
                  <table className="w-full text-left text-sm text-zinc-700">
                    <thead className="bg-[#f5efe6] text-xs uppercase tracking-wide text-[#6f6256]">
                      <tr>
                        <th className="px-4 py-3">Produto</th>
                        <th className="px-4 py-3 text-right">Unitário</th>
                        <th className="px-4 py-3 text-center">Qtd.</th>
                        <th className="px-4 py-3 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#efe0cb]">
                      {sale.items?.map((item: PosSaleItem) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3 font-medium text-[#070914]">
                            {item.name}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {formatCurrency(Number(item.price))}
                          </td>
                          <td className="px-4 py-3 text-center">{item.quantity}</td>
                          <td className="px-4 py-3 text-right font-semibold text-[#070914]">
                            {formatCurrency(Number(item.price * item.quantity))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_320px]">
                  <div className="rounded-lg border border-[#d8b88f] bg-[#fffaf3] p-4">
                    <h3 className="font-bold text-[#070914]">Pagamento</h3>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {sale.payment_method === "cash" && (
                        <>
                          <div>
                            <p className="text-xs text-[#6f6256]">Recebido</p>
                            <p className="font-bold text-[#070914]">
                              {formatCurrency(Number(sale.cash_received ?? sale.total))}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-[#6f6256]">Troco</p>
                            <p className="font-bold text-[#070914]">
                              {formatCurrency(Number(sale.change_amount ?? 0))}
                            </p>
                          </div>
                        </>
                      )}
                      {Number(sale.discount_amount) > 0 && (
                        <>
                          <div>
                            <p className="text-xs text-[#6f6256]">Desconto</p>
                            <p className="font-bold text-red-700">
                              {formatCurrency(Number(sale.discount_amount))}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-[#6f6256]">Autorizado por</p>
                            <p className="font-bold text-[#070914]">
                              {sale.discount_authorized_by_user_name ?? "-"}
                            </p>
                          </div>
                        </>
                      )}
                      {sale.cancelled_at && (
                        <div>
                          <p className="text-xs text-[#6f6256]">Cancelado em</p>
                          <p className="font-bold text-red-700">
                            {storeDate(sale.cancelled_at, true)}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#d8b88f] bg-[#f5efe6] p-4">
                    <div className="space-y-2 text-sm">
                      {sale.subtotal && (
                        <div className="flex justify-between gap-4">
                          <span className="text-[#6f6256]">Subtotal</span>
                          <strong>{formatCurrency(Number(sale.subtotal))}</strong>
                        </div>
                      )}
                      {Number(sale.discount_amount) > 0 && (
                        <div className="flex justify-between gap-4 text-red-700">
                          <span>Desconto</span>
                          <strong>-{formatCurrency(Number(sale.discount_amount))}</strong>
                        </div>
                      )}
                      <div className="border-t border-[#d8b88f] pt-3">
                        <span className="block text-xs font-bold uppercase tracking-wide text-[#6f6256]">
                          Total
                        </span>
                        <strong className="mt-1 block text-3xl text-[#7d1f2d]">
                          {formatCurrency(Number(sale.total))}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="mt-6 text-center text-xs text-[#6f6256]">
                  Obrigada pela preferência.
                </p>
              </div>
            </section>

            {user?.role === "admin" && sale.status === "paid" && (
              <button
                type="button"
                onClick={handleCancel}
                disabled={cancelling}
                className="rounded-full bg-red-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {cancelling ? "Cancelando..." : "Cancelar venda"}
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
