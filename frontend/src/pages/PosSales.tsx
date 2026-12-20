import { storeDate } from "../utils/storeDate";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useToast } from "../hooks/useToast";
import { getPosSales } from "../services/posService";
import type { PosSale } from "../types/pos";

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

export function PosSales() {
  const { showToast } = useToast();
  const [sales, setSales] = useState<PosSale[]>([]);
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [status, setStatus] = useState("");

  const loadSales = useCallback(async () => {
    try {
      setLoading(true);
      const salesData = await getPosSales({
        paymentMethod: paymentMethod || undefined,
        status: status || undefined,
      });
      setSales(salesData);
    } catch {
      showToast("Não foi possível carregar as vendas da loja física.", "error");
    } finally {
      setLoading(false);
    }
  }, [paymentMethod, showToast, status]);

  useEffect(() => {
    void loadSales();
  }, [loadSales]);

  const totalListed = useMemo(() => sales.reduce((sum, sale) => {
    if (sale.status === "cancelled") {
      return sum;
    }

    return sum + Number(sale.total);
  }, 0), [sales]);

  return (
    <main className="page-shell">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#070914]">Loja física</h1>
            <p className="mt-2 text-zinc-700">
              Veja as vendas de caixa físico e acesse os detalhes.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to="/admin/pos"
              className="primary-button text-center text-sm"
            >
              Nova venda
            </Link>

            <button
              type="button"
              onClick={loadSales}
              className="secondary-button text-sm"
            >
              Atualizar
            </button>
          </div>
        </div>

        <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <select
            aria-label="Meio de pagamento" value={paymentMethod}
            onChange={(event) => setPaymentMethod(event.target.value)}
            className="field-control mt-0"
          >
            <option value="">Todos métodos</option>
            <option value="cash">Dinheiro</option>
            <option value="card">Cartão</option>
            <option value="pix">Pix</option>
            <option value="mercadopago">Mercado Pago</option>
          </select>

          <select
            aria-label="Status da venda" value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="field-control mt-0"
          >
            <option value="">Todos status</option>
            <option value="paid">Pago</option>
            <option value="cancelled">Cancelado</option>
          </select>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="surface-card rounded-lg p-4">
            <p className="text-sm text-zinc-600">Vendas listadas</p>
            <strong className="mt-1 block text-2xl text-[#070914]">
              {sales.length}
            </strong>
          </div>

          <div className="surface-card rounded-lg p-4 sm:col-span-2">
            <p className="text-sm text-zinc-600">Total pago nos filtros</p>
            <strong className="mt-1 block text-2xl text-[#070914]">
              {formatCurrency(totalListed)}
            </strong>
          </div>
        </div>

        {loading ? (
          <p className="text-zinc-700">Carregando histórico...</p>
        ) : sales.length === 0 ? (
          <div className="surface-card rounded-lg p-6 text-zinc-700">
            Nenhuma venda de loja física encontrada.
          </div>
        ) : (
          <div tabIndex={0} className="surface-card overflow-x-auto rounded-lg">
            <table className="w-full min-w-[720px] text-left text-sm text-zinc-700">
              <thead className="bg-zinc-100 text-[#070914]">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Funcionário</th>
                  <th className="px-4 py-3">Método</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {sales.map((sale) => (
                  <tr key={sale.id}>
                    <td className="px-4 py-3 font-semibold text-[#070914]">#{sale.id}</td>
                    <td className="px-4 py-3">{storeDate(sale.created_at, true)}</td>
                    <td className="px-4 py-3">{sale.sold_by_user_name ?? "-"}</td>
                    <td className="px-4 py-3">{paymentMethodLabels[sale.payment_method ?? ""] ?? "-"}</td>
                    <td className="px-4 py-3">{formatCurrency(Number(sale.total))}</td>
                    <td className="px-4 py-3">{statusLabels[sale.status] ?? sale.status}</td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/admin/pos/sales/${sale.id}`}
                        className="font-semibold text-[#070914] hover:underline"
                      >
                        Ver
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
