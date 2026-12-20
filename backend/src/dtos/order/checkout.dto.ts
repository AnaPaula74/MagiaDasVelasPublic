export interface CheckoutDTO {
  userId: number;
  checkoutKey?: string;
  expectedTotal?: number;
  expectedItems?: { productId: number; quantity: number }[];
}
