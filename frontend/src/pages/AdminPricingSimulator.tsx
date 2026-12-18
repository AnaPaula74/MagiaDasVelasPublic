import { FormEvent, useState } from "react";

import { useToast } from "../hooks/useToast";
import { simulatePricing } from "../services/dashboardService";
import type { PricingSimulation } from "../types/dashboard";
import { getApiErrorMessage } from "../utils/validation";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function AdminPricingSimulator() {
  const { showToast } = useToast();
  const [cost, setCost] = useState("10");
  const [desiredMarginPercent, setDesiredMarginPercent] = useState("70");
  const [onlineFeePercent, setOnlineFeePercent] = useState("8");
  const [shippingCost, setShippingCost] = useState("0");
  const [operationalCost, setOperationalCost] = useState("0");
  const [result, setResult] = useState<PricingSimulation | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    try {
      setLoading(true);
      const simulation = await simulatePricing({
        cost: Number(cost),
        desiredMarginPercent: Number(desiredMarginPercent),
        onlineFeePercent: Number(onlineFeePercent || 0),
        shippingCost: Number(shippingCost || 0),
        operationalCost: Number(operationalCost || 0),
      });
      setResult(simulation);
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível simular o preço."),
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="mx-auto max-w-5xl">
        <div className="mb-8">
          <p className="page-eyebrow">Precificação</p>
          <h1 className="mt-2 text-3xl font-bold text-lunar-ink">
            Simulador de precificação
          </h1>
          <p className="mt-2 max-w-3xl text-zinc-700">
            Informe custo, margem desejada, taxas e custos operacionais para sugerir preços por canal.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <form onSubmit={handleSubmit} className="surface-card rounded-lg p-6">
            <div className="grid gap-4">
              <label className="text-sm font-medium text-lunar-ink">
                Custo de aquisição
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={cost}
                  onChange={(event) => setCost(event.target.value)}
                  className="field-control"
                />
              </label>

              <label className="text-sm font-medium text-lunar-ink">
                Lucro desejado (%)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={desiredMarginPercent}
                  onChange={(event) => setDesiredMarginPercent(event.target.value)}
                  className="field-control"
                />
              </label>

              <label className="text-sm font-medium text-lunar-ink">
                Taxa loja virtual (%)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={onlineFeePercent}
                  onChange={(event) => setOnlineFeePercent(event.target.value)}
                  className="field-control"
                />
              </label>

              <label className="text-sm font-medium text-lunar-ink">
                Frete/custo médio online
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={shippingCost}
                  onChange={(event) => setShippingCost(event.target.value)}
                  className="field-control"
                />
              </label>

              <label className="text-sm font-medium text-lunar-ink">
                Custo operacional
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={operationalCost}
                  onChange={(event) => setOperationalCost(event.target.value)}
                  className="field-control"
                />
              </label>

              <button disabled={loading} className="primary-button">
                {loading ? "Calculando..." : "Calcular preço"}
              </button>
            </div>
          </form>

          <section className="surface-card rounded-lg p-6">
            <h2 className="text-xl font-bold text-lunar-ink">
              Resultado sugerido
            </h2>

            {!result ? (
              <p className="mt-4 text-zinc-700">
                Preencha os dados e calcule para ver a sugestão.
              </p>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <article className="rounded-lg border border-lunar-sand bg-white/65 p-5">
                  <p className="text-sm text-zinc-600">Preço loja física</p>
                  <strong className="mt-2 block text-3xl text-lunar-ink">
                    {formatCurrency(Number(result.physicalPrice))}
                  </strong>
                  <p className="mt-2 text-sm text-zinc-600">
                    Lucro: {formatCurrency(Number(result.physicalProfit))}
                  </p>
                </article>

                <article className="rounded-lg border border-lunar-sand bg-white/65 p-5">
                  <p className="text-sm text-zinc-600">Preço loja virtual</p>
                  <strong className="mt-2 block text-3xl text-lunar-ink">
                    {formatCurrency(Number(result.onlinePrice))}
                  </strong>
                  <p className="mt-2 text-sm text-zinc-600">
                    Lucro: {formatCurrency(Number(result.onlineProfit))}
                  </p>
                </article>

                <article className="rounded-lg border border-lunar-sand bg-white/65 p-5 sm:col-span-2">
                  <p className="text-sm text-zinc-600">Taxa estimada da loja virtual</p>
                  <strong className="mt-2 block text-2xl text-lunar-ink">
                    {formatCurrency(Number(result.onlineFeeAmount))}
                  </strong>
                </article>
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
