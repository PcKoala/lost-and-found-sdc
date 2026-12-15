// Schema changes against DATABASE_URL, each run in one transaction.
//   npm run migrate              create the tables from ../schema.sql (fails if they already exist)
//   npm run migrate:reset        drop the tables named in schema.sql first, then create them (DELETES DATA)
//   npm run migrate -- --update  apply server/migrations/*.sql in name order to an existing database.
//                                Every migration is idempotent, so re-running is safe. schema.sql already
//                                contains every migration, so a fresh database does not need --update.
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pool, withTransaction } from '../src/db.js';

const schemaPath = fileURLToPath(new URL('../../schema.sql', import.meta.url));
const migrationsDir = new URL('../migrations/', import.meta.url);
const reset = process.argv.includes('--reset');
const update = process.argv.includes('--update');

async function applyMigrations() {
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();
  await withTransaction(async (client) => {
    for (const f of files) {
      await client.query(await readFile(new URL(f, migrationsDir), 'utf8'));
      console.log(`Applied ${f}`);
    }
  });
  console.log(files.length ? 'Migrations applied.' : 'No migrations found.');
}

async function createSchema() {
  const sql = await readFile(schemaPath, 'utf8');
  const tables = [...sql.matchAll(/CREATE TABLE\s+(?:IF NOT EXISTS\s+)?(\w+)/gi)].map((m) => m[1]);
  await withTransaction(async (client) => {
    if (reset) {
      for (const t of [...tables].reverse()) {
        await client.query(`DROP TABLE IF EXISTS "${t}" CASCADE`); // names come from our own schema.sql
      }
      console.log(`Dropped: ${tables.join(', ')}`);
    }
    await client.query(sql);
  });
  const { rows } = await pool.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_name = ANY($1) ORDER BY table_name`,
    [tables],
  );
  console.log(`Schema applied. Tables in public: ${rows.map((r) => r.table_name).join(', ')}`);
}

try {
  if (update) await applyMigrations();
  else await createSchema();
} catch (err) {
  console.error(`Migration failed: ${err.message}`);
  if (err.code === '42P07') console.error('Tables already exist. Use "npm run migrate -- --update" to apply new migrations, or "npm run migrate:reset" in server/ to recreate them (deletes data).');
  if (err.code === '23505') console.error('Existing rows break a new UNIQUE constraint. Remove the duplicates first, then run it again.');
  process.exitCode = 1;
} finally {
  await pool.end();
}
