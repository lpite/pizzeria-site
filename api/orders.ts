import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fromNodeHeaders } from 'better-auth/node';

import { db } from '../lib/db.js';
import { auth } from '../lib/auth.js';

export default async function handler(
  request: VercelRequest,
  response: VercelResponse
): Promise<void> {
  if (request.method !== 'GET') {
    response.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });

    if (!session?.user?.id) {
      response.status(401).json([]);
      return;
    }

    const orders = await db
      .selectFrom('order')
      .selectAll()
      .where('userId', '=', session.user.id)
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
          sum: Number(order.sum),
          paymentMethod: order.payment_method,
          status: order.status,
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
    response.status(500).json([]);
  }
}