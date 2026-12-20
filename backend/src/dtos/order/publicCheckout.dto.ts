import type { PaymentMethod } from "../../enums/paymentMethod.js";

export interface PublicCheckoutItemDTO {
  productId: number;
  quantity: number;
  notes?: string;
}

export interface PublicCheckoutAddressDTO {
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  reference?: string;
}

export interface PublicCheckoutDTO {
  idempotencyKey: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  fulfillmentType: "delivery" | "pickup";
  address?: PublicCheckoutAddressDTO;
  paymentMethod: PaymentMethod.CASH | PaymentMethod.CARD | PaymentMethod.PIX;
  cardType?: "credit" | "debit";
  cardInstallments?: number;
  cashChangeFor?: number;
  items: PublicCheckoutItemDTO[];
}
