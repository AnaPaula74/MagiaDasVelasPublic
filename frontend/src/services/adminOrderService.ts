import { api } from "./api";

import type { Order } from "../types/order";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export type OrderStatus =
  | "pending"
  | "paid"
  | "cancelled"
  | "shipped"
  | "delivered";

export interface AdminOrder extends Order {
  user_name: string;
  user_email: string;
  source?: "online" | "pos";
  customer_name?: string | null;
  customer_phone?: string | null;
}

export async function getAdminOrders(): Promise<AdminOrder[]> {
  const response = await api.get<ApiResponse<AdminOrder[]>>(
    "/orders/admin/all"
  );

  return response.data.data;
}

export async function getAdminOrderById(
  orderId: number
): Promise<AdminOrder> {
  const response = await api.get<ApiResponse<AdminOrder>>(
    `/orders/admin/${orderId}`
  );

  return response.data.data;
}

export async function updateOrderStatus(
  orderId: number,
  status: OrderStatus
): Promise<void> {
  await api.patch(`/orders/${orderId}/status`, {
    status,
  });
}
