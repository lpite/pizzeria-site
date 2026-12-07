import type { VercelRequest, VercelResponse } from '@vercel/node';

import { db } from '../lib/db.js';

export default async function handler(
  request: VercelRequest,
  response: VercelResponse
): Promise<void> {
  if (request.method !== 'GET') {
    response.status(405).json({ error: 'Method not allowed' });
    return;
  }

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

    response.status(200).json({
      big_cities: bigCities,
      cities,
    });
  } catch (error) {
    console.error(error);
    response.status(500).json({ big_cities: [], cities: [] });
  }
}