import { api } from "./api";

import type { Order } from "../types/order";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface CheckoutResponse {
  orderId: number;
  total: number;
  status: string;
  items: unknown[];
}

export async function checkout(
  checkoutKey: string,
  expectedTotal: number,
  expectedItems: { productId: number; quantity: number }[],
): Promise<CheckoutResponse> {
  const response = await api.post<ApiResponse<CheckoutResponse>>(
    "/orders/checkout",
    { fulfillmentType: "pickup", checkoutKey, expectedTotal, expectedItems },
  );

  return response.data.data;
}

export async function getOrders(): Promise<Order[]> {
  const response = await api.get<ApiResponse<Order[]>>("/orders");

  return response.data.data;
}

export async function getOrderById(id: number): Promise<Order> {
  const response = await api.get<ApiResponse<Order>>(`/orders/${id}`);

  return response.data.data;
}

export async function getPublicOrder(token: string): Promise<Order> {
  const { data } = await api.get<
    ApiResponse<{ order: Order; paymentStatus: string }>
  >(`/public-orders/${encodeURIComponent(token)}`);
  return { ...data.data.order, paymentStatus: data.data.paymentStatus };
}
