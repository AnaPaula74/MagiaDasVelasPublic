import { randomUUID } from "crypto";
import { logger } from "../utils/logger.js";
import { NotFoundError, ValidationError } from "../errors/customErrors.js";
import OrderRepository from "../repositories/orderRepository.js";
import PaymentRepository from "../repositories/paymentRepository.js";
import { StockMovementRepository } from "../repositories/stockMovementRepository.js";
import { PaymentService } from "./paymentService.js";
import { OrderStatus } from "../enums/orderStatus.js";
import { PaymentMethod } from "../enums/paymentMethod.js";
import { env } from "../config/env.js";
import type { PublicCheckoutDTO } from "../dtos/order/publicCheckout.dto.js";

const CARD_INSTALLMENT_FEES = [
  { installments: 1, feePercent: 4.2 },
  { installments: 2, feePercent: 6.09 },
  { installments: 3, feePercent: 7.01 },
  { installments: 4, feePercent: 7.91 },
  { installments: 5, feePercent: 8.8 },
  { installments: 6, feePercent: 9.67 },
  { installments: 7, feePercent: 12.59 },
  { installments: 8, feePercent: 13.42 },
  { installments: 9, feePercent: 14.25 },
  { installments: 10, feePercent: 15.06 },
] as const;

const DEFAULT_INFINITEPAY_HANDLE = "lojamagiadasvelasararuama";

type PublicPaymentInfo = Record<string, unknown>;

export class PublicOrderService {
  constructor(
    private orderRepository = new OrderRepository(),
    private stockMovementRepository = new StockMovementRepository(),
    private paymentRepository = new PaymentRepository(),
    private paymentService = new PaymentService()
  ) {}

  getSettings() {
    const infinitePayHandle =
      env.INFINITEPAY_HANDLE?.replace(/^\$/, "").trim() || DEFAULT_INFINITEPAY_HANDLE;

    return {
      publicMenuPath: "/menu",
      paymentProvider: "infinity_pay",
      infinitePayConfigured: Boolean(infinitePayHandle),
      infinitePayHandle,
      pixFeePercent: 0,
      cardInstallmentFees: CARD_INSTALLMENT_FEES,
    };
  }

  async checkout(dto: PublicCheckoutDTO) {
    const existing = await this.orderRepository.findPublicOrderByIdempotencyKey(
      dto.idempotencyKey
    );

    if (existing) {
      const items = await this.orderRepository.getOrderItems(existing.id);
      const payment = await this.paymentRepository.findByOrderId(existing.id);

      return this.formatResult(
        existing,
        items,
        payment?.status ?? "pending",
        payment
          ? this.formatPaymentInfo(payment)
          : this.buildInfinityPayPaymentInfo(existing, Number(existing.payment_fee ?? 0))
      );
    }

    const conn = await this.orderRepository.getConnection();

    let committed = false;

    try {
      await conn.beginTransaction();

      const itemsByProduct = new Map<number, { quantity: number; notes?: string }>();

      for (const item of dto.items) {
        const current = itemsByProduct.get(item.productId);
        const mergedItem: { quantity: number; notes?: string } = {
          quantity: (current?.quantity ?? 0) + item.quantity,
        };
        const notes = item.notes || current?.notes;

        if (notes) {
          mergedItem.notes = notes;
        }

        itemsByProduct.set(item.productId, mergedItem);
      }

      const orderItems = [];
      let subtotal = 0;

      for (const [productId, item] of itemsByProduct) {
        const product = await this.orderRepository.getProductForPublicCheckout(
          conn,
          productId
        );

        if (!product) {
          throw new NotFoundError(`Produto não encontrado: ${productId}`);
        }

        if (product.stock < item.quantity) {
          throw new ValidationError(
            `Estoque insuficiente para ${product.name}`
          );
        }

        const unitPrice = Number(product.price);
        subtotal += unitPrice * item.quantity;

        orderItems.push({
          productId,
          quantity: item.quantity,
          unitPrice,
          name: product.name,
          previousStock: Number(product.stock),
        });
      }

      const deliveryFee = 0;
      const discountAmount = 0;
      const payableBase = subtotal + deliveryFee - discountAmount;
      const paymentFee =
        dto.paymentMethod === PaymentMethod.CARD
          ? this.calculateCardPassThroughFee(payableBase, dto.cardInstallments ?? 1)
          : 0;
      const total = payableBase + paymentFee;

      if (
        dto.paymentMethod === PaymentMethod.CASH &&
        dto.cashChangeFor !== undefined &&
        dto.cashChangeFor < total
      ) {
        throw new ValidationError("Valor para troco deve ser maior ou igual ao total");
      }

      const publicToken = randomUUID();
      const addressText = this.buildAddressText(dto);
      const notes = this.buildOrderNotes(dto);

      const createdOrder = await this.orderRepository.createPublicOrder(conn, {
        total,
        subtotal,
        discountAmount,
        deliveryFee,
        paymentFee,
        status: OrderStatus.PENDING,
        paymentMethod: dto.paymentMethod,
        customerName: dto.customerName.trim(),
        customerPhone: dto.customerPhone.trim(),
        customerEmail: dto.customerEmail?.trim() || null,
        fulfillmentType: dto.fulfillmentType,
        addressText,
        notes,
        cashReceived: dto.paymentMethod === PaymentMethod.CASH ? dto.cashChangeFor ?? null : null,
        changeAmount:
          dto.paymentMethod === PaymentMethod.CASH && dto.cashChangeFor !== undefined
            ? dto.cashChangeFor - total
            : null,
        onlineOrderToken: publicToken,
        idempotencyKey: dto.idempotencyKey,
      });

      const orderId = createdOrder.insertId;

      for (const item of orderItems) {
        await this.orderRepository.createOrderItem(
          conn,
          orderId,
          item.productId,
          item.quantity,
          item.unitPrice
        );

        await this.orderRepository.decreaseStock(conn, item.productId, item.quantity);

        await this.stockMovementRepository.create(
          {
            productId: item.productId,
            userId: null,
            type: "sale_online",
            quantityChange: -item.quantity,
            previousStock: item.previousStock,
            nextStock: item.previousStock - item.quantity,
            reason: "Pedido público catálogo online",
            referenceType: "order",
            referenceId: orderId,
          },
          conn
        );
      }

      await conn.commit();
      committed = true;

      const order = await this.orderRepository.findPublicOrderByToken(publicToken);

      if (!order) {
        throw new NotFoundError("Pedido criado não encontrado");
      }

      const paymentStatus = "pending";
      let payment: PublicPaymentInfo = this.buildInfinityPayPaymentInfo(order, paymentFee);

      if (dto.paymentMethod === PaymentMethod.PIX || dto.paymentMethod === PaymentMethod.CARD) {
        try {
          const infinitePayItems = [
            ...orderItems.map((item) => ({
              quantity: item.quantity,
              price: Math.round(item.unitPrice * 100),
              description: item.name,
            })),
          ];

          if (paymentFee > 0) {
            infinitePayItems.push({
              quantity: 1,
              price: Math.round(paymentFee * 100),
              description: `Taxa do cartão ${dto.cardInstallments ?? 1}x`,
            });
          }

          payment = await this.paymentService.generateInfinitePayCheckout({
            orderId,
            amount: total,
            onlineOrderToken: String(order.online_order_token ?? publicToken),
            customer: {
              name: dto.customerName.trim(),
              email: dto.customerEmail?.trim() || null,
              phone: dto.customerPhone.trim(),
            },
            address:
              dto.fulfillmentType === "delivery"
                ? this.buildInfinitePayAddress(dto)
                : null,
            items: infinitePayItems,
          });
        } catch (error) {
          logger.warn("Pedido público criado sem link InfinitePay", {
            orderId,
            error,
          });
        }
      }

      const savedItems = await this.orderRepository.getOrderItems(orderId);

      logger.info(`Pedido público criado: ${orderId}`);

      return this.formatResult(order, savedItems, paymentStatus, payment);
    } catch (error) {
      if (!committed) {
        await conn.rollback();
      }
      logger.error("Erro ao criar pedido público", { error });
      throw error;
    } finally {
      conn.release();
    }
  }

  async getPublicOrder(token: string) {
    const order = await this.orderRepository.findPublicOrderByToken(token);

    if (!order) {
      throw new NotFoundError("Pedido não encontrado");
    }

    const items = await this.orderRepository.getOrderItems(order.id);
    const payment = await this.paymentRepository.findByOrderId(order.id);

    return this.formatResult(
      order,
      items,
      payment?.status ?? "pending",
      payment
        ? this.formatPaymentInfo(payment)
        : this.buildInfinityPayPaymentInfo(order, Number(order.payment_fee ?? 0))
    );
  }

  private buildAddressText(dto: PublicCheckoutDTO) {
    if (dto.fulfillmentType === "pickup") {
      return null;
    }

    const address = dto.address;

    if (!address) {
      return null;
    }

    return [
      address.street,
      address.number,
      address.complement,
      address.neighborhood,
      address.city,
      address.cep ? `CEP ${address.cep}` : null,
      address.reference ? `Ref.: ${address.reference}` : null,
    ]
      .filter(Boolean)
      .join(", ");
  }

  private buildInfinitePayAddress(dto: PublicCheckoutDTO) {
    const address = dto.address;

    if (!address) {
      return null;
    }

    const infinitePayAddress: {
      cep?: string;
      street?: string;
      neighborhood?: string;
      number?: string;
      complement?: string;
    } = {};

    const cep = address.cep?.replace(/\D/g, "");

    if (cep) infinitePayAddress.cep = cep;
    if (address.street) infinitePayAddress.street = address.street;
    if (address.neighborhood) infinitePayAddress.neighborhood = address.neighborhood;
    if (address.number) infinitePayAddress.number = address.number;
    if (address.complement) infinitePayAddress.complement = address.complement;

    return infinitePayAddress;
  }

  private buildOrderNotes(dto: PublicCheckoutDTO) {
    const notes = dto.items
      .filter((item) => item.notes?.trim())
      .map((item) => `Produto ${item.productId}: ${item.notes?.trim()}`);

    if (dto.paymentMethod === PaymentMethod.CARD && dto.cardType) {
      notes.push(
        `Cartão InfinitePay: ${dto.cardType === "credit" ? "crédito" : "débito"} em ${dto.cardInstallments ?? 1}x`
      );
    }

    if (dto.paymentMethod === PaymentMethod.CASH) {
      notes.push(
        dto.cashChangeFor !== undefined
          ? `Troco para R$ ${dto.cashChangeFor.toFixed(2)}`
          : "Não precisa de troco"
      );
    }

    return notes.length ? notes.join("\n") : null;
  }

  private calculateCardPassThroughFee(amount: number, installments: number) {
    const fee = CARD_INSTALLMENT_FEES.find(
      (option) => option.installments === installments
    );

    if (!fee) {
      throw new ValidationError("Parcelamento inválido");
    }

    const rate = fee.feePercent / 100;

    if (rate <= 0) {
      return 0;
    }

    if (rate >= 1) {
      throw new ValidationError("Taxa de cartão inválida");
    }

    return Number(((amount / (1 - rate)) - amount).toFixed(2));
  }

  private buildInfinityPayPaymentInfo(
    order: Record<string, unknown>,
    paymentFee: number
  ) {
    return {
      provider: "infinity_pay",
      mode: "manual_checkout_pending",
      paymentFee,
      message:
        order.fulfillment_type === "delivery"
          ? "Pagamento dos produtos pela InfinitePay. A loja cotará o valor da entrega por WhatsApp."
          : order.payment_method === PaymentMethod.PIX
          ? "PIX sem taxa. Gere/valide a cobrança pela InfinitePay antes de confirmar o pagamento."
          : order.payment_method === PaymentMethod.CARD
          ? "Cartão com taxa repassada ao cliente. Integração Infinity Pay deve confirmar por webhook."
          : "Pagamento na entrega.",
    };
  }

  private formatPaymentInfo(payment: unknown) {
    const rawPayment = payment as Record<string, unknown>;
    const description = String(rawPayment.description ?? "");

    if (rawPayment.method === "infinitepay" && description.startsWith("http")) {
      return {
        ...rawPayment,
        provider: "infinitepay",
        checkoutUrl: description,
        init_point: description,
      };
    }

    return payment;
  }

  private formatResult<T extends Record<string, unknown>>(order: T, items: unknown[], paymentStatus: string, payment: unknown) {
    return {
      order: {
        ...order,
        items,
      },
      paymentStatus,
      payment,
      whatsapp: {
        message: this.buildWhatsappMessage(order, items, paymentStatus),
      },
    };
  }

  private buildWhatsappMessage(order: Record<string, unknown>, items: unknown[], paymentStatus: string) {
    const lines = [
      "Olá! Acabei de realizar um pedido pelo site.",
      "",
      `Pedido #${order.id}`,
      "",
      ...items.map((rawItem) => {
        const item = rawItem as { quantity: number; name: string; price: number };
        return `${item.quantity}x ${item.name} - R$ ${(Number(item.price) * item.quantity).toFixed(2)}`;
      }),
      "",
      `Subtotal: R$ ${Number(order.subtotal ?? order.total).toFixed(2)}`,
      `Entrega: R$ ${Number(order.delivery_fee ?? 0).toFixed(2)}`,
      `Taxa de pagamento: R$ ${Number(order.payment_fee ?? 0).toFixed(2)}`,
      `TOTAL: R$ ${Number(order.total).toFixed(2)}`,
      "",
      `Pagamento: ${String(order.payment_method ?? "").toUpperCase()}`,
      `Status do pagamento: ${paymentStatus}`,
      `Recebimento: ${order.fulfillment_type === "delivery" ? "Entrega" : "Retirada"}`,
    ];

    if (order.delivery_address_text) {
      lines.push("", "Entrega:", String(order.delivery_address_text));
    }

    return lines.join("\n");
  }
}
