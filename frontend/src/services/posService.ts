import { api } from "./api";
import type { AxiosError } from "axios";
import type { Product } from "../types/product";
import type {
  CreatePosSalePayload,
  PosCashSession,
  PosCustomOrder,
  PosSale,
} from "../types/pos";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

function isNotFound(error: unknown): error is AxiosError {
  return (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    (error as AxiosError).response?.status === 404
  );
}

export async function searchPosProducts(
  search = ""
): Promise<Product[]> {
  const trimmedSearch = search.trim();

  if (/^\d+$/.test(trimmedSearch)) {
    try {
      const response = await api.get<ApiResponse<Product>>(
        `/products/${trimmedSearch}`
      );

      return [response.data.data];
    } catch {
      return [];
    }
  }

  const query = new URLSearchParams({
    page: "1",
    limit: "100",
    search: trimmedSearch,
    order: "DESC",
  });

  const response = await api.get<ApiResponse<Product[]>>(
    `/products?${query.toString()}`
  );

  return response.data.data;
}

export async function createPosSale(
  payload: CreatePosSalePayload
): Promise<PosSale> {
  const response = await api.post<ApiResponse<PosSale>>(
    "/pos/sales",
    payload
  );

  return response.data.data;
}

export async function getPosSales(
  filters?: { paymentMethod?: string; status?: string }
): Promise<PosSale[]> {
  const query = new URLSearchParams();

  if (filters?.paymentMethod) {
    query.set("paymentMethod", filters.paymentMethod);
  }

  if (filters?.status) {
    query.set("status", filters.status);
  }

  const response = await api.get<ApiResponse<PosSale[]>>(
    `/pos/sales?${query.toString()}`
  );

  return response.data.data;
}

export async function getPosSaleById(id: number): Promise<PosSale> {
  const response = await api.get<ApiResponse<PosSale>>(
    `/pos/sales/${id}`
  );

  return response.data.data;
}

export async function cancelPosSale(id: number): Promise<void> {
  await api.patch(`/pos/sales/${id}/cancel`);
}

export async function getCurrentCashSession(): Promise<PosCashSession | null> {
  try {
    const response = await api.get<ApiResponse<PosCashSession | null>>(
      "/pos/caixa/atual"
    );

    return response.data.data;
  } catch (error) {
    if (!isNotFound(error)) {
      throw error;
    }

    const response = await api.get<ApiResponse<PosCashSession | null>>(
      "/pos/cash-session/current"
    );

    return response.data.data;
  }
}

export async function openCashSession(payload: {
  openingAmount: number;
  notes?: string;
}): Promise<PosCashSession> {
  try {
    const response = await api.post<ApiResponse<PosCashSession>>(
      "/pos/caixa/abrir",
      payload
    );

    return response.data.data;
  } catch (error) {
    if (!isNotFound(error)) {
      throw error;
    }

    const response = await api.post<ApiResponse<PosCashSession>>(
      "/pos/cash-session/open",
      payload
    );

    return response.data.data;
  }
}

export async function closeCashSession(payload: {
  closingAmount: number;
  notes?: string;
}): Promise<PosCashSession> {
  try {
    const response = await api.patch<ApiResponse<PosCashSession>>(
      "/pos/caixa/fechar",
      payload
    );

    return response.data.data;
  } catch (error) {
    if (!isNotFound(error)) {
      throw error;
    }

    const response = await api.patch<ApiResponse<PosCashSession>>(
      "/pos/cash-session/close",
      payload
    );

    return response.data.data;
  }
}

export async function getPosCustomOrders(): Promise<PosCustomOrder[]> {
  const response = await api.get<ApiResponse<PosCustomOrder[]>>(
    "/pos/custom-orders"
  );

  return response.data.data;
}

export async function createPosCustomOrder(data: {
  customerName: string;
  orderDate: string;
  expectedDeliveryDate: string;
  productType: string;
  depositAmount: number;
  productAmount: number;
}): Promise<void> {
  await api.post("/pos/custom-orders", data);
}
