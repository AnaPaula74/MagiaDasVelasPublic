export interface DashboardStats {
  totalProducts: number;
  totalUsers: number;
  totalOrders: number;
  totalSales: number;
  totalOnlineOrders: number;
  totalPosOrders: number;
  totalOnlineSales: number;
  totalPosSales: number;
  totalProfit: number;
  totalOnlineProfit: number;
  totalPosProfit: number;
  salesCash: number;
  salesCard: number;
  salesPix: number;
  salesMercadopago: number;
}

export interface TopProduct {
  id?: number;
  name: string;
  totalSold: number;
  revenue?: number;
  profit?: number;
  marginPercent?: number;
  lastSaleAt?: string | null;
}

export interface SalesReport {
  totalOrders: number;
  totalSales: number;
  totalProfit: number;
  averageTicket: number;
  totalProductsSold?: number;
}

export interface ExecutiveDashboard {
  today: SalesReport;
  month: SalesReport;
  previousMonth: SalesReport;
  comparison: {
    salesGrowthPercent: number;
  };
}

export interface StagnantProduct {
  id: number;
  name: string;
  stock: number;
  created_at: string;
  last_sale_at: string | null;
  days_without_sale: number;
}

export interface ProductPerformance {
  mostSold: TopProduct[];
  leastSold: TopProduct[];
  mostProfitable: TopProduct[];
  stagnant: {
    days30: StagnantProduct[];
    days60: StagnantProduct[];
    days90: StagnantProduct[];
  };
  averageDaysInStock: number;
}

export interface PricingSimulation {
  physicalPrice: number;
  onlinePrice: number;
  physicalProfit: number;
  onlineProfit: number;
  onlineFeeAmount: number;
}

export interface UserMetrics {
  totalUsers: number;
  newUsersLast30Days: number;
  usersWithOrders: number;
}
