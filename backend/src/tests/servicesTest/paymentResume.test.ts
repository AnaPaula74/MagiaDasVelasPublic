import "../setup.js";
import { jest } from "@jest/globals";
import { PaymentService } from "../../services/paymentService.js";
import PaymentRepository from "../../repositories/paymentRepository.js";
import OrderRepository from "../../repositories/orderRepository.js";

describe("Retomada de pagamento", () => {
  function setup(acquired = 1) {
    const payments = new PaymentRepository();
    const orders = new OrderRepository();
    const release = jest.fn();
    const query = jest.fn(async () => [[{ acquired }]]);
    jest
      .spyOn(orders, "getConnection")
      .mockResolvedValue({ query, release } as any);
    jest
      .spyOn(orders, "findByIdForUser")
      .mockResolvedValue({ id: 77, status: "pending", total: 25 } as any);
    jest.spyOn(payments, "findByOrderId").mockResolvedValue({
      payment_id: "123",
      method: "pix",
      amount: 25,
      status: "pending",
    } as any);
    const service = new PaymentService(payments, orders);
    const get = jest.fn(async () => ({ status: "pending" }));
    jest
      .spyOn(service as any, "getMercadoPagoPayment")
      .mockReturnValue({ get });
    return { service, get, query, release, payments };
  }
  const data = { userId: 1, orderId: 77 };
  it("consulta o Pix existente e libera a trava", async () => {
    const { service, get, query, release } = setup();
    const result = await service.generatePixMercadoPago(data);
    expect(result.paymentId).toBe("123");
    expect(get).toHaveBeenCalledWith({ id: "123" });
    expect(query).toHaveBeenCalledTimes(2);
    expect(release).toHaveBeenCalledTimes(1);
  });
  it("não cria checkout concorrente para Pix pendente", async () => {
    const { service, release } = setup();
    await expect(service.generateMercadoPago(data)).rejects.toThrow(
      "Consulte o pagamento",
    );
    expect(release).toHaveBeenCalledTimes(1);
  });
  it("recusa uma tentativa simultânea", async () => {
    const { service, get, release } = setup(0);
    await expect(service.generatePixMercadoPago(data)).rejects.toThrow(
      "em andamento",
    );
    expect(get).not.toHaveBeenCalled();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it("mantém a chave da tentativa em repetição após perda da resposta", async () => {
    const { service, payments } = setup();
    jest.spyOn(payments, "findByOrderId").mockResolvedValue(null);
    jest
      .spyOn(payments, "create")
      .mockResolvedValue({ affectedRows: 1 } as any);
    const create = jest.fn(async (_request: unknown) => ({
      id: "pref-teste",
      init_point: "https://example.invalid/",
    }));
    jest
      .spyOn(service as any, "getMercadoPagoPreference")
      .mockReturnValue({ create });
    await service.generateMercadoPago(data);
    await service.generateMercadoPago(data);
    expect(create.mock.calls[0][0]).toEqual(create.mock.calls[1][0]);
    expect(create.mock.calls[0][0]).toMatchObject({
      requestOptions: { idempotencyKey: "magia-checkout-77-0" },
    });
  });
});
