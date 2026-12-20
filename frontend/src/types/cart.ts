export interface CartItem {
  id: number;
  product_id: number;
  name: string;
  price: number;
  image_url: string;
  quantity: number;
  subtotal: number;
  stock?: number;
}

export interface Cart {
  items: CartItem[];
  total: number;
}