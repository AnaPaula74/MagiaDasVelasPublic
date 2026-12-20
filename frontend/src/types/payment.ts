export interface PixPaymentData {
  qr_code?: string;
  qr_code_base64?: string;
  ticket_url?: string;
}

export interface PaymentResponse {
  orderId: number;
  paymentId: string | number;
  amount: number;
  status: string;
  pix?: PixPaymentData;
  init_point?: string;
  sandbox_init_point?: string;
}

export interface PaymentStatus {
  id: number;
  paymentId: string;
  orderId: number;
  method: string;
  amount: number;
  status: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}