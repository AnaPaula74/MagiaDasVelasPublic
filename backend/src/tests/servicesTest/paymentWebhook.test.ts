import "../setup.js";
import { jest } from "@jest/globals";
import { PaymentService } from "../../services/paymentService.js";
import PaymentRepository, { type PaymentRow } from "../../repositories/paymentRepository.js";
import { nextPaymentStatus, transitionOrder } from "../../services/orderTransitions.js";

describe("PaymentService webhook", () => {
  function setup(amount = 25) {
    const repository = new PaymentRepository();
    const local = { id: 3, order_id: 77, method: "mercadopago", amount } as PaymentRow;
    const find = jest.spyOn(repository, "findByPaymentId").mockResolvedValue(local);
    jest.spyOn(repository, "findByOrderId").mockResolvedValue(local);
    const transition = jest.fn<typeof transitionOrder>().mockResolvedValue(undefined);
    const service = new PaymentService(repository, undefined, undefined, transition);
    const get = jest.fn(async () => ({
      status: "approved", currency_id: "BRL", transaction_amount: 25, external_reference: "77",
    }));
    jest.spyOn(service as any, "getMercadoPagoPayment").mockReturnValue({ get });
    return { service, transition, find, get };
  }

  const event = { type: "payment", data: { id: 123456 } };

  it("atualiza pagamento e pedido aprovado na mesma transação", async () => {
    const { service, transition, find } = setup();
    await service.processWebhook(event);
    expect(find).toHaveBeenCalledWith("123456");
    expect(transition).toHaveBeenCalledWith(77, { id: 3, status: "approved", providerId: "123456" });
  });

  it("concilia a preferência por referência externa", async () => {
    const { service, transition, find } = setup();
    find.mockResolvedValue(null);
    await service.processWebhook(event);
    expect(transition).toHaveBeenCalledWith(77, expect.objectContaining({ id: 3 }));
  });

  it("recusa valor divergente", async () => {
    const { service, transition } = setup(30);
    await expect(service.processWebhook(event)).rejects.toThrow("não conciliado");
    expect(transition).not.toHaveBeenCalled();
  });

  it("ignora webhook que não é de pagamento", async () => {
    const { service, transition, get } = setup();
    await service.processWebhook({ ...event, type: "merchant_order" });
    expect(get).not.toHaveBeenCalled();
    expect(transition).not.toHaveBeenCalled();
  });

  it.each(["pending", "rejected", "cancelled", "approved"])("não regride aprovação com %s", status => {
    expect(nextPaymentStatus("approved", status)).toBe("approved");
  });

  it("preserva estornos", () => {
    expect(nextPaymentStatus("approved", "refunded")).toBe("refunded");
    expect(nextPaymentStatus("refunded", "pending")).toBe("refunded");
  });
});
