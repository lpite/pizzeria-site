import { betterAuth } from 'better-auth';
import { anonymous } from 'better-auth/plugins';

import { db } from './db.js';

export const auth = betterAuth({
  database: {
    db,
    type: 'postgres',
  },
  secret: process.env?.['BETTER_AUTH_SECRET'] || 'change-me-in-production',
  plugins: [anonymous()],
});
