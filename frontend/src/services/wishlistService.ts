import { api } from "./api";

import type {
  WishlistExistsResponse,
  WishlistResponse,
} from "../types/wishlist";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export async function getWishlist(): Promise<WishlistResponse> {
  const response = await api.get<ApiResponse<WishlistResponse>>("/wishlist");

  return response.data.data;
}

export async function addToWishlist(productId: number): Promise<void> {
  await api.post("/wishlist", { productId });
}

export async function removeFromWishlist(productId: number): Promise<void> {
  await api.delete(`/wishlist/${productId}`);
}

export async function checkWishlistExists(
  productId: number
): Promise<boolean> {
  const response = await api.get<ApiResponse<WishlistExistsResponse>>(
    `/wishlist/${productId}/exists`
  );

  return response.data.data.exists;
}