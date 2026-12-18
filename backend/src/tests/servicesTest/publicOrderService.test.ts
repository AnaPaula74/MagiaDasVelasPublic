import "../setup.js";
import { jest } from "@jest/globals";

import { PublicOrderService } from "../../services/publicOrderService.js";
import OrderRepository from "../../repositories/orderRepository.js";
import PaymentRepository from "../../repositories/paymentRepository.js";
import { StockMovementRepository } from "../../repositories/stockMovementRepository.js";
import { PaymentService } from "../../services/paymentService.js";
import { PaymentMethod } from "../../enums/paymentMethod.js";
import { ValidationError } from "../../errors/customErrors.js";

describe("PublicOrderService", () => {
  const mockConnection = {
    beginTransaction: jest.fn(async () => undefined),
    commit: jest.fn(async () => undefined),
    rollback: jest.fn(async () => undefined),
    release: jest.fn(),
  };

  let orderRepository: jest.Mocked<OrderRepository>;
  let paymentRepository: jest.Mocked<PaymentRepository>;
  let stockMovementRepository: jest.Mocked<StockMovementRepository>;
  let paymentService: jest.Mocked<PaymentService>;
  let service: PublicOrderService;

  beforeEach(() => {
    jest.clearAllMocks();

    orderRepository = {
      getConnection: jest.fn(async () => mockConnection as any),
      findPublicOrderByIdempotencyKey: jest.fn(),
      findPublicOrderByToken: jest.fn(),
      getProductForPublicCheckout: jest.fn(),
      createPublicOrder: jest.fn(),
      createOrderItem: jest.fn(),
      decreaseStock: jest.fn(),
      getOrderItems: jest.fn(),
    } as unknown as jest.Mocked<OrderRepository>;

    paymentRepository = {
      findByOrderId: jest.fn(),
    } as unknown as jest.Mocked<PaymentRepository>;

    stockMovementRepository = {
      create: jest.fn(async () => ({ affectedRows: 1 }) as any),
    } as unknown as jest.Mocked<StockMovementRepository>;

    paymentService = {
      generateInfinitePayCheckout: jest.fn(async () => ({
        orderId: 77,
        paymentId: "public-77",
        amount: 52.19,
        status: "pending",
        provider: "infinitepay",
        checkoutUrl: "https://checkout.infinitepay.io/test",
      })),
    } as unknown as jest.Mocked<PaymentService>;

    service = new PublicOrderService(
      orderRepository,
      stockMovementRepository,
      paymentRepository,
      paymentService
    );
  });

  it("recalcula total e baixa estoque dentro da transação", async () => {
    orderRepository.findPublicOrderByIdempotencyKey.mockResolvedValue(null);
    orderRepository.getProductForPublicCheckout.mockResolvedValueOnce({
      id: 10,
      name: "Vela",
      price: 25,
      stock: 4,
    } as any);
    orderRepository.createPublicOrder.mockResolvedValue({ insertId: 77 } as any);
    orderRepository.createOrderItem.mockResolvedValue({ affectedRows: 1 } as any);
    orderRepository.decreaseStock.mockResolvedValue({ affectedRows: 1 } as any);
    orderRepository.findPublicOrderByToken.mockResolvedValue({
      id: 77,
      total: 52.19,
      subtotal: 50,
      delivery_fee: 0,
      payment_fee: 2.19,
      payment_method: "card",
      fulfillment_type: "pickup",
      status: "pending",
    } as any);
    orderRepository.getOrderItems.mockResolvedValue([
      { id: 1, quantity: 2, name: "Vela", price: 25 } as any,
    ]);

    const result = await service.checkout({
      idempotencyKey: "pedido-publico-123",
      customerName: "Ana",
      customerPhone: "11999999999",
      fulfillmentType: "pickup",
      paymentMethod: PaymentMethod.CARD,
      cardType: "credit",
      cardInstallments: 1,
      items: [{ productId: 10, quantity: 2 }],
    });

    expect(orderRepository.createPublicOrder).toHaveBeenCalledWith(
      mockConnection,
      expect.objectContaining({
        total: 52.19,
        subtotal: 50,
        paymentFee: 2.19,
        paymentMethod: "card",
      })
    );
    expect(orderRepository.decreaseStock).toHaveBeenCalledWith(
      mockConnection,
      10,
      2
    );
    expect(stockMovementRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 10,
        quantityChange: -2,
        previousStock: 4,
        nextStock: 2,
      }),
      mockConnection as any
    );
    expect(mockConnection.commit).toHaveBeenCalledTimes(1);
    expect(result.order.id).toBe(77);
  });

  it("rejeita pedido quando o estoque travado é insuficiente", async () => {
    orderRepository.findPublicOrderByIdempotencyKey.mockResolvedValue(null);
    orderRepository.getProductForPublicCheckout.mockResolvedValue({
      id: 10,
      name: "Vela",
      price: 25,
      stock: 1,
    } as any);

    await expect(
      service.checkout({
        idempotencyKey: "pedido-publico-456",
        customerName: "Ana",
        customerPhone: "11999999999",
        fulfillmentType: "pickup",
        paymentMethod: PaymentMethod.PIX,
        items: [{ productId: 10, quantity: 2 }],
      })
    ).rejects.toBeInstanceOf(ValidationError);

    expect(orderRepository.createPublicOrder).not.toHaveBeenCalled();
    expect(mockConnection.rollback).toHaveBeenCalledTimes(1);
  });
});
