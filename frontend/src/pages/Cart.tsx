import { money } from "../utils/store";
import { getAssetUrl } from "../utils/assets";
import { pickupAddress, landmark, whatsapp } from "../utils/store";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useCart } from "../hooks/useCart";
import { useToast } from "../hooks/useToast";
import { checkout } from "../services/orderService";
import { getApiErrorMessage } from "../utils/validation";

export function Cart() {
  const navigate = useNavigate();

  const {
    items,
    total,
    loading,
    failed,
    resetCart,
    loadCart,
    updateQuantity,
    removeProduct,
    clear,
  } = useCart();

  const { showToast } = useToast();

  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [clearing, setClearing] = useState(false);

  const [editing, setEditing] = useState(false);
  const unavailable = items.some(
    (item) => item.stock !== undefined && item.stock < item.quantity,
  );
  const busy = editing || clearing || loading || checkoutLoading || failed;

  const [mode, setMode] = useState<"pickup" | "delivery" | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const quote = whatsapp(
    "Olá! Gostaria de combinar a entrega e consultar frete e prazo para estes itens:\n" +
      items
        .map(
          (item) =>
            item.quantity + " × " + item.name + " (#" + item.product_id + ")",
        )
        .join("\n"),
  );

  async function handleIncrease(
    cartItemId: number,
    quantity: number,
    stock?: number,
  ) {
    if (stock !== undefined && quantity >= stock) {
      showToast("Quantidade máxima em estoque atingida.", "error");
      return;
    }

    try {
      setEditing(true);
      await updateQuantity(cartItemId, quantity + 1);
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível atualizar a quantidade."),
        "error",
      );
    } finally {
      setEditing(false);
    }
  }

  async function handleDecrease(cartItemId: number, quantity: number) {
    try {
      setEditing(true);
      if (quantity <= 1) {
        await removeProduct(cartItemId);
        showToast("Produto removido do carrinho.", "success");
        return;
      }

      await updateQuantity(cartItemId, quantity - 1);
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível atualizar o carrinho."),
        "error",
      );
    } finally {
      setEditing(false);
    }
  }

  async function handleRemove(cartItemId: number) {
    try {
      setEditing(true);
      await removeProduct(cartItemId);
      showToast("Produto removido do carrinho.", "success");
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível remover o produto."),
        "error",
      );
    } finally {
      setEditing(false);
    }
  }

  async function handleClearCart() {
    const confirmed = window.confirm(
      "Tem certeza que deseja limpar todo o carrinho?",
    );

    if (!confirmed) return;

    try {
      setClearing(true);

      await clear();

      showToast("Carrinho limpo com sucesso!", "success");
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível limpar o carrinho."),
        "error",
      );
    } finally {
      setClearing(false);
    }
  }

  async function handleCheckout() {
    if (mode !== "pickup" || busy || unavailable) return;

    try {
      setCheckoutLoading(true);
      const key =
        sessionStorage.getItem("checkout-attempt") || crypto.randomUUID();
      sessionStorage.setItem("checkout-attempt", key);
      const order = await checkout(
        key,
        total,
        items.map((item) => ({
          productId: item.product_id,
          quantity: item.quantity,
        })),
      );
      sessionStorage.removeItem("checkout-attempt");
      resetCart();

      showToast("Pedido criado com sucesso!", "success");
      navigate(`/payment/${order.orderId}`, { replace: true });
    } catch (error) {
      setUncertain(true);
      void loadCart();
      showToast(
        getApiErrorMessage(
          error,
          "Confira seus pedidos antes de tentar novamente.",
        ),
        "error",
      );
    } finally {
      setCheckoutLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="mx-auto max-w-6xl">
        <div className="page-heading surface-card sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="page-eyebrow">Compra</p>
            <h1 className="mt-2 text-4xl font-bold text-lunar-ink">
              Meu carrinho
            </h1>

            <p className="mt-2 text-[#6f6256]">
              Confira seus produtos antes de finalizar o pedido.
            </p>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={handleClearCart}
              disabled={busy}
              className="danger-button"
            >
              {clearing ? "Limpando..." : "Limpar carrinho"}
            </button>
          )}
        </div>

        {(editing || loading) && (
          <p role="status" className="text-[#6f6256]">
            Atualizando carrinho...
          </p>
        )}

        {uncertain && (
          <p role="alert">
            Não foi possível confirmar a finalização.{" "}
            <Link className="underline" to="/orders">
              Conferir meus pedidos
            </Link>
          </p>
        )}
        {!loading && failed && (
          <div role="alert">
            Não foi possível atualizar o carrinho.{" "}
            <button
              className="secondary-button"
              onClick={() => void loadCart()}
            >
              Tentar novamente
            </button>
          </div>
        )}
        {!loading && !failed && !uncertain && items.length === 0 && (
          <div className="surface-card rounded-lg p-8 text-center">
            <p className="text-[#6f6256]">Seu carrinho está vazio.</p>

            <Link to="/products" className="primary-button mt-5 inline-block">
              Ver produtos
            </Link>
          </div>
        )}

        {!loading && !failed && items.length > 0 && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-4">
              {items.map((item) => {
                const hasStockInfo = item.stock !== undefined;
                const reachedStockLimit =
                  hasStockInfo && item.quantity >= Number(item.stock);

                return (
                  <article
                    key={item.id}
                    className="product-card grid grid-cols-1 gap-4 p-4 sm:grid-cols-[8rem_minmax(0,1fr)]"
                  >
                    {item.image_url ? (
                      <img
                        src={getAssetUrl(item.image_url)}
                        alt={item.name}
                        className="h-32 w-full rounded-lg object-cover sm:w-32"
                      />
                    ) : (
                      <div className="flex h-32 w-full items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 sm:w-32">
                        Sem imagem
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <h2 className="text-lg font-semibold text-[#070914]">
                          {item.name}
                        </h2>

                        <p className="mt-1 text-sm text-[#6f6256]">
                          Preço unitário: {money(item.price)}
                        </p>

                        <p className="mt-1 text-sm text-[#6f6256]">
                          Subtotal: {money(item.subtotal)}
                        </p>

                        {hasStockInfo && (
                          <p className="mt-1 text-xs text-[#6f6256]">
                            Estoque disponível: {item.stock}
                          </p>
                        )}

                        {reachedStockLimit && (
                          <p className="mt-1 text-xs font-medium text-red-600">
                            Você atingiu o limite de estoque deste produto.
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center rounded border border-lunar-sand bg-lunar-light/70">
                          <button
                            type="button"
                            disabled={busy}
                            aria-label={`Diminuir quantidade de ${item.name}`}
                            onClick={() =>
                              handleDecrease(item.id, item.quantity)
                            }
                            className="px-4 py-2 text-[#070914]"
                          >
                            -
                          </button>

                          <span className="px-4 py-2 text-[#070914]">
                            {item.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              handleIncrease(item.id, item.quantity, item.stock)
                            }
                            disabled={busy || reachedStockLimit}
                            aria-label={`Aumentar quantidade de ${item.name}`}
                            className="px-4 py-2 text-[#070914] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemove(item.id)}
                          className="text-sm font-medium text-red-600 hover:text-red-700"
                        >
                          Remover
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <aside className="surface-card h-fit rounded-lg p-6">
              <h2 className="text-2xl font-bold text-lunar-ink">
                Resumo do pedido
              </h2>

              <div className="mt-5 space-y-3 border-b border-lunar-sand/70 pb-5">
                <div className="flex justify-between text-[#6f6256]">
                  <span>Produtos</span>
                  <span>{items.length}</span>
                </div>

                <div className="flex justify-between text-[#6f6256]">
                  <span>Itens totais</span>
                  <span>
                    {items.reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                </div>

                <div className="flex justify-between text-[#6f6256]">
                  <span>Total dos produtos</span>
                  <strong className="text-lunar-ink">{money(total)}</strong>
                </div>
              </div>

              {unavailable && (
                <p role="alert">
                  Confira as quantidades e o estoque dos produtos.
                </p>
              )}
              <fieldset className="mt-5 space-y-3" disabled={busy}>
                <legend className="font-bold">Como deseja receber?</legend>
                <label className="block">
                  <input
                    type="radio"
                    name="mode"
                    checked={mode === "pickup"}
                    onChange={() => setMode("pickup")}
                  />{" "}
                  Retirada na loja
                </label>
                <label className="block">
                  <input
                    type="radio"
                    name="mode"
                    checked={mode === "delivery"}
                    onChange={() => setMode("delivery")}
                  />{" "}
                  Entrega a combinar
                </label>
              </fieldset>
              {mode === "delivery" && !busy && (
                <div className="mt-4 space-y-3">
                  <p>
                    Consulte disponibilidade, frete e prazo antes de pagar. A
                    conversa não cria pedido nem reserva estoque.
                  </p>
                  <a
                    className="primary-button block text-center"
                    href={quote}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Combinar entrega pelo WhatsApp
                  </a>
                </div>
              )}
              {mode === "pickup" && (
                <>
                  <p className="mt-4 text-sm">
                    {pickupAddress}. {landmark}
                  </p>
                  <a
                    className="underline"
                    href={whatsapp(
                      "Olá! Quero confirmar o horário de retirada.",
                    )}
                  >
                    Confirmar horário com a loja
                  </a>
                  <button
                    type="button"
                    onClick={handleCheckout}
                    disabled={busy || unavailable}
                    className="primary-button mt-6 w-full"
                  >
                    {checkoutLoading ? "Finalizando..." : "Finalizar pedido"}
                  </button>
                </>
              )}

              <Link
                to="/products"
                className="mt-4 block text-center text-sm font-medium text-[#6f6256] hover:text-lunar-wine"
              >
                Continuar comprando
              </Link>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
