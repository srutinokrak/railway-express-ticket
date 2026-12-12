import 'dotenv/config';
import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { betterAuth } from 'better-auth';

import { client, db } from '../config/db.ts';

function requiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const trustedOrigins = (
  process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? 'http://localhost:3000'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const auth = betterAuth({
  appName: 'Railway Express',
  baseURL: requiredEnv('BETTER_AUTH_URL'),
  secret: requiredEnv('BETTER_AUTH_SECRET'),
  database: mongodbAdapter(db, { client }),
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      role: {
        type: ['PASSENGER', 'OPERATOR', 'ADMIN'],
        required: true,
        defaultValue: 'PASSENGER',
        input: false,
      },
    },
  },
});