import { api } from "./api";

import type {
  CreateReviewRequest,
  Review,
  ReviewAverage,
  UpdateReviewRequest,
} from "../types/review";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface ProductReviewsResponse {
  reviews: Review[];
  average: ReviewAverage;
}

export async function getProductReviews(
  productId: number
): Promise<ProductReviewsResponse> {
  const response = await api.get<ApiResponse<ProductReviewsResponse>>(
    `/reviews/${productId}`
  );

  return response.data.data;
}

export async function createReview(data: CreateReviewRequest): Promise<void> {
  await api.post("/reviews", data);
}

export async function updateReview(
  reviewId: number,
  data: UpdateReviewRequest
): Promise<void> {
  await api.put(`/reviews/${reviewId}`, data);
}

export async function deleteReview(reviewId: number): Promise<void> {
  await api.delete(`/reviews/${reviewId}`);
}