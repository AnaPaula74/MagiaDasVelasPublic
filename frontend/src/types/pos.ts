export interface PosSaleItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  price: number;
  name: string;
  image_url: string | null;
}

export interface PosSale {
  id: number;
  orderId?: number;
  user_id: number;
  sold_by_user_id: number | null;
  sold_by_user_name: string | null;
  pos_cash_session_id: number | null;
  total: number;
  subtotal: number | null;
  discount_amount: number;
  discount_reason: string | null;
  discount_authorized_by_user_id: number | null;
  discount_authorized_by_user_name: string | null;
  status: string;
  source: string;
  payment_method: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  paid_at: string | null;
  cash_received: number | null;
  change_amount: number | null;
  cancelled_at: string | null;
  created_at: string;
  items?: PosSaleItem[];
}

export interface CreatePosSalePayload {
  customerName?: string;
  customerPhone?: string;
  paymentMethod: "cash" | "card" | "pix" | "mercadopago";
  discountAmount?: number;
  discountReason?: string;
  cashReceived?: number;
  items: Array<{
    productId: number;
    quantity: number;
  }>;
}

export interface PosCashMovement {
  id: number;
  session_id: number;
  user_id: number;
  user_name: string | null;
  type: "supply" | "withdrawal";
  amount: number;
  reason: string | null;
  created_at: string;
}

export interface PosCashSession {
  id: number;
  opened_by_user_id: number;
  opened_by_user_name: string | null;
  closed_by_user_id: number | null;
  closed_by_user_name: string | null;
  opening_amount: number;
  closing_amount: number | null;
  expected_amount: number | null;
  difference_amount: number | null;
  expectedAmount: number;
  notes: string | null;
  opened_at: string;
  closed_at: string | null;
  cash_sales_total: number;
  card_sales_total: number;
  pix_sales_total: number;
  supply_total: number;
  withdrawal_total: number;
  movements?: PosCashMovement[];
}

export interface PosCustomOrder {
  id: number;
  customer_name: string;
  order_date: string;
  expected_delivery_date: string;
  product_type: string;
  deposit_amount: number;
  product_amount: number;
  status: "pending" | "delivered" | "cancelled";
  created_by_user_name: string | null;
  created_at: string;
}
