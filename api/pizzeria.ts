import type { VercelRequest, VercelResponse } from '@vercel/node';

import zod from 'zod';

import { db } from '../lib/db.js';

const queryValidator = zod.object({
  cityId: zod
    .string()
    .nonempty()
    .transform((value) => parseInt(value, 10)),
});

export default async function handler(
  request: VercelRequest,
  response: VercelResponse
): Promise<void> {
  if (request.method !== 'GET') {
    response.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const { cityId } = queryValidator.parse(request.query);

    const pizzerias = await db
      .selectFrom('pizzeria')
      .selectAll()
      .where('city_id', '=', cityId)
      .execute();

    response.status(200).json(pizzerias);
  } catch (error) {
    console.error(error);
    response.status(200).json([]);
  }
}