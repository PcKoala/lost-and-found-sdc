// Empties the database for real use: deletes every row of every table EXCEPT kategori_barang
// (the categories the forms use), restarts the id counters and deletes the uploaded photos
// (server/uploads/ and the private claim proof photos in server/uploads-private/).
//   npm run reset-data
// Shows the row counts first and only continues after you type RESET. Refuses in production.
// To get the demo data back afterwards: npm run seed.
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { pool, query, withTransaction } from '../src/db.js';
import { PRIVATE_UPLOAD_DIR, UPLOAD_DIR } from '../src/uploads.js';
import { ask } from './lib/prompt.js';

const KEEP = 'kategori_barang';
// Every other table of schema.sql. One TRUNCATE for all of them, so the foreign keys between
// them never block it, and no CASCADE, so it can never reach a table that is not listed.
const EMPTY = ['pesan_laporan', 'klaim', 'foto_barang', 'laporan_kehilangan', 'barang', 'laporan_temuan', 'staff_sdc', 'mahasiswa'];

async function counts(client = { query }) {
  const out = {};
  for (const t of [...EMPTY, KEEP]) {
    out[t] = (await client.query(`SELECT count(*)::int AS n FROM ${t}`)).rows[0].n;
  }
  return out;
}

function show(title, c, files) {
  console.log(`\n${title}`);
  for (const [t, n] of Object.entries(c)) console.log(`  ${t.padEnd(20)} ${String(n).padStart(5)}${t === KEEP ? '   (kept)' : ''}`);
  console.log(`  ${'uploaded photos'.padEnd(20)} ${String(files).padStart(5)} file(s)`);
}

// Every uploaded photo, public and private. .gitkeep keeps the empty folders in git.
const uploadFiles = async () => (await Promise.all([UPLOAD_DIR, PRIVATE_UPLOAD_DIR].map(async (dir) =>
  (await readdir(dir, { withFileTypes: true }))
    .filter((e) => e.isFile() && e.name !== '.gitkeep')
    .map((e) => join(dir, e.name))))).flat();

try {
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to run with NODE_ENV=production.');

  // A table that is not in the list above would be left with rows pointing at deleted ones.
  const { rows } = await query(`SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY 1`);
  const unknown = rows.map((r) => r.tablename).filter((t) => t !== KEEP && !EMPTY.includes(t));
  if (unknown.length) throw new Error(`Unknown table(s) ${unknown.join(', ')}: update scripts/reset-data.js first.`);

  const host = new URL(process.env.DATABASE_URL).hostname;
  show(`Database ${host}, now:`, await counts(), (await uploadFiles()).length);
  console.log(`\nThis DELETES all rows above except ${KEEP}, and every file in server/uploads/ and server/uploads-private/.`);
  console.log('Students and staff are deleted too: nobody can log in until you run "npm run create-user".');
  const answer = await ask('Type RESET to continue (anything else cancels): ');
  if (answer.trim() !== 'RESET') {
    console.log('Cancelled. Nothing was changed.');
  } else {
    const after = await withTransaction(async (c) => {
      const before = (await c.query(`SELECT count(*)::int AS n FROM ${KEEP}`)).rows[0].n;
      await c.query(`TRUNCATE ${EMPTY.join(', ')} RESTART IDENTITY`);
      const result = await counts(c);
      if (result[KEEP] !== before) throw new Error(`${KEEP} changed; rolled back.`);
      return result;
    });
    let deleted = 0;
    for (const f of await uploadFiles()) { await rm(f); deleted++; }
    show('Done. Now:', after, (await uploadFiles()).length);
    console.log(`\nDeleted ${deleted} uploaded file(s). Id counters restart at 1. Next: npm run create-user`);
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
