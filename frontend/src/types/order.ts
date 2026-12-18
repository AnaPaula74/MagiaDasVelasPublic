export interface OrderItem {
  id: number;
  product_id: number;
  quantity: number;
  price: number;
  name: string;
  image_url: string;
}

export interface Order {
  id: number;
  user_id: number;
  total: number;
  status: string;
  created_at: string;
  items?: OrderItem[];
  fulfillment_type?: "pickup"|"delivery"|null;
  paymentId?:string|null;
  paymentMethod?:string|null;
  paymentStatus?:string|null;
}