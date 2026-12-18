import type { NextFunction, Request, Response } from 'express';

const ONE_YEAR_IN_SECONDS = 365 * 24 * 60 * 60;


export function securityHeaders(req: Request, res: Response, next: NextFunction): void {
  
  res.setHeader('X-Content-Type-Options', 'nosniff');

  res.setHeader('X-Frame-Options', 'DENY');

  
  res.setHeader('Referrer-Policy', 'no-referrer');

 
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");

  
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');

  
  if (req.secure) {
    res.setHeader(
      'Strict-Transport-Security',
      `max-age=${ONE_YEAR_IN_SECONDS}; includeSubDomains`,
    );
  }

  next();
}
