import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import {
  closeCashSession,
  createPosSale,
  getCurrentCashSession,
  openCashSession,
  searchPosProducts,
} from "../services/posService";
import type { Product } from "../types/product";
import type { CreatePosSalePayload, PosCashSession } from "../types/pos";
import { getApiErrorMessage } from "../utils/validation";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function Pos() {
  const { showToast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [cashSession, setCashSession] = useState<PosCashSession | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [openingAmount, setOpeningAmount] = useState("0");
  const [closingAmount, setClosingAmount] = useState("");
  const [closingNotes, setClosingNotes] = useState("");

  const [search, setSearch] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [paymentMethod, setPaymentMethod] =
    useState<CreatePosSalePayload["paymentMethod"]>("cash");
  const [saleKind, setSaleKind] = useState<"sale" | "order">("sale");
  const [discountAmount, setDiscountAmount] = useState("");
  const [discountReason, setDiscountReason] = useState("");
  const [cashReceived, setCashReceived] = useState("");
  const [cart, setCart] = useState<Array<{ product: Product; quantity: number }>>([]);

  const loadSession = useCallback(async () => {
    try {
      setSessionLoading(true);
      const session = await getCurrentCashSession();
      setCashSession(session);
      if (session) {
        setClosingAmount(String(Number(session.expectedAmount).toFixed(2)));
      }
    } catch {
      showToast("Não foi possível carregar o caixa atual.", "error");
    } finally {
      setSessionLoading(false);
    }
  }, [showToast]);

  const loadProducts = useCallback(async (term = search) => {
    const normalizedSearch = term.trim();

    if (!normalizedSearch) {
      setProducts([]);
      return;
    }

    try {
      setLoading(true);
      const productsData = await searchPosProducts(normalizedSearch);
      setProducts(productsData);
    } catch {
      showToast("Não foi possível buscar produtos para a loja física.", "error");
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  useEffect(() => {
    const normalizedSearch = search.trim();

    if (normalizedSearch.length === 0) {
      setProducts([]);
      return;
    }

    if (normalizedSearch.length < 3) {
      return;
    }

    const timer = window.setTimeout(() => {
      void loadProducts(normalizedSearch);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [loadProducts, search]);

  async function handleSearch() {
    await loadProducts();
  }

  function addToCart(product: Product) {
    setCart((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      const currentQuantity = existing?.quantity ?? 0;

      if (currentQuantity >= product.stock) {
        showToast("Estoque máximo deste produto já está no carrinho.", "error");
        return current;
      }

      if (existing) {
        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { product, quantity: 1 }];
    });
  }

  function updateQuantity(productId: number, quantity: number) {
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setCart((current) => current.filter((item) => item.product.id !== productId));
      return;
    }

    setCart((current) =>
      current.map((item) => {
        if (item.product.id !== productId) {
          return item;
        }

        return {
          ...item,
          quantity: Math.min(Math.floor(quantity), item.product.stock),
        };
      })
    );
  }

  function removeFromCart(productId: number) {
    setCart((current) => current.filter((item) => item.product.id !== productId));
  }

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const price = item.product.physical_price ?? item.product.price;
      return sum + price * item.quantity;
    }, 0);
  }, [cart]);

  const total = subtotal;
  const discountValue = Math.min(Number(discountAmount || 0), Math.max(subtotal - 0.01, 0));
  const payableTotal = Math.max(subtotal - discountValue, 0);
  const changeValue =
    paymentMethod === "cash"
      ? Math.max(Number(cashReceived || payableTotal) - payableTotal, 0)
      : 0;
  const cartTotalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const canSubmit = cart.length > 0;

  async function handleSubmit() {
    if (!canSubmit) {
      showToast("Adicione ao menos um item ao carrinho.", "error");
      return;
    }

    if (!cashSession) {
      showToast("Abra o caixa antes de finalizar vendas.", "error");
      return;
    }

    const invalidItem = cart.find(
      (item) =>
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0 ||
        item.quantity > item.product.stock
    );

    if (invalidItem) {
      showToast("Revise as quantidades antes de finalizar a venda.", "error");
      return;
    }

    if (discountValue > 0 && user?.role !== "admin") {
      showToast("Desconto precisa ser autorizado por admin.", "error");
      return;
    }

    if (discountValue > 0 && !discountReason.trim()) {
      showToast("Informe o motivo do desconto.", "error");
      return;
    }

    if (paymentMethod === "cash" && Number(cashReceived || payableTotal) < payableTotal) {
      showToast("Valor recebido é menor que o total.", "error");
      return;
    }

    const payload: CreatePosSalePayload = {
      customerName: saleKind === "order" ? "Encomenda" : undefined,
      paymentMethod,
      discountAmount: discountValue || undefined,
      discountReason: discountReason.trim() || undefined,
      cashReceived:
        paymentMethod === "cash"
          ? Number(cashReceived || payableTotal)
          : undefined,
      items: cart.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
      })),
    };

    try {
      setSaving(true);
      const result = await createPosSale(payload);
      const saleId = result.id ?? result.orderId;
      showToast("Venda concluída com sucesso!", "success");
      setCart([]);
      setSaleKind("sale");
      setDiscountAmount("");
      setDiscountReason("");
      setCashReceived("");
      await loadSession();
      if (saleId) {
        navigate(`/admin/pos/sales/${saleId}`);
      }
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível finalizar a venda."),
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleOpenSession() {
    try {
      const session = await openCashSession({
        openingAmount: Number(openingAmount || 0),
      });

      setCashSession(session);
      setClosingAmount(String(Number(session.expectedAmount).toFixed(2)));
      showToast("Caixa aberto com sucesso.", "success");
    } catch (error) {
      showToast(getApiErrorMessage(error, "Não foi possível abrir o caixa."), "error");
    }
  }

  async function handleCloseSession() {
    try {
      await closeCashSession({
        closingAmount: Number(closingAmount || 0),
        notes: closingNotes.trim() || undefined,
      });
      setCashSession(null);
      setCart([]);
      setClosingNotes("");
      showToast("Caixa fechado com sucesso.", "success");
    } catch (error) {
      showToast(getApiErrorMessage(error, "Não foi possível fechar o caixa."), "error");
    }
  }

  if (sessionLoading) {
    return (
      <main className="page-shell">
        <p className="text-zinc-700">Carregando caixa...</p>
      </main>
    );
  }

  if (!cashSession) {
    return (
      <main className="page-shell">
        <section className="surface-card mx-auto max-w-5xl rounded-lg p-6 sm:p-8">
          <p className="page-eyebrow">Loja física</p>
          <h1 className="mt-2 text-3xl font-bold text-lunar-ink">
            Abertura de caixa
          </h1>
          <p className="mt-2 text-sm text-[#6f6256]">
            Informe o fundo inicial para começar as vendas do turno.
          </p>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <div>
              <label htmlFor="Pos-field-302" className="text-sm font-medium text-[#070914]">
                Funcionário
              </label>
              <input id="Pos-field-302"
                type="text"
                value={user?.email ?? user?.name ?? ""}
                readOnly
                className="field-control bg-white/60"
              />
            </div>

            <div>
              <label htmlFor="Pos-field-314" className="text-sm font-medium text-[#070914]">
                Fundo inicial
              </label>
              <input id="Pos-field-314"
                type="number"
                min="0"
                step="0.01"
                value={openingAmount}
                onChange={(event) => setOpeningAmount(event.target.value)}
                className="field-control"
              />
            </div>
            <button
              type="button"
              onClick={handleOpenSession}
              className="primary-button lg:col-span-2"
            >
              Abrir caixa
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px]">
        <header className="mb-4 flex flex-col gap-3 rounded-lg border border-[#d8b88f] bg-white px-5 py-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7d1f2d]">
              PDV loja física
            </p>
            <h1 className="mt-1 text-3xl font-bold text-[#070914]">
              Caixa #{cashSession.id}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-16 w-40 flex-col justify-center rounded border border-[#d8b88f] bg-[#f5efe6] px-4">
              <span className="block text-xs text-[#6f6256]">Fundo inicial</span>
              <strong className="text-sm text-[#070914]">
                {formatCurrency(Number(cashSession.opening_amount))}
              </strong>
            </div>
            <div className="flex h-16 w-40 flex-col justify-center rounded border border-[#d8b88f] bg-[#f5efe6] px-4">
              <span className="block text-xs text-[#6f6256]">Esperado em caixa</span>
              <strong className="text-sm text-[#070914]">
                {formatCurrency(Number(cashSession.expectedAmount))}
              </strong>
            </div>
            <Link
              to="/admin/pos/sales"
              className="rounded border border-[#7d1f2d] px-4 py-3 text-sm font-bold text-[#7d1f2d] transition hover:bg-[#7d1f2d] hover:text-white"
            >
              Vendas loja física
            </Link>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
          <section className="rounded-lg border border-[#d8b88f] bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
              <div className="min-w-0 flex-1">
                <label className="text-sm font-bold text-[#070914]">
                  Buscar produto
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void handleSearch();
                      }
                    }}
                    placeholder="Nome ou ID"
                    className="h-12 min-w-0 flex-1 rounded border border-[#d8b88f] bg-white px-4 text-base text-lunar-ink outline-none transition placeholder:text-lunar-ink/45 focus:border-[#7d1f2d] focus:shadow-[0_0_0_3px_rgba(125,31,45,0.1)]"
                  />
                  <button
                    type="button"
                    onClick={handleSearch}
                    className="h-12 rounded border border-[#7d1f2d] bg-[#7d1f2d] px-6 text-sm font-bold text-white transition hover:bg-[#641723]"
                  >
                    Buscar
                  </button>
                </div>
              </div>

              <div className="flex h-12 w-full items-center justify-between rounded border border-[#d8b88f] bg-[#f5efe6] px-4 xl:w-44">
                <span className="block text-xs text-[#6f6256]">Itens no pedido</span>
                <strong className="text-lg text-[#070914]">{cartTotalItems}</strong>
              </div>
            </div>

            <div className="mt-5 min-h-[520px]">
              {loading ? (
                <div className="flex min-h-[520px] items-center justify-center rounded-lg border border-dashed border-[#d8b88f] bg-[#f5efe6]/60 text-zinc-700">
                  Buscando produtos...
                </div>
              ) : products.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((product) => {
                    const quantityInCart =
                      cart.find((item) => item.product.id === product.id)?.quantity ?? 0;
                    const isUnavailable = product.stock <= quantityInCart;

                    return (
                      <article
                        key={product.id}
                        className="flex min-h-36 flex-col justify-between rounded-lg border border-[#d8b88f] bg-[#fffaf3] p-4 transition hover:border-[#7d1f2d]"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h2 className="line-clamp-2 text-sm font-bold text-[#070914]">
                                {product.name}
                              </h2>
                              <p className="mt-1 text-xs text-[#6f6256]">
                                ID {product.id}
                              </p>
                            </div>
                            <span className="rounded border border-[#d8b88f] bg-white px-2 py-1 text-xs font-bold text-[#070914]">
                              {product.stock}
                            </span>
                          </div>
                          <p className="mt-3 text-xl font-bold text-[#070914]">
                            {formatCurrency(Number(product.physical_price ?? product.price))}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => addToCart(product)}
                          disabled={isUnavailable}
                          className="mt-4 h-10 rounded border border-[#7d1f2d] bg-white px-4 text-sm font-bold text-[#7d1f2d] transition hover:bg-[#7d1f2d] hover:text-white disabled:cursor-not-allowed disabled:border-zinc-300 disabled:bg-zinc-100 disabled:text-zinc-500"
                        >
                          {isUnavailable ? "Sem estoque" : "Adicionar"}
                        </button>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="flex min-h-[520px] flex-col items-center justify-center rounded-lg border border-dashed border-[#d8b88f] bg-[#f5efe6]/55 px-6 text-center">
                  <h2 className="text-2xl font-bold text-lunar-ink">
                    Busque um produto para vender
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-[#6f6256]">
                    Digite o nome ou ID e adicione o item ao pedido.
                  </p>
                </div>
              )}
            </div>
          </section>

          <aside className="rounded-lg border border-[#d8b88f] bg-white shadow-sm">
            <div className="border-b border-[#d8b88f] p-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7d1f2d]">
                Pedido
              </p>
              <h2 className="mt-1 text-3xl font-bold text-[#070914]">
                {formatCurrency(Number(payableTotal))}
              </h2>
            </div>

            <div className="max-h-[360px] overflow-y-auto p-5">
              {cart.length === 0 ? (
                <p className="rounded border border-dashed border-[#d8b88f] bg-[#f5efe6]/70 p-4 text-sm text-[#6f6256]">
                  Adicione produtos para iniciar a venda.
                </p>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="rounded border border-[#d8b88f] bg-[#fffaf3] p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="line-clamp-2 text-sm font-bold text-[#070914]">
                            {item.product.name}
                          </p>
                          <p className="mt-1 text-xs text-[#6f6256]">
                            {formatCurrency(Number(item.product.physical_price ?? item.product.price))} cada
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.product.id)}
                          className="rounded border border-red-200 bg-white px-2 py-1 text-xs font-bold text-red-700 transition hover:bg-red-50"
                        >
                          Remover
                        </button>
                      </div>
                      <div className="mt-3 grid grid-cols-[88px_1fr] items-center gap-3">
                        <input
                          type="number"
                          min="1"
                          max={item.product.stock}
                          value={item.quantity}
                          onChange={(event) =>
                            updateQuantity(item.product.id, Number(event.target.value))
                          }
                          className="h-10 rounded border border-[#d8b88f] bg-white px-3 text-center text-sm font-bold text-lunar-ink outline-none focus:border-[#7d1f2d]"
                        />
                        <span className="text-right text-sm font-bold text-[#070914]">
                          {formatCurrency(Number((item.product.physical_price ?? item.product.price) * item.quantity))}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4 border-t border-[#d8b88f] bg-[#f5efe6] p-5">
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["sale", "Venda"],
                  ["order", "Encomenda"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setSaleKind(value as "sale" | "order")}
                    className={
                      saleKind === value
                        ? "h-11 rounded border border-[#7d1f2d] bg-[#7d1f2d] px-3 text-sm font-bold text-white"
                        : "h-11 rounded border border-[#d8b88f] bg-white px-3 text-sm font-bold text-lunar-ink transition hover:border-[#7d1f2d]"
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="rounded border border-[#d8b88f] bg-white p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#6f6256]">Subtotal</span>
                  <strong className="text-[#070914]">
                    {formatCurrency(Number(total))}
                  </strong>
                </div>
                {discountValue > 0 && (
                  <div className="mt-2 flex items-center justify-between text-sm">
                    <span className="text-red-700">Desconto</span>
                    <strong className="text-red-700">
                      -{formatCurrency(discountValue)}
                    </strong>
                  </div>
                )}
                <div className="mt-3 border-t border-[#d8b88f] pt-3">
                  <span className="block text-xs font-bold uppercase tracking-wide text-[#6f6256]">
                    Total
                  </span>
                  <strong className="mt-1 block text-4xl leading-none text-[#7d1f2d]">
                    {formatCurrency(Number(payableTotal))}
                  </strong>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#070914]">
                  Método de pagamento
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {[
                    ["cash", "Dinheiro"],
                    ["card", "Cartão"],
                    ["pix", "Pix"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        setPaymentMethod(value as CreatePosSalePayload["paymentMethod"])
                      }
                      className={
                        paymentMethod === value
                          ? "h-11 rounded border border-[#7d1f2d] bg-[#7d1f2d] px-2 text-sm font-bold text-white"
                          : "h-11 rounded border border-[#d8b88f] bg-white px-2 text-sm font-bold text-lunar-ink transition hover:border-[#7d1f2d]"
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <div>
                  <label htmlFor="Pos-field-608" className="block text-xs font-bold uppercase tracking-wide text-[#6f6256]">
                    Desconto
                  </label>
                  <input id="Pos-field-608"
                    type="number"
                    min="0"
                    step="0.01"
                    value={discountAmount}
                    onChange={(event) => setDiscountAmount(event.target.value)}
                    disabled={user?.role !== "admin"}
                    className="mt-2 h-11 w-full rounded border border-[#d8b88f] bg-white px-3 text-sm text-lunar-ink outline-none transition focus:border-[#7d1f2d] disabled:bg-zinc-100"
                  />
                </div>
                <div>
                  <label htmlFor="Pos-field-622" className="block text-xs font-bold uppercase tracking-wide text-[#6f6256]">
                    Motivo
                  </label>
                  <input id="Pos-field-622"
                    type="text"
                    value={discountReason}
                    onChange={(event) => setDiscountReason(event.target.value)}
                    disabled={user?.role !== "admin"}
                    className="mt-2 h-11 w-full rounded border border-[#d8b88f] bg-white px-3 text-sm text-lunar-ink outline-none transition focus:border-[#7d1f2d] disabled:bg-zinc-100"
                  />
                </div>
              </div>

              {paymentMethod === "cash" && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  <div>
                    <label htmlFor="Pos-field-638" className="block text-xs font-bold uppercase tracking-wide text-[#6f6256]">
                      Valor recebido
                    </label>
                    <input id="Pos-field-638"
                      type="number"
                      min="0"
                      step="0.01"
                      value={cashReceived}
                      onChange={(event) => setCashReceived(event.target.value)}
                      placeholder={payableTotal.toFixed(2)}
                      className="mt-2 h-11 w-full rounded border border-[#d8b88f] bg-white px-3 text-sm text-lunar-ink outline-none transition focus:border-[#7d1f2d]"
                    />
                  </div>
                  <div className="rounded border border-[#d8b88f] bg-white p-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#6f6256]">
                      Troco
                    </p>
                    <p className="mt-1 text-2xl font-bold text-[#070914]">
                      {formatCurrency(changeValue)}
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleSubmit}
                disabled={saving || !canSubmit}
                className="h-14 w-full rounded border border-[#7d1f2d] bg-[#7d1f2d] text-base font-bold text-white shadow-sm transition hover:bg-[#641723] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Finalizando..." : "Finalizar venda"}
              </button>
            </div>
          </aside>
        </div>

        <section className="mt-4 rounded-lg border border-[#d8b88f] bg-white p-5 shadow-sm">
          <div className="grid gap-3 lg:grid-cols-[1fr_1fr_1fr_minmax(260px,1.3fr)_160px] lg:items-end">
            <div className="rounded border border-[#d8b88f] bg-[#f5efe6] p-3">
              <p className="text-xs text-[#6f6256]">Dinheiro</p>
              <strong className="text-[#070914]">
                {formatCurrency(Number(cashSession.cash_sales_total))}
              </strong>
            </div>
            <div className="rounded border border-[#d8b88f] bg-[#f5efe6] p-3">
              <p className="text-xs text-[#6f6256]">Cartão</p>
              <strong className="text-[#070914]">
                {formatCurrency(Number(cashSession.card_sales_total))}
              </strong>
            </div>
            <div className="rounded border border-[#d8b88f] bg-[#f5efe6] p-3">
              <p className="text-xs text-[#6f6256]">Pix</p>
              <strong className="text-[#070914]">
                {formatCurrency(Number(cashSession.pix_sales_total))}
              </strong>
            </div>
            <div>
              <label htmlFor="Pos-field-695" className="text-sm font-bold text-[#070914]">
                Observações do fechamento
              </label>
              <input id="Pos-field-695"
                value={closingNotes}
                onChange={(event) => setClosingNotes(event.target.value)}
                className="mt-2 h-11 w-full rounded border border-[#d8b88f] bg-white px-3 text-sm text-lunar-ink outline-none transition placeholder:text-lunar-ink/45 focus:border-[#7d1f2d]"
                placeholder="Conferência ou diferenças do turno"
              />
            </div>
            <button
              type="button"
              onClick={handleCloseSession}
              className="h-11 rounded border border-red-600 px-4 text-sm font-bold text-red-700 transition hover:bg-red-50"
            >
              Fechar caixa
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
