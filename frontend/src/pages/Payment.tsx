import { money, statusLabel } from "../utils/store";
import { getOrderById } from "../services/orderService";
import type { Order } from "../types/order";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { useToast } from "../hooks/useToast";

import {
  cancelPayment,
  createMercadoPagoPayment,
  createPixPayment,
  getPaymentStatus,
} from "../services/paymentService";

import type { PaymentResponse, PaymentStatus } from "../types/payment";

import { getApiErrorMessage } from "../utils/validation";

export function Payment() {
  const { orderId } = useParams();
  const { showToast } = useToast();

  const [payment, setPayment] = useState<PaymentResponse | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(
    null,
  );

  const [loadingPix, setLoadingPix] = useState(false);
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [canceling, setCanceling] = useState(false);

  const numericOrderId = Number(orderId);

  const paymentReference: string | number | null =
    paymentStatus?.paymentId ?? payment?.paymentId ?? paymentStatus?.id ?? null;

  const canCancel =
    paymentReference !== null &&
    paymentStatus?.status !== "cancelled" &&
    paymentStatus?.status !== "approved";

  const [order, setOrder] = useState<Order | null>(null);
  const [checking, setChecking] = useState(true);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    setPayment(null);
    setPaymentStatus(null);
    setOrder(null);
    setChecking(true);
    if (!Number.isSafeInteger(numericOrderId) || numericOrderId <= 0) {
      setChecking(false);
      return;
    }
    getOrderById(numericOrderId)
      .then((data) => {
        if (!current) return;
        setOrder(data);
        if (data.paymentId && data.paymentStatus === "pending")
          setPayment({
            orderId: data.id,
            paymentId: data.paymentId,
            status: data.paymentStatus,
            amount: data.total,
          });
      })
      .catch(() => {
        if (current) setOrder(null);
      })
      .finally(() => {
        if (current) setChecking(false);
      });
    return () => {
      current = false;
    };
  }, [numericOrderId, retry]);
  const busy = loadingCheckout || loadingPix || canceling || loadingStatus;
  const locked =
    busy ||
    checking ||
    order?.id !== numericOrderId ||
    order.status !== "pending" ||
    ["approved", "paid", "cancelled"].includes(
      paymentStatus?.status ?? payment?.status ?? order.paymentStatus ?? "",
    );
  const canDisplayInstructions =
    order?.status === "pending" &&
    !["approved", "paid", "cancelled", "rejected"].includes(
      paymentStatus?.status ?? payment?.status ?? "",
    );
  const existing =
    order?.paymentStatus === "pending" ? order.paymentMethod : null;
  const hasLink = Boolean(
    payment?.pix || payment?.init_point || payment?.sandbox_init_point,
  );

  async function handleCreatePix() {
    if (!numericOrderId) {
      showToast("Pedido inválido para pagamento.", "error");
      return;
    }

    try {
      setLoadingPix(true);
      setPaymentStatus(null);

      const data = await createPixPayment(numericOrderId);

      setPayment(data);
      showToast("Dados do Pix disponíveis.", "success");
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível criar o pagamento Pix."),
        "error",
      );
    } finally {
      setLoadingPix(false);
    }
  }

  async function handleCreateCheckout() {
    if (!numericOrderId) {
      showToast("Pedido inválido para pagamento.", "error");
      return;
    }

    try {
      setLoadingCheckout(true);
      setPaymentStatus(null);

      const data = await createMercadoPagoPayment(numericOrderId);

      setPayment(data);
      showToast("Checkout disponível no link abaixo.", "success");
    } catch (error) {
      showToast(
        getApiErrorMessage(
          error,
          "Não foi possível criar o checkout Mercado Pago.",
        ),
        "error",
      );
    } finally {
      setLoadingCheckout(false);
    }
  }

  async function handleCheckStatus() {
    const reference = payment?.paymentId ?? paymentStatus?.paymentId ?? null;

    if (reference === null) {
      showToast("Crie um pagamento antes de consultar o status.", "error");
      return;
    }

    try {
      setLoadingStatus(true);

      const data = await getPaymentStatus(reference);

      setPaymentStatus(data);
      showToast("Status consultado com sucesso.", "success");
    } catch (error) {
      showToast(
        getApiErrorMessage(
          error,
          "Não foi possível consultar o status do pagamento.",
        ),
        "error",
      );
    } finally {
      setLoadingStatus(false);
    }
  }

  async function handleCancelPayment() {
    if (paymentReference === null) {
      showToast("Nenhum pagamento selecionado para cancelar.", "error");
      return;
    }

    const confirmed = window.confirm(
      "Cancelar este pedido na loja? Se já pagou, fale com a equipe antes de continuar.",
    );

    if (!confirmed) return;

    try {
      setCanceling(true);

      await cancelPayment(paymentReference);

      setRetry((n) => n + 1);
      showToast("Pedido cancelado na loja.", "success");
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível cancelar o pagamento."),
        "error",
      );
    } finally {
      setCanceling(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="mx-auto max-w-4xl">
        <div className="page-heading surface-card">
          <p className="page-eyebrow">Compra</p>
          <h1 className="mt-2 text-4xl font-bold text-lunar-ink">
            Pagamento do pedido #{orderId}
          </h1>

          {order && (
            <p className="mt-2 text-[#6f6256]">
              Total do pedido · {money(order.total)}
            </p>
          )}
          <p className="mt-2 text-[#6f6256]">
            {checking
              ? "Consultando pedido…"
              : !order
                ? "Não foi possível consultar o pedido."
                : locked && !busy
                  ? "Este pedido não está disponível para pagamento."
                  : existing
                    ? "Retome a tentativa existente ou consulte o status."
                    : "Escolha Pix ou checkout Mercado Pago para finalizar sua compra."}
          </p>
        </div>

        {!order && !checking && (
          <button
            className="secondary-button"
            onClick={() => setRetry((n) => n + 1)}
          >
            Tentar novamente
          </button>
        )}
        <div className="surface-card rounded-lg p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={
                locked || hasLink || Boolean(existing && existing !== "pix")
              }
              onClick={handleCreatePix}
              className="primary-button"
            >
              {loadingPix
                ? "Consultando Pix..."
                : existing === "pix"
                  ? "Retomar Pix"
                  : "Gerar Pix"}
            </button>

            <button
              type="button"
              disabled={
                locked ||
                hasLink ||
                Boolean(existing && existing !== "mercadopago")
              }
              onClick={handleCreateCheckout}
              className="secondary-button"
            >
              {loadingCheckout
                ? "Criando checkout..."
                : existing === "mercadopago"
                  ? "Retomar checkout"
                  : "Checkout Mercado Pago"}
            </button>
          </div>

          <Link
            to="/orders"
            className="mt-5 block text-center text-sm font-medium text-[#6f6256] hover:text-lunar-wine"
          >
            Ver meus pedidos
          </Link>
        </div>

        {payment && (
          <div className="surface-card mt-6 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-lunar-ink">
              Pagamento criado
            </h2>

            <div className="mt-4 space-y-2 text-[#6f6256]">
              <p>Pedido: #{payment.orderId}</p>
              <p>Pagamento: {payment.paymentId}</p>
              <p>
                Status: {statusLabel(paymentStatus?.status ?? payment.status)}
              </p>
              <p>Total: {money(payment.amount)}</p>
            </div>

            {canDisplayInstructions && payment.pix?.qr_code_base64 && (
              <div className="mt-6">
                <img
                  src={`data:image/png;base64,${payment.pix.qr_code_base64}`}
                  alt="QR Code Pix"
                  className="h-64 w-64 rounded border border-lunar-sand bg-white object-contain"
                />
              </div>
            )}

            {canDisplayInstructions && payment.pix?.qr_code && (
              <div className="mt-6">
                <label
                  htmlFor="Payment-field-248"
                  className="text-sm font-medium text-lunar-ink"
                >
                  Pix Copia e Cola
                </label>

                <textarea
                  id="Payment-field-248"
                  readOnly
                  value={payment.pix.qr_code}
                  className="field-control h-32 text-sm"
                />
              </div>
            )}

            {canDisplayInstructions &&
              (payment.init_point || payment.sandbox_init_point) && (
                <a
                  href={payment.init_point || payment.sandbox_init_point}
                  target="_self"
                  rel="noreferrer"
                  className="primary-button mt-6 inline-block"
                >
                  Abrir checkout Mercado Pago
                </a>
              )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleCheckStatus}
                disabled={busy}
                className="secondary-button"
              >
                {loadingStatus ? "Consultando..." : "Consultar status"}
              </button>

              <button
                type="button"
                onClick={handleCancelPayment}
                disabled={locked || !canCancel}
                className="danger-button px-6 py-3"
              >
                {canceling ? "Cancelando..." : "Cancelar pedido"}
              </button>
            </div>
          </div>
        )}

        {paymentStatus && (
          <div className="surface-card mt-6 rounded-lg p-6">
            <h2 className="text-2xl font-bold text-lunar-ink">
              Status do pagamento
            </h2>

            <div className="mt-4 space-y-2 text-[#6f6256]">
              <p>Status: {statusLabel(paymentStatus.status)}</p>
              <p>Método: {paymentStatus.method}</p>
              <p>Total: {money(paymentStatus.amount)}</p>
              <p>Descrição: {paymentStatus.description}</p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
