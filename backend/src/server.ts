import fs from 'node:fs';
import type { Server } from 'node:http';
import https from 'node:https';
import path from 'node:path';
import cors from 'cors';
import express, { type Express, type Request, type Response } from 'express';
import { env } from './config/env';
import { errorHandler, notFound } from './middleware/errors';
import { apiLimiter, authLimiter } from './middleware/rateLimit';
import { securityHeaders } from './middleware/securityHeaders';
import auth from './routes/auth';
import basket from './routes/basket';
import leaflets from './routes/leaflets';
import prices from './routes/prices';
import products from './routes/products';
import shops from './routes/shops';

const app: Express = express();


app.disable('x-powered-by');

app.use(securityHeaders);


app.use(cors({ origin: env.corsOrigins }));


app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});


app.use('/api/auth', authLimiter, auth);

app.use('/api', apiLimiter);
app.use('/api/products', products);
app.use('/api/shops/:shopId/leaflets', leaflets);
app.use('/api/shops', shops);
app.use('/api/prices', prices);
app.use('/api/basket', basket);
app.use(notFound);
app.use(errorHandler);

function applyTimeouts(server: Server): void {
  server.headersTimeout = 10_000;
  server.requestTimeout = 30_000;
  server.keepAliveTimeout = 5_000;
}

const keyFile = path.join(env.certDir, 'server.key');
const certFile = path.join(env.certDir, 'server.crt');

if (fs.existsSync(keyFile) && fs.existsSync(certFile)) {
  const server = https.createServer(
    { key: fs.readFileSync(keyFile), cert: fs.readFileSync(certFile) },
    app,
  );

  applyTimeouts(server);

  server.listen(env.port, () => {
    console.log(`Listening on https://localhost:${env.port} (TLS)`);
  });
} else {
  const server = app.listen(env.port, () => {
    console.log(`Listening on http://localhost:${env.port} (no certificate, plain HTTP)`);
    console.log('Run "npm run certs" to enable HTTPS.');
  });

  applyTimeouts(server);
}
