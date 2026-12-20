import { createContext } from "react";

import type { CartItem } from "../types/cart";

export interface CartContextData {
  items: CartItem[];
  total: number;
  itemsCount: number;
  loading: boolean;
  failed: boolean;
  resetCart: () => void;
  loadCart: () => Promise<void>;
  addProduct: (productId: number, quantity?: number) => Promise<void>;
  updateQuantity: (cartItemId: number, quantity: number) => Promise<void>;
  removeProduct: (cartItemId: number) => Promise<void>;
  clear: () => Promise<void>;
}

export const CartContext = createContext<CartContextData | null>(null);
