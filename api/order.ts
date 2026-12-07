import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fromNodeHeaders } from 'better-auth/node';

import zod from 'zod';

import { db } from '../lib/db.js';
import { auth } from '../lib/auth.js';

const bodyValidator = zod.object({
  customer: zod.object({
    name: zod.string().nonempty(),
    phoneNumber: zod.string().regex(/\+380\d{3}\d{2}\d{2}\d{2}/gi),
  }),
  paymentMethod: zod.string(),
  pizzas: zod.array(
    zod.object({
      id: zod.number(),
      quantity: zod.number(),
    }),
  ),
  promocode: zod.string(),
});

export default async function handler(
  request: VercelRequest,
  response: VercelResponse,
): Promise<void> {
  if (request.method !== 'POST') {
    response.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const { customer, paymentMethod, pizzas, promocode } = bodyValidator.parse(
      request.body,
    );

    const session = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });

    const pizzaRows = await Promise.all(
      pizzas.map((orderPizza) =>
        db
          .selectFrom('pizza')
          .selectAll()
          .where('id', '=', orderPizza.id)
          .executeTakeFirstOrThrow(),
      ),
    );

    let orderSum = 0;
    const orderPizzas: {
      pizza: (typeof pizzaRows)[number];
      quantity: number;
    }[] = pizzas.map((orderPizza, index) => {
      const pizza = pizzaRows[index];
      orderSum += orderPizza.quantity * Number(pizza.price);
      return { pizza, quantity: orderPizza.quantity };
    });

    const promo = await db
      .selectFrom('promo_code')
      .selectAll()
      .where('text', '=', promocode)
      .where('uses_left', '>', 0)
      .executeTakeFirst();

    orderSum = orderSum - (orderSum * (promo?.discount_percent || 0)) / 100;

    const order = await db
      .insertInto('order')
      .returning('id')
      .values({
        customer_name: customer.name,
        customer_phonenumber: customer.phoneNumber,
        sum: orderSum,
        payment_method: paymentMethod,
        status: 'new',
        userId: session?.user?.id ?? null,
      })
      .executeTakeFirstOrThrow();

    await Promise.all(
      orderPizzas.map(({ pizza, quantity }) =>
        db
          .insertInto('order_pizza')
          .values({
            order_id: order.id,
            pizza_id: pizza.id,
            name: pizza.name,
            price: Number(pizza.price),
            quantity,
          })
          .executeTakeFirstOrThrow(),
      ),
    );

    if (promo?.id && (promo?.uses_left || 0) > 0) {
      await db
        .updateTable('promo_code')
        .where('id', '=', promo.id)
        .set({
          uses_left: (promo?.uses_left || 0) - 1,
        })
        .executeTakeFirstOrThrow();
    }

    response.status(200).json({ success: true });
  } catch (error) {
    console.error(error);
    response.status(500).json({ success: false });
  }
}
