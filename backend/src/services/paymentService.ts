import axios from "axios";
import { MercadoPagoConfig, Payment, Preference } from "mercadopago";
import { logger } from "../utils/logger.js";
import {
  ConfigError,
  InternalServerError,
  NotFoundError,
  ValidationError,
} from "../errors/customErrors.js";
import { env } from "../config/env.js";
import PaymentRepository from "../repositories/paymentRepository.js";
import OrderRepository from "../repositories/orderRepository.js";
import UserRepository from "../repositories/userRepository.js";
import { transitionOrder } from "./orderTransitions.js";

const DEFAULT_INFINITEPAY_HANDLE = "lojamagiadasvelasararuama";

function isLocalUrl(url: string) {
  return /localhost|127\.0\.0\.1|0\.0\.0\.0/.test(url);
}

interface CreatePaymentDTO {
  userId: number;
  orderId: number;
}

interface MercadoPagoWebhookPayload {
  type?: string;
  data?: {
    id?: string | number;
  };
}

interface InfinitePayCheckoutItem {
  quantity: number;
  price: number;
  description: string;
}

interface InfinitePayCheckoutDTO {
  orderId: number;
  amount: number;
  items: InfinitePayCheckoutItem[];
  onlineOrderToken?: string | null;
  customer?: {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
  };
  address?: {
    cep?: string;
    street?: string;
    neighborhood?: string;
    number?: string;
    complement?: string;
  } | null;
}

interface InfinitePayWebhookPayload {
  invoice_slug?: string;
  amount?: number;
  paid_amount?: number;
  installments?: number;
  capture_method?: string;
  transaction_nsu?: string;
  order_nsu?: string;
  receipt_url?: string;
  items?: unknown[];
}

export class PaymentService {
  private payment?: Payment;
  private preference?: Preference;

  constructor(
    private paymentRepository = new PaymentRepository(),
    private orderRepository = new OrderRepository(),
    private userRepository = new UserRepository(),
    private transition = transitionOrder,
  ) {}

  private getMercadoPagoPayment() {
    const accessToken = env.MERCADO_PAGO_ACCESS_TOKEN;

    if (!accessToken) {
      throw new ConfigError("MERCADO_PAGO_ACCESS_TOKEN não configurado");
    }

    const client = new MercadoPagoConfig({
      accessToken,
    });

    this.payment ??= new Payment(client);

    return this.payment;
  }

  private getMercadoPagoPreference() {
    const accessToken = env.MERCADO_PAGO_ACCESS_TOKEN;

    if (!accessToken) {
      throw new ConfigError("MERCADO_PAGO_ACCESS_TOKEN não configurado");
    }

    const client = new MercadoPagoConfig({
      accessToken,
    });

    this.preference ??= new Preference(client);

    return this.preference;
  }

  private getInfinitePayHandle() {
    const handle = env.INFINITEPAY_HANDLE?.trim() || DEFAULT_INFINITEPAY_HANDLE;

    if (!handle) {
      throw new ConfigError("INFINITEPAY_HANDLE não configurado");
    }

    return handle.replace(/^\$/, "").trim();
  }

  private getPublicFrontendUrl() {
    const candidates = [env.FRONTEND_URL, env.APP_URL];
    const frontendUrl = candidates.find((url) => url && !isLocalUrl(url));

    if (!frontendUrl) {
      throw new ConfigError(
        "FRONTEND_URL ou APP_URL público deve ser configurado para pagamentos"
      );
    }

    return frontendUrl.replace(/\/$/, "");
  }

  private getPublicApiUrl() {
    const apiUrl = env.API_PUBLIC_URL && !isLocalUrl(env.API_PUBLIC_URL)
      ? env.API_PUBLIC_URL
      : undefined;

    if (!apiUrl) {
      throw new ConfigError(
        "API_PUBLIC_URL público deve ser configurado para webhooks"
      );
    }

    return apiUrl.replace(/\/$/, "");
  }

  private buildInfinitePayOrderNsu(orderId: number) {
    return `public-${orderId}`;
  }

  private extractInfinitePayCheckoutUrl(data: unknown) {
    if (!data || typeof data !== "object") {
      return null;
    }

    const record = data as Record<string, unknown>;
    const candidates = [
      record.url,
      record.link,
      record.checkout_url,
      record.payment_url,
      record.checkoutUrl,
      record.paymentUrl,
    ];

    const nestedData = record.data;

    if (nestedData && typeof nestedData === "object") {
      const nested = nestedData as Record<string, unknown>;
      candidates.push(
        nested.url,
        nested.link,
        nested.checkout_url,
        nested.payment_url,
        nested.checkoutUrl,
        nested.paymentUrl,
      );
    }

    return (
      candidates.find(
        (candidate): candidate is string =>
          typeof candidate === "string" && candidate.startsWith("http"),
      ) ?? null
    );
  }

  private async getPayableOrder(userId: number, orderId: number) {
    const order = await this.orderRepository.findByIdForUser(orderId, userId);

    if (!order) {
      throw new NotFoundError("Pedido não encontrado");
    }

    if (order.status !== "pending") {
      throw new ValidationError(
        "Este pedido não está disponível para pagamento",
      );
    }

    return order;
  }

  // Serializa tentativas do mesmo pedido, inclusive entre processos.
  private async withPaymentLock<T>(
    data: CreatePaymentDTO,
    create: () => Promise<T>,
  ) {
    const conn = await this.orderRepository.getConnection();
    const lock = "magia:payment:" + data.orderId;
    let acquired = false;
    try {
      const [rows] = await conn.query("SELECT GET_LOCK(?,0) AS acquired", [
        lock,
      ]);
      acquired = (rows as { acquired: number }[])[0]?.acquired === 1;
      if (!acquired)
        throw new ValidationError(
          "Pagamento em andamento. Consulte seu pedido.",
        );
      return await create();
    } finally {
      try {
        if (acquired) await conn.query("SELECT RELEASE_LOCK(?)", [lock]);
        conn.release();
      } catch {
        conn.destroy();
      }
    }
  }

  async generatePixMercadoPago(data: CreatePaymentDTO) {
    return this.withPaymentLock(data, () => this.createPix(data));
  }

  private async createPix(data: CreatePaymentDTO) {
    try {
      const order = await this.getPayableOrder(data.userId, data.orderId);

      const existing = await this.paymentRepository.findByOrderId(order.id);
      if (existing && !["cancelled", "rejected"].includes(existing.status)) {
        if (existing.method !== "pix" || existing.status !== "pending")
          throw new ValidationError("Consulte o pagamento já iniciado.");
        const result = await this.getMercadoPagoPayment().get({
          id: existing.payment_id,
        });
        return {
          orderId: order.id,
          paymentId: existing.payment_id,
          amount: Number(existing.amount),
          status: result.status ?? existing.status,
          pix: result.point_of_interaction?.transaction_data,
        };
      }
      const user = await this.userRepository.getById(data.userId);

      if (!user) {
        throw new NotFoundError("Usuário não encontrado");
      }

      const amount = Number(order.total);
      const description = `Pedido #${order.id} - Magia das Velas`;

      const result = await this.getMercadoPagoPayment().create({
        requestOptions: {
          idempotencyKey: `magia-pix-${order.id}-${existing?.id ?? 0}`,
        },
        body: {
          transaction_amount: amount,
          external_reference: String(order.id),
          description,
          payment_method_id: "pix",
          payer: {
            email: user.email,
          },
        },
      });

      if (!result.id) {
        throw new InternalServerError(
          "Mercado Pago não retornou o ID do pagamento",
        );
      }

      await this.paymentRepository.create(
        order.id,
        result.id,
        "pix",
        amount,
        "pending",
        description,
      );

      logger.info("Pagamento Pix criado", {
        orderId: order.id,
        paymentId: result.id,
        amount,
      });

      return {
        orderId: order.id,
        paymentId: result.id,
        amount,
        status: "pending",
        pix: result.point_of_interaction?.transaction_data,
      };
    } catch (error: unknown) {
      logger.error("Erro ao gerar Pix Mercado Pago", {
        error,
      });

      if (
        error instanceof NotFoundError ||
        error instanceof ValidationError ||
        error instanceof ConfigError
      ) {
        throw error;
      }

      throw new InternalServerError("Falha ao criar pagamento Pix");
    }
  }

  async generateMercadoPago(data: CreatePaymentDTO) {
    return this.withPaymentLock(data, () => this.createCheckout(data));
  }

  private async createCheckout(data: CreatePaymentDTO) {
    try {
      const order = await this.getPayableOrder(data.userId, data.orderId);

      const amount = Number(order.total);
      const description = `Pedido #${order.id} - Magia das Velas`;

      const existing = await this.paymentRepository.findByOrderId(order.id);
      if (existing && !["cancelled", "rejected"].includes(existing.status)) {
        if (existing.method !== "mercadopago" || existing.status !== "pending")
          throw new ValidationError("Consulte o pagamento já iniciado.");
        const result = await this.getMercadoPagoPreference().get({
          preferenceId: existing.payment_id,
        });
        return {
          orderId: order.id,
          paymentId: existing.payment_id,
          amount: Number(existing.amount),
          status: existing.status,
          init_point: result.init_point,
          sandbox_init_point: result.sandbox_init_point,
        };
      }
      const result = await this.getMercadoPagoPreference().create({
        requestOptions: {
          idempotencyKey: `magia-checkout-${order.id}-${existing?.id ?? 0}`,
        },
        body: {
          external_reference: String(order.id),
          items: [
            {
              id: String(order.id),
              title: description,
              quantity: 1,
              currency_id: "BRL",
              unit_price: amount,
            },
          ],
          back_urls: {
            success: `${env.APP_URL}/orders/${order.id}`,
            failure: `${env.APP_URL}/orders/${order.id}`,
            pending: `${env.APP_URL}/orders/${order.id}`,
          },
          auto_return: "approved",
        },
      });

      if (!result.id) {
        throw new InternalServerError(
          "Mercado Pago não retornou o ID do checkout",
        );
      }

      await this.paymentRepository.create(
        order.id,
        result.id,
        "mercadopago",
        amount,
        "pending",
        description,
      );

      logger.info("Checkout Mercado Pago criado", {
        orderId: order.id,
        paymentId: result.id,
        amount,
      });

      return {
        orderId: order.id,
        paymentId: result.id,
        amount,
        status: "pending",
        init_point: result.init_point,
        sandbox_init_point: result.sandbox_init_point,
      };
    } catch (error: unknown) {
      logger.error("Erro ao criar checkout Mercado Pago", {
        error,
      });

      if (
        error instanceof NotFoundError ||
        error instanceof ValidationError ||
        error instanceof ConfigError
      ) {
        throw error;
      }

      throw new InternalServerError("Falha ao criar checkout Mercado Pago");
    }
  }

  async generateInfinitePayCheckout(data: InfinitePayCheckoutDTO) {
    try {
      const handle = this.getInfinitePayHandle();
      const orderNsu = this.buildInfinitePayOrderNsu(data.orderId);
      const frontendUrl = this.getPublicFrontendUrl();
      const redirectUrl = data.onlineOrderToken
        ? `${frontendUrl}/menu?pedido=${encodeURIComponent(data.onlineOrderToken)}`
        : `${frontendUrl}/menu`;
      const webhookUrl = `${this.getPublicApiUrl()}/api/v1/payments/infinitepay/webhook`;

      const payload: Record<string, unknown> = {
        handle,
        order_nsu: orderNsu,
        redirect_url: redirectUrl,
        webhook_url: webhookUrl,
        items: data.items.map((item) => ({
          quantity: item.quantity,
          price: item.price,
          description: item.description,
        })),
      };

      if (data.customer?.name || data.customer?.email || data.customer?.phone) {
        payload.customer = {
          name: data.customer.name ?? undefined,
          email: data.customer.email ?? undefined,
          phone_number: data.customer.phone ?? undefined,
        };
      }

      if (data.address) {
        payload.address = data.address;
      }

      const response = await axios.post(
        "https://api.checkout.infinitepay.io/links",
        payload,
        {
          timeout: 10000,
        },
      );

      const checkoutUrl = this.extractInfinitePayCheckoutUrl(response.data);

      if (!checkoutUrl) {
        throw new InternalServerError(
          "InfinitePay não retornou o link de checkout",
        );
      }

      try {
        await this.paymentRepository.createIfNotExists(
          data.orderId,
          orderNsu,
          "infinitepay",
          data.amount,
          "pending",
          checkoutUrl,
        );
      } catch (error) {
        logger.warn(
          "Checkout InfinitePay criado sem persistir pagamento local",
          {
            orderId: data.orderId,
            orderNsu,
            error,
          },
        );
      }

      logger.info("Checkout InfinitePay criado", {
        orderId: data.orderId,
        orderNsu,
      });

      return {
        orderId: data.orderId,
        paymentId: orderNsu,
        amount: data.amount,
        status: "pending",
        provider: "infinitepay",
        init_point: checkoutUrl,
        checkoutUrl,
        webhookUrl,
        raw: response.data,
      };
    } catch (error: unknown) {
      logger.error("Erro ao criar checkout InfinitePay", { error });

      if (
        error instanceof ConfigError ||
        error instanceof InternalServerError ||
        error instanceof ValidationError ||
        error instanceof NotFoundError
      ) {
        throw error;
      }

      throw new InternalServerError("Falha ao criar checkout InfinitePay");
    }
  }

  async processInfinitePayWebhook(payload: InfinitePayWebhookPayload) {
    const orderNsu = payload.order_nsu?.trim();

    if (!orderNsu) {
      throw new ValidationError(
        "order_nsu não informado no webhook InfinitePay",
      );
    }

    let payment = await this.paymentRepository.findByPaymentId(orderNsu);

    if (!payment && orderNsu.startsWith("public-")) {
      const orderId = Number(orderNsu.replace(/^public-/, ""));

      if (Number.isInteger(orderId) && orderId > 0) {
        try {
          await this.paymentRepository.createIfNotExists(
            orderId,
            orderNsu,
            "infinitepay",
            Number(payload.paid_amount ?? payload.amount ?? 0) / 100,
            "pending",
            payload.receipt_url ?? "",
          );
          payment = await this.paymentRepository.findByPaymentId(orderNsu);
        } catch (error) {
          logger.warn("Falha ao recriar pagamento InfinitePay via webhook", {
            orderNsu,
            orderId,
            error,
          });
        }
      }
    }

    if (!payment) {
      throw new NotFoundError("Pagamento InfinitePay não encontrado");
    }

    const cents = payload.amount ?? payload.paid_amount;
    if (
      payment.method !== "infinitepay" ||
      Number(cents) !== Math.round(Number(payment.amount) * 100)
    ) {
      throw new ValidationError("Cobrança InfinitePay divergente.");
    }
    await this.transition(payment.order_id, {
      id: payment.id,
      status: "approved",
    });

    logger.info("Pagamento InfinitePay aprovado via webhook", {
      orderNsu,
      transactionNsu: payload.transaction_nsu,
      invoiceSlug: payload.invoice_slug,
      captureMethod: payload.capture_method,
      installments: payload.installments,
    });
  }

  async checkInfinitePayPaymentStatus(reference: string) {
    const payment = await this.paymentRepository.findByPaymentId(reference);

    if (!payment) {
      throw new NotFoundError("Pagamento InfinitePay não encontrado");
    }

    const response = await axios.post(
      "https://api.checkout.infinitepay.io/payment_check",
      {
        handle: this.getInfinitePayHandle(),
        order_nsu: reference,
      },
      {
        timeout: 10000,
      },
    );

    const data = response.data as {
      paid?: boolean;
      capture_method?: string;
      installments?: number;
    };
    const nextStatus = data.paid ? "approved" : "pending";

    if (data.paid && payment.method === "infinitepay") {
      await this.transition(payment.order_id, {
        id: payment.id,
        status: nextStatus,
      });
    }

    return {
      ...data,
      status: nextStatus,
    };
  }

  async processWebhook(payload: MercadoPagoWebhookPayload) {
    try {
      logger.info("Webhook Mercado Pago recebido", {
        payload,
      });

      if (payload.type !== "payment") {
        return;
      }

      const paymentId = payload.data?.id;

      if (!paymentId) {
        throw new ValidationError("ID do pagamento não informado no webhook");
      }

      const payment = await this.getMercadoPagoPayment().get({
        id: paymentId,
      });

      if (!payment.status) {
        throw new InternalServerError(
          "Mercado Pago não retornou status do pagamento",
        );
      }

      const orderId = Number(payment.external_reference);
      const direct = await this.paymentRepository.findByPaymentId(
        String(paymentId),
      );
      const local =
        direct ??
        (Number.isSafeInteger(orderId) && orderId > 0
          ? await this.paymentRepository.findByOrderId(orderId)
          : null);
      if (
        !local ||
        (!direct && local.method !== "mercadopago") ||
        !["pix", "mercadopago"].includes(local.method) ||
        (payment.external_reference && local.order_id !== orderId) ||
        (payment.id != null && String(payment.id) !== String(paymentId)) ||
        payment.currency_id !== "BRL" ||
        Math.round(Number(payment.transaction_amount) * 100) !==
          Math.round(Number(local.amount) * 100)
      ) {
        throw new ValidationError(
          "Pagamento não conciliado com a tentativa local.",
        );
      }
      await this.transition(local.order_id, {
        id: local.id,
        status: payment.status,
        providerId: String(paymentId),
      });

      logger.info("Pagamento atualizado via webhook", {
        paymentId,
        status: payment.status,
      });
    } catch (error: unknown) {
      logger.error("Erro ao processar webhook", {
        error,
      });

      if (
        error instanceof ValidationError ||
        error instanceof NotFoundError ||
        error instanceof ConfigError
      ) {
        throw error;
      }

      throw new InternalServerError("Erro ao processar webhook");
    }
  }

  async getPaymentStatus(paymentId: number | string, userId: number) {
    const payment = await this.paymentRepository.findByIdForUser(
      paymentId,
      userId,
    );

    if (!payment) {
      throw new NotFoundError("Pagamento não encontrado");
    }

    return {
      id: payment.id,
      paymentId: payment.payment_id,
      orderId: payment.order_id,
      method: payment.method,
      amount: Number(payment.amount),
      status: payment.status,
      description: payment.description,
      createdAt: payment.created_at,
      updatedAt: payment.updated_at,
    };
  }

  async cancelPayment(paymentId: number | string, userId: number) {
    const payment = await this.paymentRepository.findByIdForUser(
      paymentId,
      userId,
    );

    if (!payment) {
      throw new NotFoundError("Pagamento não encontrado");
    }

    if (["approved", "paid", "cancelled"].includes(payment.status)) {
      throw new ValidationError("Este pagamento não pode ser cancelado");
    }

    await this.transition(payment.order_id, {
      id: payment.id,
      status: "cancelled",
      localCancel: true,
    });

    return {
      id: payment.id,
      status: "cancelled",
      cancelled: true,
    };
  }
}
