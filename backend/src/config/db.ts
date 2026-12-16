import { Pool, types } from 'pg';
import { env } from './env';

// A DATE column has no time and no timezone, but pg turns it into a JS Date,
// which JSON then writes in UTC: 2026-12-13 becomes "2026-12-12T22:00:00.000Z"
// in Lithuania. Keeping it as the plain "YYYY-MM-DD" string avoids that.
types.setTypeParser(types.builtins.DATE, (value) => value);

const pool = new Pool({
  user: env.db.user,
  host: env.db.host,
  database: env.db.database,
  password: env.db.password,
  port: env.db.port,
});

async function verifyConnection(): Promise<void> {
  try {
    const client = await pool.connect();
    console.log('Connected to PostgreSQL database');
    client.release();
  } catch (error) {
    console.error('Error connecting to the database', error);
  }
}

verifyConnection();

export default pool;
