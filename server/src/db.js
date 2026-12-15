// Postgres connection pool. The only place that knows how to reach the database.
// DATABASE_URL comes from server/.env (never hardcoded, never committed).
import './config.js'; // loads server/.env
import pg from 'pg';

const { DATABASE_URL } = process.env;
if (!DATABASE_URL) {
  console.error('DATABASE_URL is not set. Copy server/.env.example to server/.env and fill it in.');
  process.exit(1);
}

// Return DATE columns as 'YYYY-MM-DD' strings. The default turns them into JS Dates at
// local midnight, which can shift the day when serialized to JSON.
pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v);

export const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  // Supabase requires TLS. rejectUnauthorized:false encrypts the connection without
  // pinning Supabase's CA; set PGSSLROOTCERT-style verification later for production.
  ssl: { rejectUnauthorized: false },
  max: 5, // session pooler: keep the per-client connection count small
});

// Parameterized queries only: query('SELECT ... WHERE id = $1', [id]).
export const query = (text, params) => pool.query(text, params);

// Run fn(client) inside BEGIN/COMMIT; roll back on any error.
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
