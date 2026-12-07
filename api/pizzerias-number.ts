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
    const { pizzeriasNumber } = await db
      .selectFrom('pizzeria')
      .select(({ fn }) => fn.count('id').as('pizzeriasNumber'))
      .executeTakeFirstOrThrow();

    response
      .status(200)
      .json({ pizzeriasNumber: parseInt(pizzeriasNumber.toString(), 10) });
  } catch (error) {
    console.error(error);
    response.status(200).json({ pizzeriasNumber: 0 });
  }
}