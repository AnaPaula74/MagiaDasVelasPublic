import { api } from "./api";

import type {
  DashboardStats,
  ExecutiveDashboard,
  PricingSimulation,
  ProductPerformance,
  SalesReport,
  TopProduct,
  UserMetrics,
} from "../types/dashboard";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export async function getExecutiveDashboard(): Promise<ExecutiveDashboard> {
  const response = await api.get<ApiResponse<ExecutiveDashboard>>(
    "/dashboard/executive"
  );

  return response.data.data;
}

export async function getProductPerformance(limit = 10): Promise<ProductPerformance> {
  const response = await api.get<ApiResponse<ProductPerformance>>(
    `/dashboard/product-performance?limit=${limit}`
  );

  return response.data.data;
}

export async function simulatePricing(data: {
  cost: number;
  desiredMarginPercent: number;
  onlineFeePercent?: number;
  shippingCost?: number;
  operationalCost?: number;
}): Promise<PricingSimulation> {
  const response = await api.post<ApiResponse<PricingSimulation>>(
    "/dashboard/pricing-simulator",
    data
  );

  return response.data.data;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const response = await api.get<ApiResponse<DashboardStats>>(
    "/dashboard/stats"
  );

  return response.data.data;
}

export async function getTopProducts(limit = 10): Promise<TopProduct[]> {
  const response = await api.get<ApiResponse<TopProduct[]>>(
    `/dashboard/top-products?limit=${limit}`
  );

  return response.data.data;
}

export async function getSalesReport(filters?: {
  startDate?: string;
  endDate?: string;
}): Promise<SalesReport> {
  const query = new URLSearchParams();

  if (filters?.startDate) {
    query.set("startDate", filters.startDate);
  }

  if (filters?.endDate) {
    query.set("endDate", filters.endDate);
  }

  const suffix = query.toString() ? `?${query.toString()}` : "";

  const response = await api.get<ApiResponse<SalesReport>>(
    `/dashboard/sales-report${suffix}`
  );

  return response.data.data;
}

export async function getUserMetrics(): Promise<UserMetrics> {
  const response = await api.get<ApiResponse<UserMetrics>>(
    "/dashboard/user-metrics"
  );

  return response.data.data;
}
