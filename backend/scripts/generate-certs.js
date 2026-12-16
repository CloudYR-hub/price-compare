// Creates a self-signed certificate for local development.
// Browsers will warn about it, because nobody trustworthy signed it - that is
// expected. In production a real certificate from a CA replaces these files.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');

fs.mkdirSync('certs', { recursive: true });

execFileSync(
  'openssl',
  [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '365',
    '-keyout', 'certs/server.key',
    '-out', 'certs/server.crt',
    '-subj', '/CN=localhost',
    '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1',
  ],
  { stdio: 'inherit' },
);

console.log('\nCertificate written to certs/. Restart the server to use HTTPS.');
