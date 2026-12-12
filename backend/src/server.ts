import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Express, type Request, type Response } from 'express';
import pool from './config/db';
  
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PORT = Number(process.env.PORT) || 3000;

const app: Express = express();

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Listening on port ${PORT}`);
});
