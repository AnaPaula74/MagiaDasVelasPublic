import { connection } from "../config/database.js";
import type { RowDataPacket } from "mysql2";

export interface StatsRow extends RowDataPacket {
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

export interface TopProductRow extends RowDataPacket {
  id?: number;
  name: string;
  totalSold: number;
  revenue?: number;
  profit?: number;
  marginPercent?: number;
  lastSaleAt?: Date | null;
}

export interface SalesReportRow extends RowDataPacket {
  totalOrders: number;
  totalSales: number;
  totalProfit: number;
  averageTicket: number;
  totalProductsSold?: number;
}

export interface StagnantProductRow extends RowDataPacket {
  id: number;
  name: string;
  stock: number;
  created_at: Date;
  last_sale_at: Date | null;
  days_without_sale: number;
}

export interface UserMetricsRow extends RowDataPacket {
  totalUsers: number;
  newUsersLast30Days: number;
  usersWithOrders: number;
}

// O desconto pertence ao pedido. Rateie pelo subtotal, sem incluir frete ou taxas.
const netUnit = `(order_items.price * (1 - COALESCE(
  orders.discount_amount / NULLIF(orders.subtotal, 0), 0)))`;
const revenue = `IF(orders.id IS NULL, 0, ${netUnit} * order_items.quantity)`;
const profit = `IF(orders.id IS NULL, 0,
  (${netUnit} - COALESCE(order_items.unit_cost, products.cost_price)) * order_items.quantity)`;

export default class DashboardRepository {
  async getStats(): Promise<StatsRow | null> {
    const [rows] = (await connection.query(
      `SELECT
        (SELECT COUNT(*) FROM products WHERE archived_at IS NULL) AS totalProducts,
        (SELECT COUNT(*) FROM users) AS totalUsers,
        (SELECT COUNT(*) FROM orders) AS totalOrders,
        (SELECT COALESCE(SUM(total), 0) FROM orders WHERE status NOT IN ('pending', 'cancelled')) AS totalSales,
        (SELECT COUNT(*) FROM orders WHERE source = 'online') AS totalOnlineOrders,
        (SELECT COUNT(*) FROM orders WHERE source = 'pos') AS totalPosOrders,
        (SELECT COALESCE(SUM(total), 0) FROM orders WHERE source = 'online' AND status NOT IN ('pending', 'cancelled')) AS totalOnlineSales,
        (SELECT COALESCE(SUM(total), 0) FROM orders WHERE source = 'pos' AND status NOT IN ('pending', 'cancelled')) AS totalPosSales,
        (SELECT COALESCE(SUM(${profit}), 0)
           FROM order_items
           JOIN orders ON orders.id = order_items.order_id
           JOIN products ON products.id = order_items.product_id
          WHERE orders.status NOT IN ('pending', 'cancelled')) AS totalProfit,
        (SELECT COALESCE(SUM(${profit}), 0)
           FROM order_items
           JOIN orders ON orders.id = order_items.order_id
           JOIN products ON products.id = order_items.product_id
          WHERE orders.source = 'online' AND orders.status NOT IN ('pending', 'cancelled')) AS totalOnlineProfit,
        (SELECT COALESCE(SUM(${profit}), 0)
           FROM order_items
           JOIN orders ON orders.id = order_items.order_id
           JOIN products ON products.id = order_items.product_id
          WHERE orders.source = 'pos' AND orders.status NOT IN ('pending', 'cancelled')) AS totalPosProfit,
        (SELECT COALESCE(SUM(total), 0) FROM orders WHERE payment_method = 'cash' AND status NOT IN ('pending', 'cancelled')) AS salesCash,
        (SELECT COALESCE(SUM(total), 0) FROM orders WHERE payment_method = 'card' AND status NOT IN ('pending', 'cancelled')) AS salesCard,
        (SELECT COALESCE(SUM(total), 0) FROM orders WHERE payment_method = 'pix' AND status NOT IN ('pending', 'cancelled')) AS salesPix,
        (SELECT COALESCE(SUM(total), 0) FROM orders WHERE payment_method = 'mercadopago' AND status NOT IN ('pending', 'cancelled')) AS salesMercadopago`
    )) as [StatsRow[], unknown];

    return rows[0] ?? null;
  }

  async topProducts(limit = 5): Promise<TopProductRow[]> {
    const [rows] = (await connection.query(
      `SELECT products.name, COALESCE(SUM(IF(orders.id IS NULL, 0, order_items.quantity)), 0) as totalSold
       FROM order_items
       JOIN orders ON orders.id = order_items.order_id
       JOIN products ON products.id = order_items.product_id
       WHERE orders.status NOT IN ('pending', 'cancelled')
       GROUP BY order_items.product_id, products.name
       ORDER BY totalSold DESC
       LIMIT ?`,
      [limit]
    )) as [TopProductRow[], unknown];

    return rows;
  }

  async topProfitableProducts(limit = 10): Promise<TopProductRow[]> {
    const [rows] = (await connection.query(
      `SELECT products.id,
              products.name,
              COALESCE(SUM(IF(orders.id IS NULL, 0, order_items.quantity)), 0) AS totalSold,
              COALESCE(SUM(${revenue}), 0) AS revenue,
              COALESCE(SUM(${profit}), 0) AS profit,
              CASE
                WHEN COALESCE(SUM(${revenue}), 0) = 0 THEN 0
                ELSE (
                  COALESCE(SUM(${profit}), 0) /
                  COALESCE(SUM(${revenue}), 0)
                ) * 100
              END AS marginPercent,
              MAX(orders.created_at) AS lastSaleAt
       FROM order_items
       JOIN orders ON orders.id = order_items.order_id
       JOIN products ON products.id = order_items.product_id
       WHERE orders.status NOT IN ('pending', 'cancelled')
       GROUP BY products.id, products.name
       ORDER BY profit DESC
       LIMIT ?`,
      [limit]
    )) as [TopProductRow[], unknown];

    return rows;
  }

  async leastSellingProducts(limit = 10): Promise<TopProductRow[]> {
    const [rows] = (await connection.query(
      `SELECT products.id,
              products.name,
              COALESCE(SUM(IF(orders.id IS NULL, 0, order_items.quantity)), 0) AS totalSold,
              COALESCE(SUM(${revenue}), 0) AS revenue,
              COALESCE(SUM(${profit}), 0) AS profit,
              MAX(orders.created_at) AS lastSaleAt
       FROM products
       LEFT JOIN order_items ON order_items.product_id = products.id
       LEFT JOIN orders ON orders.id = order_items.order_id AND orders.status NOT IN ('pending', 'cancelled')
       WHERE products.archived_at IS NULL
       GROUP BY products.id, products.name
       ORDER BY totalSold ASC, products.created_at ASC
       LIMIT ?`,
      [limit]
    )) as [TopProductRow[], unknown];

    return rows;
  }

  async stagnantProducts(days: number, limit = 100): Promise<StagnantProductRow[]> {
    const [rows] = (await connection.query(
      `SELECT products.id,
              products.name,
              products.stock,
              products.created_at,
              MAX(orders.created_at) AS last_sale_at,
              DATEDIFF(NOW(), COALESCE(MAX(orders.created_at), products.created_at)) AS days_without_sale
       FROM products
       LEFT JOIN order_items ON order_items.product_id = products.id
       LEFT JOIN orders ON orders.id = order_items.order_id AND orders.status NOT IN ('pending', 'cancelled')
       WHERE products.archived_at IS NULL
       GROUP BY products.id, products.name, products.stock, products.created_at
       HAVING last_sale_at IS NULL OR last_sale_at < DATE_SUB(NOW(), INTERVAL ? DAY)
       ORDER BY days_without_sale DESC
       LIMIT ?`,
      [days, limit]
    )) as [StagnantProductRow[], unknown];

    return rows;
  }

  async getSalesReport(
    startDate?: Date,
    endDate?: Date
  ): Promise<SalesReportRow | null> {
    const conditions: string[] = ["orders.status NOT IN ('pending', 'cancelled')"];
    const params: Date[] = [];

    if (startDate) {
      conditions.push("orders.created_at >= ?");
      params.push(startDate);
    }

    if (endDate) {
      conditions.push("orders.created_at <= ?");
      params.push(endDate);
    }

    const where = `WHERE ${conditions.join(" AND ")}`;
    const queryParams = [...params, ...params, ...params, ...params, ...params];

    const [rows] = (await connection.query(
      `SELECT
        (SELECT COUNT(*) FROM orders ${where}) AS totalOrders,
        (SELECT COALESCE(SUM(orders.total), 0) FROM orders ${where}) AS totalSales,
        (SELECT COALESCE(SUM(${profit}), 0)
          FROM orders
          JOIN order_items ON order_items.order_id = orders.id
          JOIN products ON products.id = order_items.product_id
          ${where}) AS totalProfit,
        (SELECT COALESCE(AVG(orders.total), 0) FROM orders ${where}) AS averageTicket,
        (SELECT COALESCE(SUM(IF(orders.id IS NULL, 0, order_items.quantity)), 0)
           FROM orders
           JOIN order_items ON order_items.order_id = orders.id
          ${where}) AS totalProductsSold`,
      queryParams
    )) as [SalesReportRow[], unknown];

    return rows[0] ?? null;
  }

  async getAverageStockAge(): Promise<{ averageDaysInStock: number }> {
    const [rows] = (await connection.query(
      `SELECT COALESCE(AVG(DATEDIFF(NOW(), created_at)), 0) AS averageDaysInStock
       FROM products
       WHERE stock > 0 AND archived_at IS NULL`
    )) as [Array<{ averageDaysInStock: number }>, unknown];

    return rows[0] ?? { averageDaysInStock: 0 };
  }

  async getUserMetrics(): Promise<UserMetricsRow | null> {
    const [rows] = (await connection.query(
      `SELECT
        (SELECT COUNT(*) FROM users) AS totalUsers,
        (SELECT COUNT(*) FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)) AS newUsersLast30Days,
        (SELECT COUNT(DISTINCT user_id) FROM orders) AS usersWithOrders`
    )) as [UserMetricsRow[], unknown];

    return rows[0] ?? null;
  }
}
