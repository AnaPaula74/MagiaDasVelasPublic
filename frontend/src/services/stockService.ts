import { api } from "./api";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export type StockMovementType =
  | "entry"
  | "sale_online"
  | "sale_pos"
  | "sale_cancelled"
  | "adjustment"
  | "loss"
  | "inventory";

export interface StockMovement {
  id: number;
  product_id: number;
  product_name: string;
  user_id: number | null;
  user_name: string | null;
  type: StockMovementType;
  quantity_change: number;
  previous_stock: number;
  next_stock: number;
  reason: string | null;
  reference_type: string | null;
  reference_id: number | null;
  created_at: string;
}

export async function getStockMovements(params?: {
  productId?: number;
  type?: StockMovementType;
  limit?: number;
}): Promise<StockMovement[]> {
  const response = await api.get<ApiResponse<StockMovement[]>>(
    "/stock/movements",
    { params }
  );

  return response.data.data;
}

export async function adjustStock(data: {
  productId: number;
  nextStock: number;
  expectedStock?: number;
  reason: string;
  type?: StockMovementType;
}) {
  const response = await api.post<
    ApiResponse<{
      productId: number;
      previousStock: number;
      nextStock: number;
      quantityChange: number;
    }>
  >("/stock/adjustments", data);

  return response.data.data;
}
