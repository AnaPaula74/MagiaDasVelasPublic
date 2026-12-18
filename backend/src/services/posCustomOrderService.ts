import { ValidationError } from "../errors/customErrors.js";
import { PosCustomOrderRepository } from "../repositories/posCustomOrderRepository.js";

export class PosCustomOrderService {
  constructor(private repository = new PosCustomOrderRepository()) {}

  async list() {
    return this.repository.findAll();
  }

  async create(data: {
    customerName: string;
    orderDate: Date;
    expectedDeliveryDate: Date;
    productType: string;
    depositAmount: number;
    productAmount: number;
    createdByUserId: number;
  }) {
    if (!data.customerName.trim()) {
      throw new ValidationError("Nome do cliente é obrigatório");
    }

    if (!data.productType.trim()) {
      throw new ValidationError("Tipo de produto é obrigatório");
    }

    if (Number.isNaN(data.orderDate.getTime())) {
      throw new ValidationError("Data do pedido inválida");
    }

    if (Number.isNaN(data.expectedDeliveryDate.getTime())) {
      throw new ValidationError("Data prevista para entrega inválida");
    }

    if (data.depositAmount < 0 || data.productAmount < 0) {
      throw new ValidationError("Valores não podem ser negativos");
    }

    if (data.productAmount <= 0) {
      throw new ValidationError("Valor do produto deve ser maior que zero");
    }

    if (data.depositAmount > data.productAmount) {
      throw new ValidationError("Valor do sinal não pode ser maior que o valor do produto");
    }

    const result = await this.repository.create({
      customerName: data.customerName.trim(),
      orderDate: data.orderDate,
      expectedDeliveryDate: data.expectedDeliveryDate,
      productType: data.productType.trim(),
      depositAmount: data.depositAmount,
      productAmount: data.productAmount,
      createdByUserId: data.createdByUserId,
    });

    return { id: result.insertId };
  }
}
