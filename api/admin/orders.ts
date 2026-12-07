import type { VercelRequest, VercelResponse } from '@vercel/node';

import { db } from '../../lib/db.js';
import { isAdminRequest } from '../../lib/admin.js';

export default async function handler(
  request: VercelRequest,
  response: VercelResponse
): Promise<void> {
  if (request.method !== 'GET') {
    response.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (!isAdminRequest(request)) {
    response.status(403).json({ error: 'Forbidden' });
    return;
  }

  try {
    const orders = await db
      .selectFrom('order')
      .selectAll()
      .orderBy('id', 'desc')
      .execute();

    const result = await Promise.all(
      orders.map(async (order) => {
        const pizzas = await db
          .selectFrom('order_pizza')
          .selectAll()
          .where('order_id', '=', order.id)
          .execute();
        return {
          id: order.id,
          customerName: order.customer_name,
          customerPhone: order.customer_phonenumber,
          sum: Number(order.sum),
          paymentMethod: order.payment_method,
          status: order.status,
          userId: order.userId,
          createdAt: order.created_at,
          pizzas: pizzas.map((pizza) => ({
            ...pizza,
            price: Number(pizza.price),
          })),
        };
      })
    );

    response.status(200).json(result);
  } catch (error) {
    console.error(error);
    response.status(500).json({ error: 'Failed to load orders' });
  }
}
