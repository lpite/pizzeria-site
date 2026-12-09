import {
  ORDER_PAYMENT_STATUSES,
  ORDER_STATUSES,
  type OrderPaymentStatus,
  type OrderStatus,
} from '../../../db/db';

export type { OrderStatus, OrderPaymentStatus };
export { ORDER_STATUSES, ORDER_PAYMENT_STATUSES };

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Нове',
  preparing: 'Готується',
  delivering: 'Доставляється',
  done: 'Виконано',
  cancelled: 'Скасовано',
};

export const ORDER_PAYMENT_STATUS_LABELS: Record<OrderPaymentStatus, string> = {
  unpaid: 'Не сплачено',
  paid: 'Сплачено',
  failed: 'Оплата не вдалася',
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
  paymentStatus: OrderPaymentStatus;
  status: OrderStatus;
  pizzeriaId: number | null;
  pizzeriaAddress: string | null;
  cityName: string | null;
  createdAt: string;
  pizzas: OrderPizza[];
}

export interface AdminOrder extends Order {
  customerName: string;
  customerPhone: string;
  userId: string | null;
}

export interface LiqpayPayment {
  data: string;
  signature: string;
  checkoutUrl: string;
  orderId: number;
}

export interface CreateOrderResponse {
  success: boolean;
  payment?: LiqpayPayment;
  error?: string;
}
