import { api } from "./api";

import type { Cart } from "../types/cart";

interface CartResponse {
  success: boolean;
  message: string;
  data: Cart;
}

interface CartActionResponse {
  success: boolean;
  message: string;
  data: unknown;
}

export async function getCart(): Promise<Cart> {
  const response = await api.get<CartResponse>("/cart");

  return response.data.data;
}

export async function addToCart(productId: number, quantity = 1) {
  const response = await api.post<CartActionResponse>("/cart", {
    productId,
    quantity,
  });

  return response.data.data;
}

export async function updateCartItem(cartItemId: number, quantity: number) {
  const response = await api.put<CartActionResponse>(`/cart/${cartItemId}`, {
    quantity,
  });

  return response.data.data;
}

export async function removeCartItem(cartItemId: number) {
  const response = await api.delete<CartActionResponse>(`/cart/${cartItemId}`);

  return response.data.data;
}

export async function clearCart() {
  const response = await api.delete<CartActionResponse>("/cart/clear");

  return response.data.data;
}