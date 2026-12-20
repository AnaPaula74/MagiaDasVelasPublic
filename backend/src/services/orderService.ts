import { transitionOrder } from "./orderTransitions.js";
import { logger } from "../utils/logger.js";

import { NotFoundError, ValidationError } from "../errors/customErrors.js";

import OrderRepository from "../repositories/orderRepository.js";
import { StockMovementRepository } from "../repositories/stockMovementRepository.js";

import type { CheckoutDTO } from "../dtos/order/checkout.dto.js";
import type { UpdateOrderStatusDTO } from "../dtos/order/updateOrderStatus.dto.js";

import { OrderStatus } from "../enums/orderStatus.js";

export class OrderService {
  constructor(
    private orderRepository = new OrderRepository(),
    private stockMovementRepository = new StockMovementRepository(),
  ) {}

  async checkout(dto: CheckoutDTO) {
    const conn = await this.orderRepository.getConnection();

    try {
      await conn.beginTransaction();

      const items = await this.orderRepository.getCartItemsForCheckout(
        conn,
        dto.userId,
      );

      if (dto.checkoutKey) {
        const previous = await this.orderRepository.findCheckout(
          conn,
          dto.userId,
          dto.checkoutKey,
        );
        if (previous) {
          await conn.commit();
          return {
            orderId: previous.id,
            total: Number(previous.total),
            status: previous.status,
            items: [],
          };
        }
      }
      if (items.length === 0) {
        throw new NotFoundError("Carrinho vazio");
      }

      const stockByProduct = new Map<number, number>();

      for (const item of items) {
        const product = await this.orderRepository.getProductStockForUpdate(
          conn,
          item.product_id,
        );

        if (!product || product.stock < item.quantity) {
          throw new ValidationError(
            `Estoque insuficiente para produto ID ${item.product_id}`,
          );
        }

        stockByProduct.set(item.product_id, Number(product.stock));
      }

      const total = items.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0,
      );

      const expected = dto.expectedItems;
      if (
        (dto.expectedTotal !== undefined &&
          Math.round(dto.expectedTotal * 100) !== Math.round(total * 100)) ||
        (expected &&
          (expected.length !== items.length ||
            items.some(
              (item) =>
                !expected.some(
                  (line) =>
                    line?.productId === item.product_id &&
                    line.quantity === item.quantity,
                ),
            )))
      ) {
        throw new ValidationError(
          "O carrinho mudou. Atualize e confira os itens e preços.",
        );
      }
      const orderResult = await this.orderRepository.createOrder(
        conn,
        dto.userId,
        total,
        OrderStatus.PENDING,
        dto.checkoutKey,
      );

      const orderId = orderResult.insertId;

      for (const item of items) {
        await this.orderRepository.createOrderItem(
          conn,
          orderId,
          item.product_id,
          item.quantity,
          Number(item.price),
        );

        await this.orderRepository.decreaseStock(
          conn,
          item.product_id,
          item.quantity,
        );

        const previousStock = stockByProduct.get(item.product_id) ?? 0;

        await this.stockMovementRepository.create(
          {
            productId: item.product_id,
            userId: dto.userId,
            type: "sale_online",
            quantityChange: -item.quantity,
            previousStock,
            nextStock: previousStock - item.quantity,
            reason: "Venda loja virtual",
            referenceType: "order",
            referenceId: orderId,
          },
          conn,
        );
      }

      await this.orderRepository.clearCart(conn, dto.userId);

      await conn.commit();

      logger.info(`Pedido criado: ${orderId}`);

      return {
        orderId,
        total,
        items,
        status: OrderStatus.PENDING,
      };
    } catch (error) {
      await conn.rollback();

      logger.error("Erro no checkout", { error });

      throw error;
    } finally {
      conn.release();
    }
  }

  async getOrders(userId: number) {
    return this.orderRepository.getOrdersByUser(userId);
  }

  async getAllOrders(source?: "online" | "pos") {
    return this.orderRepository.getAllOrders(source);
  }

  async getOrderById(orderId: number, userId: number) {
    const order = await this.orderRepository.getOrderByIdForUser(
      orderId,
      userId,
    );

    if (!order) {
      throw new NotFoundError("Pedido não encontrado");
    }

    const items = await this.orderRepository.getOrderItems(orderId);

    return {
      ...order,
      items,
    };
  }

  async getOrderByIdForAdmin(orderId: number) {
    const order = await this.orderRepository.getOrderByIdForAdmin(orderId);

    if (!order) {
      throw new NotFoundError("Pedido não encontrado");
    }

    const items = await this.orderRepository.getOrderItems(orderId);

    return {
      ...order,
      items,
    };
  }

  async updateStatus(dto: UpdateOrderStatusDTO) {
    await transitionOrder(dto.orderId, dto.status);

    return {
      orderId: dto.orderId,
      status: dto.status,
      updated: true,
    };
  }
}
