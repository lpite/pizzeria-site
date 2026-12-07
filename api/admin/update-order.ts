import type { VercelRequest, VercelResponse } from '@vercel/node';
import zod from 'zod';

import { db } from '../../lib/db.js';
import { isAdminRequest } from '../../lib/admin.js';
import { ORDER_STATUSES } from '../../db/db.js';

const bodyValidator = zod.object({
  id: zod.number().int().positive(),
  status: zod.enum(ORDER_STATUSES),
});

export default async function handler(
  request: VercelRequest,
  response: VercelResponse
): Promise<void> {
  if (request.method !== 'PATCH') {
    response.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (!isAdminRequest(request)) {
    response.status(403).json({ error: 'Forbidden' });
    return;
  }

  try {
    const { id, status } = bodyValidator.parse(request.body);

    const updated = await db
      .updateTable('order')
      .set({ status })
      .where('id', '=', id)
      .returning(['id', 'status'])
      .executeTakeFirst();

    if (!updated) {
      response.status(404).json({ error: 'Order not found' });
      return;
    }

    response.status(200).json({ id: updated.id, status: updated.status });
  } catch (error) {
    console.error(error);
    response.status(400).json({ error: 'Invalid request' });
  }
}
