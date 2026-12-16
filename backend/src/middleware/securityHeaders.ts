import type { NextFunction, Request, Response } from 'express';

const ONE_YEAR_IN_SECONDS = 365 * 24 * 60 * 60;

// Response headers that tell the browser how to treat our answers. Written out
// one by one (instead of using a library) so each one can be explained.
export function securityHeaders(req: Request, res: Response, next: NextFunction): void {
  // Do not guess a different content type than the one we declare. Stops a
  // JSON answer from being treated as HTML or a script.
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // This API must never be shown inside a frame (clickjacking).
  res.setHeader('X-Frame-Options', 'DENY');

  // Do not leak the page address to other sites.
  res.setHeader('Referrer-Policy', 'no-referrer');

  // The API only returns JSON, so nothing at all may be loaded or framed.
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");

  // Other sites cannot read our responses as a resource.
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');

  // HSTS only makes sense over TLS: it tells the browser to refuse plain HTTP
  // to this host from now on. Sending it over HTTP would be ignored anyway.
  if (req.secure) {
    res.setHeader(
      'Strict-Transport-Security',
      `max-age=${ONE_YEAR_IN_SECONDS}; includeSubDomains`,
    );
  }

  next();
}
