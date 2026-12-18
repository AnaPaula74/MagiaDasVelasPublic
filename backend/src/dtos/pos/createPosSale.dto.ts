export interface CreatePosSaleDTO {
  customerName?: string | null;
  customerPhone?: string | null;
  saleType?: "sale" | "custom_order_deposit";
  customOrder?: {
    expectedDeliveryDate: Date;
    productType: string;
    depositAmount: number;
    productAmount: number;
  };
  paymentMethod: "cash" | "card" | "pix" | "mercadopago" | "mixed";
  paymentBreakdown?: {
    cash?: number;
    card?: number;
    pix?: number;
  };
  discountAmount?: number | undefined;
  discountReason?: string | null | undefined;
  cashReceived?: number | null | undefined;
  items: Array<{
    productId: number;
    quantity: number;
  }>;
}

export interface OpenCashSessionDTO {
  openingAmount: number;
  notes?: string | null;
}

export interface CloseCashSessionDTO {
  closingAmount: number;
  notes?: string | null;
}
