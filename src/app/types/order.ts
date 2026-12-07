import { ORDER_STATUSES, type OrderStatus } from '../../../db/db';

export type { OrderStatus };
export { ORDER_STATUSES };

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Нове',
  preparing: 'Готується',
  delivering: 'Доставляється',
  done: 'Виконано',
  cancelled: 'Скасовано',
};

export interface OrderPizza {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: number;
  sum: number;
  paymentMethod: string;
  status: OrderStatus;
  createdAt: string;
  pizzas: OrderPizza[];
}

export interface AdminOrder extends Order {
  customerName: string;
  customerPhone: string;
  userId: string | null;
}
