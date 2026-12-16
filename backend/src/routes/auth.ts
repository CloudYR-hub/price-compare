import bcrypt from 'bcryptjs';
import express, { type Request, type Response } from 'express';
import pool from '../config/db';
import { createToken } from '../middleware/auth';
import {
  MIN_PASSWORD_LENGTH,
  isValidEmail,
  isValidPassword,
} from '../logic/validation';

const router = express.Router();

const BCRYPT_ROUNDS = 10;

// Used when the email does not exist, so that a wrong email and a wrong
// password take the same amount of time to answer. Without it, response time
// would reveal which emails are registered.
const DUMMY_HASH = '$2b$10$T1FHt94Iq5CL9ZjKp/4sKOvd7GztAMgSmOi6T/BLEI598j4cYxmD2';

type Credentials = {
  email?: unknown;
  password?: unknown;
};

router.post('/register', async (req: Request, res: Response) => {
  const { email, password } = req.body as Credentials;

  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'A valid email is required' });
    return;
  }

  if (!isValidPassword(password)) {
    res.status(400).json({
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    });
    return;
  }

  // Stored lowercase so Rokas@x.lt and rokas@x.lt cannot both register.
  const normalisedEmail = email.trim().toLowerCase();

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [
    normalisedEmail,
  ]);

  if (existing.rows.length > 0) {
    res.status(409).json({ error: 'That email is already registered' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  // The role is never taken from the request body, so nobody can register as
  // an admin. The column default ('user') decides it.
  const result = await pool.query(
    'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, role',
    [normalisedEmail, passwordHash],
  );

  res.status(201).json({ user: result.rows[0] });
});

router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body as Credentials;

  if (typeof email !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'email and password are required' });
    return;
  }

  const normalisedEmail = email.trim().toLowerCase();

  const result = await pool.query(
    'SELECT id, email, password_hash, role FROM users WHERE email = $1',
    [normalisedEmail],
  );

  const user = result.rows[0];
  const passwordMatches = await bcrypt.compare(
    password,
    user ? user.password_hash : DUMMY_HASH,
  );

  // One message for both cases: do not tell a stranger which emails exist.
  if (!user || !passwordMatches) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  res.json({
    token: createToken({ id: user.id, role: user.role }),
    user: { id: user.id, email: user.email, role: user.role },
  });
});

export default router;
