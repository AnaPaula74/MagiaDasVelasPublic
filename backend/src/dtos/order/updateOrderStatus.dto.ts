
import type { OrderStatus } from "../../enums/orderStatus.js";

export interface UpdateOrderStatusDTO {
  orderId: number;
  status: OrderStatus;
}
