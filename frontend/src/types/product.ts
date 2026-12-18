// src/types/product.ts

export interface Product {
  id: number;
  name: string;
  sku?: string | null;
  barcode?: string | null;
  description: string;
  price: number;
  physical_price?: number;
  cost_price?: number;
  image_url: string;
  stock: number;
  min_stock?: number;
  category_id?: number | null;
  created_at?: string;
}
