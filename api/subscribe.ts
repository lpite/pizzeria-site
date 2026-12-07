import type { VercelRequest, VercelResponse } from '@vercel/node';

import zod from 'zod';

import { db } from '../lib/db.js';

const bodyValidator = zod.object({
  name: zod.string().regex(/[А-Яа-яЇїЄє ]/g),
  phoneNumber: zod.string().regex(/\+380\d{3}\d{2}\d{2}\d{2}/gi),
  text: zod.string().min(1),
});

export default async function handler(
  request: VercelRequest,
  response: VercelResponse
): Promise<void> {
  if (request.method !== 'POST') {
    response.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const body = bodyValidator.parse(request.body);

    await db
      .insertInto('feedback')
      .values({
        name: body.name,
        phoneNumber: body.phoneNumber,
        text: body.text,
      })
      .executeTakeFirstOrThrow();

    response.status(200).json({ success: true });
  } catch (error) {
    console.error(error);
    response.status(500).json({ success: false });
  }
}