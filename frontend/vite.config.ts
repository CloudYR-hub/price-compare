import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The frontend uses the same self-signed certificate as the backend, so that
// both sides speak HTTPS. Without it Vite serves plain HTTP, which still works.
const certDir = path.resolve(__dirname, '../backend/certs');
const keyFile = path.join(certDir, 'server.key');
const certFile = path.join(certDir, 'server.crt');

const https =
  fs.existsSync(keyFile) && fs.existsSync(certFile)
    ? { key: fs.readFileSync(keyFile), cert: fs.readFileSync(certFile) }
    : undefined;

export default defineConfig({
  plugins: [react()],
  server: { https },
});
