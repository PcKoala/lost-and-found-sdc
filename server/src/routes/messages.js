import { Router } from 'express';
import { currentAccount } from '../auth.js';
import { query } from '../db.js';
import { HttpError, toId } from '../http.js';

const router = Router();

router.get('/', async (req, res) => {
  const { role, user } = await currentAccount(req);
  const { rows } = await query(
    `SELECT id_laporan_hilang, count(*)::int AS total FROM pesan_laporan
     JOIN laporan_kehilangan USING (id_laporan_hilang)
     WHERE $1 OR nim = $2 GROUP BY id_laporan_hilang`,
    [role === 'staff', user.nim ?? null]);
  res.set('Cache-Control', 'no-store').json(Object.fromEntries(rows.map(r => [r.id_laporan_hilang, r.total])));
});

router.route('/:id').all(async (req, res, next) => {
  const { role, user } = await currentAccount(req);
  const id = toId(req.params.id);
  const staff = role === 'staff';
  const { rowCount } = await query(
    'SELECT 1 FROM laporan_kehilangan WHERE id_laporan_hilang = $1 AND ($2 OR nim = $3)',
    [id, staff, staff ? null : user.nim]);
  if (!rowCount) throw new HttpError(404, 'Report not found.');
  res.locals.report = id;
  res.locals.sender = staff ? user.id_staff : null;
  next();
}).get(async (_req, res) => {
  const { rows } = await query(
    `SELECT id_pesan, isi, dibuat_pada, id_staff IS NOT NULL AS staff
     FROM pesan_laporan WHERE id_laporan_hilang = $1 ORDER BY id_pesan`,
    [res.locals.report]);
  res.set('Cache-Control', 'no-store').json(rows);
}).post(async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 1000) throw new HttpError(400, 'Enter 1–1000 characters.');
  const { rowCount } = await query(
    `INSERT INTO pesan_laporan (id_laporan_hilang, id_staff, isi)
     SELECT $1::int, $2::int, $3 WHERE $2::int IS NOT NULL OR EXISTS
       (SELECT 1 FROM pesan_laporan WHERE id_laporan_hilang = $1 AND id_staff IS NOT NULL)`,
    [res.locals.report, res.locals.sender, text]);
  if (!rowCount) throw new HttpError(403, 'Wait for SDC to start the chat.');
  res.sendStatus(204);
});

export default router;
