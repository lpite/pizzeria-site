import { Generated } from 'kysely';

export const ORDER_STATUSES = [
  'new',
  'preparing',
  'delivering',
  'done',
  'cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_PAYMENT_STATUSES = ['unpaid', 'paid', 'failed'] as const;

export type OrderPaymentStatus = (typeof ORDER_PAYMENT_STATUSES)[number];

export interface OrderTable {
  id: Generated<number>;
  customer_name: string;
  customer_phonenumber: string;
  payment_method: string;
  sum: number;
  status: OrderStatus;
  payment_status?: OrderPaymentStatus;
  pizzeria_id: number | null;
  pizzeria_address: string | null;
  userId?: string | null;
  created_at?: Generated<Date>;
}

export interface OrderPizzaTable {
  id: Generated<number>;
  pizza_id: number;
  order_id: number;
  name: string;
  price: number;
  quantity: number;
}

export interface PizzaTable {
  id: Generated<number>;
  name: string;
  price: number;
  imageUrl: string;
  inFuture: boolean;
  categoryId: number;
}

export interface PromoCodeTable {
  id: Generated<number>;
  text: string;
  uses_left: number;
  discount_percent: number;
}

export interface FeedBackTable {
  id: Generated<number>;
  name: string;
  phoneNumber: string;
  text: string;
}

export interface CityTable {
  id: Generated<number>;
  name: string;
  hidden: boolean;
}

export interface PizzeriaTable {
  id: Generated<number>;
  city_id: number;
  address: string;
}

export interface Database {
  order: OrderTable;
  order_pizza: OrderPizzaTable;
  pizza: PizzaTable;
  promo_code: PromoCodeTable;
  city: CityTable;
  pizzeria: PizzeriaTable;
  feedback: FeedBackTable;
}
