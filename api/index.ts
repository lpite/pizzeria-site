import { Hono } from 'hono';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import zod from 'zod';

import { db } from '../lib/db.js';
import { auth } from '../lib/auth.js';
import { isAdminEmail } from '../lib/admin.js';
import { handleFetch } from '../lib/hono-node.js';
import {
  buildLiqpayPayment,
  decodeLiqpayData,
  isLiqpaySuccessStatus,
  verifyLiqpayCallback,
} from '../lib/liqpay.js';
import { ORDER_STATUSES } from '../db/db.js';

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function appBaseUrl(c: { req: { header: (name: string) => string | undefined } }): string {
  return (
    c.req.header('origin') ??
    process.env['APP_URL'] ??
    'http://localhost:3000'
  );
}

interface LiqpayPayment {
  data: string;
  signature: string;
  checkoutUrl: string;
  orderId: number;
}

/** Builds a LiqPay checkout payload for an order, or null when keys are missing. */
function buildPaymentForOrder(
  c: { req: { header: (name: string) => string | undefined } },
  orderId: number,
  sum: number
): LiqpayPayment | null {
  const publicKey = process.env['LIQPAY_PUBLIC_KEY'];
  const privateKey = process.env['LIQPAY_PRIVATE_KEY'];
  if (!publicKey || !privateKey) {
    return null;
  }
  const baseUrl = appBaseUrl(c);
  const payment = buildLiqpayPayment({
    publicKey,
    privateKey,
    amount: Math.round(Number(sum) * 100) / 100,
    description: `Замовлення #${orderId} Like Pizza`,
    orderId: String(orderId),
    resultUrl: `${baseUrl}/api/payment/result?orderId=${orderId}`,
    serverUrl: `${baseUrl}/api/payment/callback`,
    sandbox: process.env['LIQPAY_SANDBOX'] === '1',
  });
  return { ...payment, orderId };
}

const ORDER_BY_COLUMNS = ['categoryId', 'price', 'name'] as const;

const app = new Hono({ strict: false });

app.get('/api/pizza', async (c) => {
  try {
    const categoryId = first(c.req.query('categoryId') as string | string[] | undefined);
    const sortById = first(c.req.query('sortById') as string | string[] | undefined);

    const sortIndex = parseInt(sortById ?? '0', 10);
    const orderColumn =
      ORDER_BY_COLUMNS[Number.isNaN(sortIndex) ? 0 : sortIndex] ??
      'categoryId';

    let query = db
      .selectFrom('pizza')
      .selectAll()
      .orderBy(orderColumn);

    if (categoryId && categoryId !== '0') {
      query = query.where('categoryId', '=', parseInt(categoryId, 10));
    }

    const pizzas = await query.execute();
    return c.json(
      pizzas.map((pizza) => ({ ...pizza, price: Number(pizza.price) }))
    );
  } catch (error) {
    console.error(error);
    return c.json([], 500);
  }
});

app.get('/api/city', async (c) => {
  try {
    const cities = await db
      .selectFrom('city')
      .leftJoin('pizzeria', 'pizzeria.city_id', 'city.id')
      .select(['city.name', 'city.id'])
      .select(({ fn }) =>
        fn.count<number>('pizzeria.id').as('pizzerias_quantity')
      )
      .where('hidden', '!=', true)
      .orderBy('pizzerias_quantity')
      .groupBy(['city.name', 'city.id'])
      .execute();

    const bigCities = await db
      .selectFrom('city')
      .leftJoin('pizzeria', 'pizzeria.city_id', 'city.id')
      .select(['city.name', 'city.id'])
      .select(({ fn }) => fn.count('pizzeria.city_id').as('pizzerias_quantity'))
      .where('hidden', '!=', true)
      .orderBy('pizzerias_quantity', 'desc')
      .groupBy(['city.name', 'city.id'])
      .limit(2)
      .execute();

    return c.json({ big_cities: bigCities, cities });
  } catch (error) {
    console.error(error);
    return c.json({ big_cities: [], cities: [] }, 500);
  }
});

app.get('/api/pizzerias-number', async (c) => {
  try {
    const { pizzeriasNumber } = await db
      .selectFrom('pizzeria')
      .select(({ fn }) => fn.count('id').as('pizzeriasNumber'))
      .executeTakeFirstOrThrow();

    return c.json({ pizzeriasNumber: parseInt(pizzeriasNumber.toString(), 10) });
  } catch (error) {
    console.error(error);
    return c.json({ pizzeriasNumber: 0 });
  }
});

const pizzeriaQueryValidator = zod.object({
  cityId: zod
    .string()
    .nonempty()
    .transform((value) => parseInt(value, 10)),
});

app.get('/api/pizzeria', async (c) => {
  try {
    const { cityId } = pizzeriaQueryValidator.parse({
      cityId: first(c.req.query('cityId') as string | string[] | undefined),
    });

    const pizzerias = await db
      .selectFrom('pizzeria')
      .selectAll()
      .where('city_id', '=', cityId)
      .execute();

    return c.json(pizzerias);
  } catch (error) {
    console.error(error);
    return c.json([]);
  }
});

const promocodeQueryValidator = zod.object({
  promocode: zod.string().nonempty(),
});

app.get('/api/promocode', async (c) => {
  try {
    const { promocode } = promocodeQueryValidator.parse({
      promocode: first(c.req.query('promocode') as string | string[] | undefined),
    });

    const obj = await db
      .selectFrom('promo_code')
      .selectAll()
      .where('promo_code.text', '=', promocode)
      .executeTakeFirst();

    if (obj?.uses_left) {
      return c.json({ valid: true, percentage: obj.discount_percent });
    }
    return c.json({ valid: false, percentage: 0 });
  } catch (error) {
    console.error(error);
    return c.json({ valid: false, percentage: 0 }, 500);
  }
});

const subscribeBodyValidator = zod.object({
  name: zod.string().regex(/[А-Яа-яЇїЄє ]/g),
  phoneNumber: zod.string().regex(/\+380\d{3}\d{2}\d{2}\d{2}/gi),
  text: zod.string().min(1),
});

app.post('/api/subscribe', async (c) => {
  try {
    const body = subscribeBodyValidator.parse(await c.req.json());

    await db
      .insertInto('feedback')
      .values({
        name: body.name,
        phoneNumber: body.phoneNumber,
        text: body.text,
      })
      .executeTakeFirstOrThrow();

    return c.json({ success: true });
  } catch (error) {
    console.error(error);
    return c.json({ success: false }, 500);
  }
});

const orderBodyValidator = zod.object({
  customer: zod.object({
    name: zod.string().nonempty(),
    phoneNumber: zod.string().regex(/\+380\d{3}\d{2}\d{2}\d{2}/gi),
  }),
  paymentMethod: zod.string(),
  pizzas: zod.array(
    zod.object({
      id: zod.number(),
      quantity: zod.number(),
    })
  ),
  promocode: zod.string(),
  pizzeriaId: zod.number().int().positive().nullish(),
});

app.post('/api/order', async (c) => {
  try {
    const { customer, paymentMethod, pizzas, promocode, pizzeriaId } =
      orderBodyValidator.parse(await c.req.json());

    const session = await auth.api.getSession({
      headers: c.req.raw.headers,
    });

    const pizzaRows = await Promise.all(
      pizzas.map((orderPizza) =>
        db
          .selectFrom('pizza')
          .selectAll()
          .where('id', '=', orderPizza.id)
          .executeTakeFirstOrThrow()
      )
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

    let pizzeriaIdResolved: number | null = null;
    let pizzeriaAddress: string | null = null;
    if (pizzeriaId != null) {
      const pizzeria = await db
        .selectFrom('pizzeria')
        .select(['id', 'address'])
        .where('id', '=', pizzeriaId)
        .executeTakeFirst();
      if (!pizzeria) {
        return c.json({ success: false, error: 'Unknown pizzeria' }, 400);
      }
      pizzeriaIdResolved = pizzeria.id;
      pizzeriaAddress = pizzeria.address;
    }

    const order = await db
      .insertInto('order')
      .returning('id')
      .values({
        customer_name: customer.name,
        customer_phonenumber: customer.phoneNumber,
        sum: orderSum,
        payment_method: paymentMethod,
        status: 'new',
        pizzeria_id: pizzeriaIdResolved,
        pizzeria_address: pizzeriaAddress,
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
          .executeTakeFirstOrThrow()
      )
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

    if (paymentMethod === 'credit') {
      const payment = buildPaymentForOrder(c, order.id, orderSum);
      if (!payment) {
        return c.json(
          { success: false, error: 'Online payment is not configured' },
          500
        );
      }
      return c.json({ success: true, payment });
    }

    return c.json({ success: true });
  } catch (error) {
    console.error(error);
    return c.json({ success: false }, 500);
  }
});

app.get('/api/orders', async (c) => {
  try {
    const session = await auth.api.getSession({
      headers: c.req.raw.headers,
    });

    if (!session?.user?.id) {
      return c.json([], 401);
    }

    const orders = await db
      .selectFrom('order')
      .selectAll()
      .where('userId', '=', session.user.id)
      .orderBy('id', 'desc')
      .execute();

    const result = await Promise.all(
      orders.map(async (order) => {
        const [pizzas, pizzeria] = await Promise.all([
          db
            .selectFrom('order_pizza')
            .selectAll()
            .where('order_id', '=', order.id)
            .execute(),
          order.pizzeria_id
            ? db
                .selectFrom('pizzeria')
                .leftJoin('city', 'city.id', 'pizzeria.city_id')
                .select([
                  'pizzeria.address as pizzeriaAddress',
                  'city.name as cityName',
                ])
                .where('pizzeria.id', '=', order.pizzeria_id as number)
                .executeTakeFirst()
            : Promise.resolve(undefined),
        ]);
        return {
          id: order.id,
          sum: Number(order.sum),
          paymentMethod: order.payment_method,
          paymentStatus: order.payment_status,
          status: order.status,
          pizzeriaId: order.pizzeria_id,
          pizzeriaAddress: order.pizzeria_address,
          cityName: pizzeria?.cityName ?? null,
          createdAt: order.created_at,
          pizzas: pizzas.map((pizza) => ({
            ...pizza,
            price: Number(pizza.price),
          })),
        };
      })
    );

    return c.json(result);
  } catch (error) {
    console.error(error);
    return c.json([], 500);
  }
});

const orderIdQueryValidator = zod.object({
  orderId: zod.coerce.number().int().positive(),
});

app.get('/api/order-status', async (c) => {
  try {
    const session = await auth.api.getSession({
      headers: c.req.raw.headers,
    });
    if (!session?.user?.id) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { orderId } = orderIdQueryValidator.parse({
      orderId: first(c.req.query('orderId') as string | string[] | undefined),
    });

    const order = await db
      .selectFrom('order')
      .selectAll()
      .where('id', '=', orderId)
      .where('userId', '=', session.user.id)
      .executeTakeFirst();

    if (!order) {
      return c.json({ error: 'Order not found' }, 404);
    }

    return c.json({
      id: order.id,
      status: order.status,
      paymentStatus: order.payment_status,
      sum: Number(order.sum),
    });
  } catch (error) {
    console.error(error);
    return c.json({ error: 'Invalid request' }, 400);
  }
});

const repayBodyValidator = zod.object({
  orderId: zod.coerce.number().int().positive(),
});

app.post('/api/order/pay', async (c) => {
  try {
    const session = await auth.api.getSession({
      headers: c.req.raw.headers,
    });
    if (!session?.user?.id) {
      return c.json({ success: false, error: 'Unauthorized' }, 401);
    }

    const { orderId } = repayBodyValidator.parse(await c.req.json());

    const order = await db
      .selectFrom('order')
      .selectAll()
      .where('id', '=', orderId)
      .where('userId', '=', session.user.id)
      .executeTakeFirst();

    if (!order) {
      return c.json({ success: false, error: 'Order not found' }, 404);
    }
    if (order.payment_method !== 'credit') {
      return c.json({ success: false, error: 'Order is not payable online' }, 400);
    }
    if (order.payment_status === 'paid') {
      return c.json({ success: false, error: 'Order is already paid' }, 400);
    }

    const payment = buildPaymentForOrder(c, order.id, Number(order.sum));
    if (!payment) {
      return c.json({ success: false, error: 'Online payment is not configured' }, 500);
    }
    return c.json({ success: true, payment });
  } catch (error) {
    console.error(error);
    return c.json({ success: false, error: 'Invalid request' }, 400);
  }
});

type LiqpayCallbackPayload = {
  order_id?: string | number;
  status?: string;
  amount?: number;
};

/** Applies a verified LiqPay result to the order. Returns the order id, or null. */
async function applyLiqpayResult(
  payload: LiqpayCallbackPayload
): Promise<number | null> {
  const orderId = parseInt(String(payload.order_id ?? ''), 10);
  if (!Number.isInteger(orderId)) {
    return null;
  }

  const order = await db
    .selectFrom('order')
    .selectAll()
    .where('id', '=', orderId)
    .executeTakeFirst();
  if (!order) {
    return null;
  }

  const expectedSum = Math.round(Number(order.sum) * 100) / 100;
  const paidSum = Number(payload.amount ?? NaN);
  const success =
    isLiqpaySuccessStatus(payload.status) &&
    (Number.isNaN(paidSum) || Math.abs(paidSum - expectedSum) < 0.01);

  await db
    .updateTable('order')
    .set({ payment_status: success ? 'paid' : 'failed' })
    .where('id', '=', orderId)
    .execute();

  return orderId;
}

function readLiqpayForm(c: {
  req: { parseBody: () => Promise<Record<string, string | File>> };
}): Promise<{ data: string; signature: string }> {
  return c.req.parseBody().then((form) => ({
    data: typeof form['data'] === 'string' ? form['data'] : '',
    signature:
      typeof form['signature'] === 'string' ? form['signature'] : '',
  }));
}

app.post('/api/payment/callback', async (c) => {
  try {
    const privateKey = process.env['LIQPAY_PRIVATE_KEY'];
    if (!privateKey) {
      return c.text('Payment is not configured', 500);
    }

    const { data, signature } = await readLiqpayForm(c);

    if (!verifyLiqpayCallback(privateKey, data, signature)) {
      return c.text('Bad signature', 400);
    }

    const orderId = await applyLiqpayResult(decodeLiqpayData<LiqpayCallbackPayload>(data));
    if (orderId === null) {
      return c.text('Order not found', 404);
    }

    return c.text('OK');
  } catch (error) {
    console.error(error);
    return c.text('Error', 500);
  }
});

/**
 * LiqPay redirects the customer here with an HTTP POST after payment
 * (posting to the SPA route directly would 405 on static hosting).
 * Verifies the payload and 302-redirects into the SPA result pages.
 */
app.post('/api/payment/result', async (c) => {
  try {
    const privateKey = process.env['LIQPAY_PRIVATE_KEY'];
    const { data, signature } = await readLiqpayForm(c);

    if (!data || !signature) {
      // No signed payload (e.g. abandoned payment): let the SPA poll
      // the server-verified status instead.
      const orderId = first(
        c.req.query('orderId') as string | string[] | undefined
      );
      const target = orderId
        ? `/payment/result?orderId=${encodeURIComponent(orderId)}`
        : '/payment/result';
      return c.redirect(target, 302);
    }

    if (!privateKey || !verifyLiqpayCallback(privateKey, data, signature)) {
      return c.text('Bad signature', 400);
    }

    const payload = decodeLiqpayData<LiqpayCallbackPayload>(data);
    const orderId = await applyLiqpayResult(payload);
    if (orderId === null) {
      return c.text('Order not found', 404);
    }

    if (isLiqpaySuccessStatus(payload.status)) {
      return c.redirect('/payment/success', 302);
    }
    return c.redirect('/payment/failed', 302);
  } catch (error) {
    console.error(error);
    return c.text('Error', 500);
  }
});

app.all('/api/auth/*', (c) => auth.handler(c.req.raw));

async function isAdminRequest(c: {
  req: { raw: Request };
}): Promise<boolean> {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });
  return !!session?.user && isAdminEmail(session.user.email);
}

app.get('/api/admin/orders', async (c) => {
  if (!(await isAdminRequest(c))) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  try {
    const orders = await db
      .selectFrom('order')
      .selectAll()
      .orderBy('id', 'desc')
      .execute();

    const result = await Promise.all(
      orders.map(async (order) => {
        const [pizzas, pizzeria] = await Promise.all([
          db
            .selectFrom('order_pizza')
            .selectAll()
            .where('order_id', '=', order.id)
            .execute(),
          order.pizzeria_id
            ? db
                .selectFrom('pizzeria')
                .leftJoin('city', 'city.id', 'pizzeria.city_id')
                .select([
                  'pizzeria.address as pizzeriaAddress',
                  'city.name as cityName',
                ])
                .where('pizzeria.id', '=', order.pizzeria_id as number)
                .executeTakeFirst()
            : Promise.resolve(undefined),
        ]);
        return {
          id: order.id,
          customerName: order.customer_name,
          customerPhone: order.customer_phonenumber,
          sum: Number(order.sum),
          paymentMethod: order.payment_method,
          paymentStatus: order.payment_status,
          status: order.status,
          pizzeriaId: order.pizzeria_id,
          pizzeriaAddress: order.pizzeria_address,
          cityName: pizzeria?.cityName ?? null,
          userId: order.userId,
          createdAt: order.created_at,
          pizzas: pizzas.map((pizza) => ({
            ...pizza,
            price: Number(pizza.price),
          })),
        };
      })
    );

    return c.json(result);
  } catch (error) {
    console.error(error);
    return c.json({ error: 'Failed to load orders' }, 500);
  }
});

const updateOrderBodyValidator = zod.object({
  id: zod.number().int().positive(),
  status: zod.enum(ORDER_STATUSES),
});

app.patch('/api/admin/update-order', async (c) => {
  if (!(await isAdminRequest(c))) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  try {
    const { id, status } = updateOrderBodyValidator.parse(await c.req.json());

    const updated = await db
      .updateTable('order')
      .set({ status })
      .where('id', '=', id)
      .returning(['id', 'status'])
      .executeTakeFirst();

    if (!updated) {
      return c.json({ error: 'Order not found' }, 404);
    }

    return c.json({ id: updated.id, status: updated.status });
  } catch (error) {
    console.error(error);
    return c.json({ error: 'Invalid request' }, 400);
  }
});

function serializePizza(pizza: {
  id: number;
  name: string;
  price: number | string;
  imageUrl: string;
  inFuture: boolean | null;
  categoryId: number;
}): {
  id: number;
  name: string;
  price: number;
  imageUrl: string;
  inFuture: boolean;
  categoryId: number;
} {
  return {
    id: pizza.id,
    name: pizza.name,
    price: Number(pizza.price),
    imageUrl: pizza.imageUrl,
    inFuture: pizza.inFuture ?? false,
    categoryId: pizza.categoryId,
  };
}

const adminPizzaValidator = zod.object({
  name: zod.string().trim().min(1),
  price: zod.coerce.number().positive(),
  imageUrl: zod.string().default(''),
  inFuture: zod.boolean().default(false),
  categoryId: zod.coerce.number().int().positive(),
});

const adminPizzaPatchValidator = zod
  .object({
    name: zod.string().trim().min(1).optional(),
    price: zod.coerce.number().positive().optional(),
    imageUrl: zod.string().optional(),
    inFuture: zod.boolean().optional(),
    categoryId: zod.number().int().positive().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Nothing to update',
  });

function parsePizzaId(c: {
  req: { param: (name: string) => string | undefined };
}): number | null {
  const id = parseInt(c.req.param('id') ?? '', 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

app.get('/api/admin/pizzas', async (c) => {
  if (!(await isAdminRequest(c))) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  try {
    const pizzas = await db
      .selectFrom('pizza')
      .selectAll()
      .orderBy('id')
      .execute();
    return c.json(pizzas.map(serializePizza));
  } catch (error) {
    console.error(error);
    return c.json({ error: 'Failed to load pizzas' }, 500);
  }
});

app.post('/api/admin/pizzas', async (c) => {
  if (!(await isAdminRequest(c))) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  try {
    const body = adminPizzaValidator.parse(await c.req.json());
    const created = await db
      .insertInto('pizza')
      .values({
        name: body.name,
        price: body.price,
        imageUrl: body.imageUrl,
        inFuture: body.inFuture,
        categoryId: body.categoryId,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return c.json(serializePizza(created), 201);
  } catch (error) {
    console.error(error);
    return c.json({ error: 'Invalid pizza' }, 400);
  }
});

app.patch('/api/admin/pizzas/:id', async (c) => {
  if (!(await isAdminRequest(c))) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  try {
    const id = parsePizzaId(c);
    if (id === null) {
      return c.json({ error: 'Invalid pizza id' }, 400);
    }
    const patch = adminPizzaPatchValidator.parse(await c.req.json());

    const updated = await db
      .updateTable('pizza')
      .set({ ...patch })
      .where('id', '=', id)
      .returningAll()
      .executeTakeFirst();

    if (!updated) {
      return c.json({ error: 'Pizza not found' }, 404);
    }
    return c.json(serializePizza(updated));
  } catch (error) {
    console.error(error);
    return c.json({ error: 'Invalid request' }, 400);
  }
});

app.delete('/api/admin/pizzas/:id', async (c) => {
  if (!(await isAdminRequest(c))) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  try {
    const id = parsePizzaId(c);
    if (id === null) {
      return c.json({ error: 'Invalid pizza id' }, 400);
    }

    const deleted = await db
      .deleteFrom('pizza')
      .where('id', '=', id)
      .returning('id')
      .executeTakeFirst();

    if (!deleted) {
      return c.json({ error: 'Pizza not found' }, 404);
    }
    return c.json({ id: deleted.id });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === '23503') {
      return c.json({ error: 'Pizza is used in existing orders' }, 409);
    }
    console.error(error);
    return c.json({ error: 'Invalid request' }, 400);
  }
});

export default function handler(
  request: VercelRequest,
  response: VercelResponse
): Promise<void> {
  return handleFetch((req) => app.fetch(req), request, response);
}
