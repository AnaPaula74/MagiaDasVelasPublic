import { calendarDate } from "../utils/storeDate";
import { FormEvent, useCallback, useEffect, useState } from "react";

import { useToast } from "../hooks/useToast";
import {
  createFinanceEntry,
  getFinanceEntries,
  getFinanceSummary,
  type FinanceEntry,
  type FinanceEntryStatus,
  type FinanceEntryType,
  type FinanceSummary,
} from "../services/financeService";
import { getApiErrorMessage } from "../utils/validation";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

const typeLabels: Record<FinanceEntryType, string> = {
  income: "Entrada",
  expense: "Despesa",
  payable: "Conta a pagar",
  receivable: "Conta a receber",
};

const statusLabels: Record<FinanceEntryStatus, string> = {
  pending: "Pendente",
  paid: "Pago",
  cancelled: "Cancelado",
};

export function AdminFinance() {
  const { showToast } = useToast();
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [entries, setEntries] = useState<FinanceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [type, setType] = useState<FinanceEntryType>("expense");
  const [category, setCategory] = useState("Embalagens");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<FinanceEntryStatus>("paid");

  const loadFinance = useCallback(async () => {
    try {
      setLoading(true);
      const [summaryData, entriesData] = await Promise.all([
        getFinanceSummary(),
        getFinanceEntries(),
      ]);
      setSummary(summaryData);
      setEntries(entriesData);
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível carregar o financeiro."),
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadFinance();
  }, [loadFinance]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    try {
      setSaving(true);
      await createFinanceEntry({
        type,
        category,
        description,
        amount: Number(amount),
        dueDate: dueDate || undefined,
        status,
      });
      setDescription("");
      setAmount("");
      setDueDate("");
      showToast("Lançamento criado com sucesso.", "success");
      await loadFinance();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível salvar o lançamento."),
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  const summaryCards = [
    ["Entradas loja online", summary?.onlineIncome ?? 0],
    ["Entradas loja física", summary?.posIncome ?? 0],
    ["Saídas/despesas pagas", summary?.expenses ?? 0],
    ["Saldo atual", summary?.currentBalance ?? 0],
    ["Lucro líquido estimado", summary?.estimatedNetProfit ?? 0],
    ["Contas vencidas", (summary?.overduePayables ?? 0) + (summary?.overdueReceivables ?? 0)],
  ];

  return (
    <main className="page-shell">
      <section className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="page-eyebrow">Financeiro</p>
            <h1 className="mt-2 text-3xl font-bold text-lunar-ink">
              Controle financeiro
            </h1>
            <p className="mt-2 max-w-3xl text-zinc-700">
              Acompanhe entradas, despesas, contas a pagar, contas a receber e lucro líquido estimado.
            </p>
          </div>
          <button type="button" onClick={loadFinance} className="secondary-button">
            Atualizar financeiro
          </button>
        </div>

        {loading ? (
          <p className="text-zinc-700">Carregando financeiro...</p>
        ) : (
          <>
            <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {summaryCards.map(([label, value]) => (
                <article key={label} className="surface-card rounded-lg p-5">
                  <p className="text-sm text-zinc-600">{label}</p>
                  <strong className="mt-2 block text-2xl text-lunar-ink">
                    {formatCurrency(Number(value))}
                  </strong>
                </article>
              ))}
            </section>

            <section className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
              <form onSubmit={handleSubmit} className="surface-card rounded-lg p-6">
                <h2 className="text-xl font-bold text-lunar-ink">
                  Novo lançamento
                </h2>

                <div className="mt-5 grid gap-4">
                  <label className="text-sm font-medium text-lunar-ink">
                    Tipo
                    <select
                      value={type}
                      onChange={(event) => setType(event.target.value as FinanceEntryType)}
                      className="field-control"
                    >
                      <option value="expense">Despesa</option>
                      <option value="payable">Conta a pagar</option>
                      <option value="receivable">Conta a receber</option>
                      <option value="income">Entrada manual</option>
                    </select>
                  </label>

                  <label className="text-sm font-medium text-lunar-ink">
                    Categoria
                    <select
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                      className="field-control"
                    >
                      <option>Aluguel</option>
                      <option>Luz</option>
                      <option>Água</option>
                      <option>Internet</option>
                      <option>Embalagens</option>
                      <option>Transporte</option>
                      <option>Fornecedores</option>
                      <option>Fretes</option>
                      <option>Taxas</option>
                      <option>Impostos</option>
                    </select>
                  </label>

                  <label className="text-sm font-medium text-lunar-ink">
                    Descrição
                    <input
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      className="field-control"
                    />
                  </label>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-medium text-lunar-ink">
                      Valor
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        className="field-control"
                      />
                    </label>

                    <label className="text-sm font-medium text-lunar-ink">
                      Vencimento
                      <input
                        type="date"
                        value={dueDate}
                        onChange={(event) => setDueDate(event.target.value)}
                        className="field-control"
                      />
                    </label>
                  </div>

                  <label className="text-sm font-medium text-lunar-ink">
                    Status
                    <select
                      value={status}
                      onChange={(event) => setStatus(event.target.value as FinanceEntryStatus)}
                      className="field-control"
                    >
                      <option value="paid">Pago</option>
                      <option value="pending">Pendente</option>
                      <option value="cancelled">Cancelado</option>
                    </select>
                  </label>

                  <button disabled={saving} className="primary-button">
                    {saving ? "Salvando..." : "Salvar lançamento"}
                  </button>
                </div>
              </form>

              <section className="surface-card overflow-hidden rounded-lg">
                <div className="border-b border-lunar-sand p-5">
                  <h2 className="text-xl font-bold text-lunar-ink">
                    Contas e despesas
                  </h2>
                </div>
                <div tabIndex={0} className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-lunar-light text-lunar-ink">
                      <tr>
                        <th className="px-5 py-4">Tipo</th>
                        <th className="px-5 py-4">Categoria</th>
                        <th className="px-5 py-4">Descrição</th>
                        <th className="px-5 py-4">Valor</th>
                        <th className="px-5 py-4">Vencimento</th>
                        <th className="px-5 py-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-lunar-sand/60 text-zinc-700">
                      {entries.map((entry) => (
                        <tr key={entry.id}>
                          <td className="px-5 py-4">{typeLabels[entry.type]}</td>
                          <td className="px-5 py-4">{entry.category}</td>
                          <td className="px-5 py-4">{entry.description}</td>
                          <td className="px-5 py-4">{formatCurrency(Number(entry.amount))}</td>
                          <td className="px-5 py-4">
                            {entry.due_date
                              ? calendarDate(entry.due_date)
                              : "-"}
                          </td>
                          <td className="px-5 py-4">{statusLabels[entry.status]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </section>
          </>
        )}
      </section>
    </main>
  );
}
