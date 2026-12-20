import { api } from "./api";

import type {
  PaymentResponse,
  PaymentStatus,
} from "../types/payment";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export async function createPixPayment(
  orderId: number
): Promise<PaymentResponse> {
  const response = await api.post<ApiResponse<PaymentResponse>>(
    "/payments/pix",
    { orderId }
  );

  return response.data.data;
}

export async function createMercadoPagoPayment(
  orderId: number
): Promise<PaymentResponse> {
  const response = await api.post<ApiResponse<PaymentResponse>>(
    "/payments/checkout",
    { orderId }
  );

  return response.data.data;
}

export async function getPaymentStatus(
  paymentId: string | number
): Promise<PaymentStatus> {
  const response = await api.get<ApiResponse<PaymentStatus>>(
    `/payments/${paymentId}/status`
  );

  return response.data.data;
}

export async function cancelPayment(
  paymentId: string | number
): Promise<void> {
  await api.patch(`/payments/${paymentId}/cancel`);
}