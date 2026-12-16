import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export type AuthUser = {
  id: number;
  role: string;
};

// Lets us write req.user in any route after requireAuth has run.
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function createToken(user: AuthUser): string {
  return jwt.sign({ userId: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresInSeconds,
  });
}

// 401: we do not know who you are.
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.header('authorization');

  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Bearer token' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();

  let payload: jwt.JwtPayload;

  try {
    // Throws if the signature is wrong or the token has expired.
    const verified = jwt.verify(token, env.jwtSecret);

    if (typeof verified === 'string') {
      throw new Error('Token payload is not an object');
    }

    payload = verified;
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }

  // The token is genuine, but still check that it holds what we expect.
  if (typeof payload.userId !== 'number' || typeof payload.role !== 'string') {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }

  req.user = { id: payload.userId, role: payload.role };
  next();
}

// 403: we know who you are, you are just not allowed.
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'Admin role required' });
    return;
  }

  next();
}
