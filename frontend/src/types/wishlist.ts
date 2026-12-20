import type { Product } from "./product";

export interface WishlistItem extends Product {
  product_id?: number;
}

export interface WishlistResponse {
  items: WishlistItem[];
  total: number;
}

export interface WishlistExistsResponse {
  exists: boolean;
}