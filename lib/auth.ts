import { betterAuth } from 'better-auth';
import { anonymous } from 'better-auth/plugins';

import { db } from './db.js';

const googleClientId = process.env['GOOGLE_CLIENT_ID'];
const googleClientSecret = process.env['GOOGLE_CLIENT_SECRET'];

export const auth = betterAuth({
  database: {
    db,
    type: 'postgres',
  },
  secret: process.env?.['BETTER_AUTH_SECRET'] || 'change-me-in-production',
  socialProviders: {
    ...(googleClientId && googleClientSecret
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        }
      : {}),
  },
  plugins: [anonymous()],
});
