import { betterAuth } from 'better-auth';
import { anonymous } from 'better-auth/plugins';

import { db } from './_db';

export const auth = betterAuth({
  database: db,
  secret: process.env?.['BETTER_AUTH_SECRET'] || 'change-me-in-production',
  plugins: [anonymous()],
});