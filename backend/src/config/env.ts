import path from 'node:path';
import dotenv from 'dotenv';

// The one place the .env file is read. Everything else imports `env` from here.
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

// Startup fails immediately if a required value is missing, instead of the app
// starting and breaking later on the first request.
function required(name: string): string {
  const value = process.env[name];

  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

// Both schemes are allowed so the frontend works whether it runs over http or
// https. It is still a fixed whitelist, not "any origin".
const DEFAULT_ORIGINS = 'http://localhost:5173,https://localhost:5173';

export const env = {
  port: Number(process.env.PORT) || 3000,
  corsOrigins: (process.env.CORS_ORIGIN ?? DEFAULT_ORIGINS)
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== ''),
  jwtSecret: required('JWT_SECRET'),
  // Optional: without it the leaflet upload answers 503 instead of parsing.
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? '',
  jwtExpiresInSeconds: 2 * 60 * 60,
  certDir: path.resolve(__dirname, '../../certs'),
  db: {
    user: required('POSTGRES_USER'),
    host: required('POSTGRES_HOST'),
    database: required('POSTGRES_DB'),
    password: required('POSTGRES_PASSWORD'),
    port: Number(required('POSTGRES_PORT')),
  },
};
