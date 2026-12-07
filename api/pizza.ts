import type { VercelRequest, VercelResponse } from '@vercel/node';

import { db } from '../lib/db.js';
import { getQueryParam } from '../lib/utils.js';

const ORDER_BY_COLUMNS = ['categoryId', 'price', 'name'] as const;

export default async function handler(
  request: VercelRequest,
  response: VercelResponse
): Promise<void> {
  if (request.method !== 'GET') {
    response.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const categoryId = getQueryParam(request.query['categoryId']);
    const sortById = getQueryParam(request.query['sortById']);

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
    response.status(200).json(
      pizzas.map((pizza) => ({ ...pizza, price: Number(pizza.price) }))
    );
  } catch (error) {
    console.error(error);
    response.status(500).json([]);
  }
}