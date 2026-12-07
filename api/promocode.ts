import type { VercelRequest, VercelResponse } from '@vercel/node';

import zod from 'zod';

import { db } from '../lib/db.js';

const queryValidator = zod.object({
  promocode: zod.string().nonempty(),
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
    const { promocode } = queryValidator.parse(request.query);

    const obj = await db
      .selectFrom('promo_code')
      .selectAll()
      .where('promo_code.text', '=', promocode)
      .executeTakeFirst();

    if (obj?.uses_left) {
      response.status(200).json({ valid: true, percentage: obj.discount_percent });
    } else {
      response.status(200).json({ valid: false, percentage: 0 });
    }
  } catch (error) {
    console.error(error);
    response.status(500).json({ valid: false, percentage: 0 });
  }
}