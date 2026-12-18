import "../setup.js";
import { jest } from "@jest/globals";

import { PosService } from "../../services/posService.js";
import PosRepository from "../../repositories/posRepository.js";
import { StockMovementRepository } from "../../repositories/stockMovementRepository.js";
import { OrderStatus } from "../../enums/orderStatus.js";
import { NotFoundError, ValidationError } from "../../errors/customErrors.js";

describe("PosService", () => {
  const mockConnection = {
    beginTransaction: jest.fn(async () => undefined),
    commit: jest.fn(async () => undefined),
    rollback: jest.fn(async () => undefined),
    release: jest.fn(),
  } as any;

  let repository: jest.Mocked<PosRepository>;
  let stockMovementRepository: jest.Mocked<StockMovementRepository>;
  let service: PosService;

  beforeEach(() => {
    jest.clearAllMocks();

    repository = {
      getConnection: jest.fn(async () => mockConnection),
      getProductByIdForUpdate: jest.fn(),
      getOpenSessionByUser: jest.fn(async () => ({
        id: 7,
        opening_amount: 50,
        cash_sales_total: 0,
        card_sales_total: 0,
        pix_sales_total: 0,
        supply_total: 0,
        withdrawal_total: 0,
      })),
      getSessionById: jest.fn(),
      createCashSession: jest.fn(),
      closeCashSession: jest.fn(),
      getCashMovements: jest.fn(),
      createOrder: jest.fn(),
      createOrderItem: jest.fn(),
      decreaseStock: jest.fn(),
      increaseStock: jest.fn(),
      getSales: jest.fn(),
      getSaleById: jest.fn(),
      getSaleItems: jest.fn(),
      cancelSale: jest.fn(),
      getCashSessionUsage: jest.fn(),
      detachCancelledSalesFromCashSession: jest.fn(),
      deleteCashSession: jest.fn(),
    } as unknown as jest.Mocked<PosRepository>;

    stockMovementRepository = {
      getConnection: jest.fn(),
      create: jest.fn(async () => ({ affectedRows: 1 }) as any),
      findAll: jest.fn(),
    } as unknown as jest.Mocked<StockMovementRepository>;

    service = new PosService(repository, stockMovementRepository);
  });

  it("cria venda POS com baixa de estoque e commit transacional", async () => {
    repository.getProductByIdForUpdate.mockResolvedValue({
      id: 1,
      name: "Vela Aromática",
      physical_price: 12.5,
      stock: 5,
    } as any);
    repository.createOrder.mockResolvedValue({ insertId: 100 } as any);
    repository.createOrderItem.mockResolvedValue({ affectedRows: 1 } as any);
    repository.decreaseStock.mockResolvedValue({ affectedRows: 1 } as any);
    repository.getSaleById.mockResolvedValue({
      id: 100,
      user_id: 10,
      sold_by_user_id: 10,
      sold_by_user_name: "Caixa 1",
      total: 25,
      status: OrderStatus.PAID,
      source: "pos",
      payment_method: "cash",
      customer_name: null,
      customer_phone: null,
      paid_at: new Date(),
      cancelled_at: null,
      created_at: new Date(),
    } as any);
    repository.getSaleItems.mockResolvedValue([
      {
        id: 1,
        order_id: 100,
        product_id: 1,
        quantity: 2,
        price: 12.5,
        name: "Vela Aromática",
        image_url: null,
      } as any,
    ]);

    const result = await service.createSale(
      {
        paymentMethod: "cash",
        items: [{ productId: 1, quantity: 2 }],
      },
      10,
      "cashier"
    );

    expect(repository.getConnection).toHaveBeenCalledTimes(1);
    expect(repository.createOrder).toHaveBeenCalledWith(
      mockConnection,
      10,
      25,
      25,
      0,
      null,
      null,
      OrderStatus.PAID,
      "pos",
      "cash",
      10,
      7,
      null,
      null,
      expect.any(Date),
      25,
      0,
      25,
      0,
      0
    );
    expect(repository.createOrderItem).toHaveBeenCalledWith(
      mockConnection,
      100,
      1,
      2,
      12.5
    );
    expect(repository.decreaseStock).toHaveBeenCalledWith(mockConnection, 1, 2);
    expect(stockMovementRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 1,
        type: "sale_pos",
        quantityChange: -2,
        previousStock: 5,
        nextStock: 3,
        referenceId: 100,
      }),
      mockConnection
    );
    expect(mockConnection.commit).toHaveBeenCalledTimes(1);
    expect(mockConnection.rollback).not.toHaveBeenCalled();

    expect(result).toEqual(
      expect.objectContaining({
        orderId: 100,
        id: 100,
        total: 25,
        status: OrderStatus.PAID,
        payment_method: "cash",
        items: [
          expect.objectContaining({
            order_id: 100,
            product_id: 1,
            quantity: 2,
            price: 12.5,
            name: "Vela Aromática",
          }),
        ],
      })
    );
  });

  it("cria venda POS com pagamento dividido", async () => {
    repository.getProductByIdForUpdate.mockResolvedValue({
      id: 1,
      name: "Vela Aromática",
      physical_price: 30,
      stock: 5,
    } as any);
    repository.createOrder.mockResolvedValue({ insertId: 101 } as any);
    repository.createOrderItem.mockResolvedValue({ affectedRows: 1 } as any);
    repository.decreaseStock.mockResolvedValue({ affectedRows: 1 } as any);
    repository.getSaleById.mockResolvedValue({
      id: 101,
      total: 30,
      status: OrderStatus.PAID,
      payment_method: "mixed",
    } as any);
    repository.getSaleItems.mockResolvedValue([]);

    await service.createSale(
      {
        paymentMethod: "mixed",
        paymentBreakdown: {
          cash: 10,
          card: 12,
          pix: 8,
        },
        items: [{ productId: 1, quantity: 1 }],
      },
      10,
      "cashier"
    );

    expect(repository.createOrder).toHaveBeenCalledWith(
      mockConnection,
      10,
      30,
      30,
      0,
      null,
      null,
      OrderStatus.PAID,
      "pos",
      "mixed",
      10,
      7,
      null,
      null,
      expect.any(Date),
      null,
      null,
      10,
      12,
      8
    );
  });

  it("rejeita pagamento dividido com soma diferente do total", async () => {
    repository.getProductByIdForUpdate.mockResolvedValue({
      id: 1,
      name: "Vela Aromática",
      physical_price: 30,
      stock: 5,
    } as any);

    await expect(
      service.createSale(
        {
          paymentMethod: "mixed",
          paymentBreakdown: {
            cash: 10,
            card: 10,
          },
          items: [{ productId: 1, quantity: 1 }],
        },
        10,
        "cashier"
      )
    ).rejects.toBeInstanceOf(ValidationError);

    expect(repository.createOrder).not.toHaveBeenCalled();
  });

  it("faz rollback quando estoque é insuficiente", async () => {
    repository.getProductByIdForUpdate.mockResolvedValue({
      id: 1,
      name: "Vela Aromática",
      physical_price: 12.5,
      stock: 1,
    } as any);

    await expect(
      service.createSale(
        {
          paymentMethod: "cash",
          items: [{ productId: 1, quantity: 2 }],
        },
        10,
        "cashier"
      )
    ).rejects.toBeInstanceOf(ValidationError);

    expect(repository.createOrder).not.toHaveBeenCalled();
    expect(mockConnection.rollback).toHaveBeenCalledTimes(1);
    expect(mockConnection.release).toHaveBeenCalledTimes(1);
  });

  it("filtra vendas POS pelo caixa quando role cashier", async () => {
    repository.getSales.mockResolvedValue([{ id: 1 } as any]);

    const result = await service.getSales(5, "cashier", {
      paymentMethod: "card",
      status: "paid",
    });

    expect(repository.getSales).toHaveBeenCalledWith(5, "card", "paid", undefined);
    expect(result).toEqual([{ id: 1 }]);
  });

  it("não permite que cashier acesse venda de outro operador", async () => {
    repository.getSaleById.mockResolvedValue({
      id: 1,
      sold_by_user_id: 10,
      status: OrderStatus.PAID,
    } as any);

    await expect(service.getSaleById(1, 2, "cashier")).rejects.toBeInstanceOf(
      NotFoundError
    );
  });

  it("cancela venda POS e repõe o estoque", async () => {
    repository.getSaleById.mockResolvedValue({
      id: 1,
      status: OrderStatus.PAID,
      sold_by_user_id: 10,
    } as any);
    repository.getSaleItems.mockResolvedValue([
      { product_id: 1, quantity: 3 } as any,
    ]);
    repository.getProductByIdForUpdate.mockResolvedValue({
      id: 1,
      stock: 4,
    } as any);
    repository.cancelSale.mockResolvedValue({ affectedRows: 1 } as any);
    repository.increaseStock.mockResolvedValue({ affectedRows: 1 } as any);

    const result = await service.cancelSale(1);

    expect(repository.cancelSale).toHaveBeenCalledWith(mockConnection, 1);
    expect(repository.increaseStock).toHaveBeenCalledWith(mockConnection, 1, 3);
    expect(stockMovementRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 1,
        userId: 10,
        type: "sale_cancelled",
        quantityChange: 3,
        previousStock: 4,
        nextStock: 7,
        referenceId: 1,
      }),
      mockConnection
    );
    expect(mockConnection.commit).toHaveBeenCalledTimes(1);
    expect(result).toEqual(
      expect.objectContaining({
        orderId: 1,
        status: OrderStatus.CANCELLED,
        cancelled: true,
      })
    );
  });

  it("apaga caixa sem vendas ativas nem movimentações", async () => {
    repository.getSessionById.mockResolvedValue({ id: 7 } as any);
    repository.getCashSessionUsage.mockResolvedValue({
      sales_count: 0,
      movements_count: 0,
    } as any);
    repository.detachCancelledSalesFromCashSession.mockResolvedValue({
      affectedRows: 1,
    } as any);
    repository.deleteCashSession.mockResolvedValue({ affectedRows: 1 } as any);

    const result = await service.deleteCashSession(7);

    expect(repository.detachCancelledSalesFromCashSession).toHaveBeenCalledWith(
      mockConnection,
      7
    );
    expect(repository.deleteCashSession).toHaveBeenCalledWith(
      mockConnection,
      7
    );
    expect(mockConnection.commit).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ id: 7 });
  });

  it("não apaga caixa com venda ativa", async () => {
    repository.getSessionById.mockResolvedValue({ id: 7 } as any);
    repository.getCashSessionUsage.mockResolvedValue({
      sales_count: 1,
      movements_count: 0,
    } as any);

    await expect(service.deleteCashSession(7)).rejects.toBeInstanceOf(
      ValidationError
    );

    expect(repository.detachCancelledSalesFromCashSession).not.toHaveBeenCalled();
    expect(repository.deleteCashSession).not.toHaveBeenCalled();
  });

  it("não apaga caixa com movimentações", async () => {
    repository.getSessionById.mockResolvedValue({ id: 7 } as any);
    repository.getCashSessionUsage.mockResolvedValue({
      sales_count: 0,
      movements_count: 1,
    } as any);

    await expect(service.deleteCashSession(7)).rejects.toBeInstanceOf(
      ValidationError
    );

    expect(repository.detachCancelledSalesFromCashSession).not.toHaveBeenCalled();
    expect(repository.deleteCashSession).not.toHaveBeenCalled();
  });
});
