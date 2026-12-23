// SDC staff only. These are the only routes that return barang.deskripsi
// (the item's distinctive features) and the claim answers, for verification.
import { Router } from 'express';
import { query, withTransaction } from '../db.js';
import { requireStaff } from '../auth.js';
import { FIRST_PHOTO, HttpError, PROOF_PHOTO_URL, escapeLike, toId } from '../http.js';
import { assertMove } from '../transitions.js';
import { todayCampus } from '../validate.js';

const router = Router();
router.use(requireStaff);

router.get('/me', (req, res) => res.json(req.staff));

router.get('/stats', async (_req, res) => {
  const { rows } = await query(`SELECT
    (SELECT count(*)::int FROM laporan_temuan WHERE status_laporan = 'menunggu') AS "pendingFound",
    (SELECT count(*)::int FROM klaim WHERE status_klaim = 'diperiksa') AS "incomingClaims",
    (SELECT count(*)::int FROM barang WHERE status_barang = 'tersimpan') AS "storedItems",
    (SELECT count(*)::int FROM laporan_kehilangan WHERE status_laporan = 'dicari') AS "openLostReports"`);
  res.json(rows[0]);
});

// --- All lost reports (staff see the reporter's details and contact), newest first.
// Filters: ?status=dicari|cocok|selesai, ?id_kategori=, ?q= (item name).
const LOST_STATUSES = ['dicari', 'cocok', 'selesai'];

router.get('/lost-reports', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  if (status && !LOST_STATUSES.includes(status)) throw new HttpError(400, 'Unknown status.');
  const kategori = req.query.id_kategori ? toId(req.query.id_kategori, 'id_kategori') : null;
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length > 100) throw new HttpError(400, 'Search text is too long (max 100 characters).');

  const { rows } = await query(
    `SELECT l.id_laporan_hilang, l.id_kategori, k.nama_kategori, l.nama_barang, l.tanggal_kehilangan,
            l.lokasi_kehilangan, l.deskripsi, l.status_laporan, l.kontak_wa, l.foto, l.dibuat_pada,
            l.id_barang, b.nama_barang AS matched_item,
            m.nim, m.nama_mahasiswa, m.no_hp, m.email
     FROM laporan_kehilangan l
     JOIN kategori_barang k ON k.id_kategori = l.id_kategori
     JOIN mahasiswa m ON m.nim = l.nim
     LEFT JOIN barang b ON b.id_barang = l.id_barang
     WHERE ($1 = '' OR l.status_laporan = $1)
       AND ($2::int IS NULL OR l.id_kategori = $2)
       AND ($3 = '' OR l.nama_barang ILIKE '%' || $3 || '%')
     ORDER BY l.dibuat_pada DESC, l.id_laporan_hilang DESC
     LIMIT 500`,
    [status, kategori, escapeLike(q)],
  );
  res.json(rows);
});

// Staff tasks: found reports, claims and handovers.
router.get('/tasks', async (_req, res) => {
  const claimSql = (where) => `
    SELECT k.id_klaim, k.tanggal_klaim, k.ciri_khusus, k.waktu_lokasi_hilang, k.bukti_kepemilikan,
           ${PROOF_PHOTO_URL} AS bukti_foto_url,
           b.nama_barang, b.deskripsi AS deskripsi_barang, ${FIRST_PHOTO} AS foto, m.nama_mahasiswa AS pengklaim
    FROM klaim k JOIN barang b ON b.id_barang = k.id_barang JOIN mahasiswa m ON m.nim = k.nim
    WHERE ${where} ORDER BY k.id_klaim`;

  const [found, claims, handovers] = await Promise.all([
    query(`SELECT l.id_laporan_temuan, l.nama_barang, l.foto, l.diserahkan_ke_sdc, l.tanggal_ditemukan,
                  l.lokasi_ditemukan, l.deskripsi, k.nama_kategori, m.nama_mahasiswa AS pelapor
           FROM laporan_temuan l
           JOIN kategori_barang k ON k.id_kategori = l.id_kategori JOIN mahasiswa m ON m.nim = l.nim
           WHERE l.status_laporan = 'menunggu' ORDER BY l.dibuat_pada`),
    query(claimSql(`k.status_klaim = 'diperiksa'`)),
    query(claimSql(`k.status_klaim = 'disetujui' AND k.tanggal_serah_terima IS NULL`)),
  ]);

  res.json([
    ...found.rows.map((r) => ({ type: 'found', key: `found-${r.id_laporan_temuan}`, ...r })),
    ...claims.rows.map((r) => ({ type: 'claim', key: `claim-${r.id_klaim}`, ...r })),
    ...handovers.rows.map((r) => ({ type: 'handover', key: `handover-${r.id_klaim}`, ...r })),
  ]);
});

// ---------------------------------------------------------------------------
// Staff actions. Each runs in one transaction, locks the rows it changes (item before claim,
// always in that order), checks the status change against transitions.js, and records the
// acting staff member: Verifikasi = laporan_temuan.id_staff, Memproses = klaim.id_staff.
// ---------------------------------------------------------------------------

async function lockOne(c, sql, params, notFound) {
  const { rows } = await c.query(sql, params);
  if (!rows[0]) throw new HttpError(404, notFound);
  return rows[0];
}

const lockFoundReport = (c, id) => lockOne(c,
  `SELECT * FROM laporan_temuan WHERE id_laporan_temuan = $1 FOR UPDATE`, [id], 'Found report not found.');
const lockItem = (c, id) => lockOne(c,
  `SELECT * FROM barang WHERE id_barang = $1 FOR UPDATE`, [id], 'Item not found.');

// The claim and its item, both locked (item first).
async function lockClaimAndItem(c, id_klaim) {
  const { rows } = await c.query(`SELECT id_barang FROM klaim WHERE id_klaim = $1`, [id_klaim]);
  if (!rows[0]) throw new HttpError(404, 'Claim not found.');
  const item = await lockItem(c, rows[0].id_barang);
  const claim = await lockOne(c, `SELECT * FROM klaim WHERE id_klaim = $1 FOR UPDATE`, [id_klaim], 'Claim not found.');
  return { claim, item };
}

// Accept a found report: report -> diterima (Verifikasi), new barang 'tersimpan' (Menjadi),
// and the report's photo becomes the item's first foto_barang (Punya).
router.post('/found-reports/:id/accept', async (req, res) => {
  const id = toId(req.params.id);
  const result = await withTransaction(async (c) => {
    const report = await lockFoundReport(c, id);
    assertMove('found_report', report.status_laporan, 'diterima');
    await c.query(
      `UPDATE laporan_temuan SET status_laporan = 'diterima', id_staff = $2, diserahkan_ke_sdc = true
       WHERE id_laporan_temuan = $1`,
      [id, req.staff.id_staff],
    );
    const { rows } = await c.query(
      `INSERT INTO barang (id_kategori, id_laporan_temuan, nama_barang, deskripsi)
       VALUES ($1, $2, $3, $4) RETURNING id_barang, status_barang`,
      [report.id_kategori, id, report.nama_barang, report.deskripsi],
    );
    if (report.foto) {
      await c.query(`INSERT INTO foto_barang (id_barang, nama_file) VALUES ($1, $2)`, [rows[0].id_barang, report.foto]);
    }
    return rows[0];
  });
  res.status(201).json(result);
});

router.post('/found-reports/:id/reject', async (req, res) => {
  const id = toId(req.params.id);
  await withTransaction(async (c) => {
    const report = await lockFoundReport(c, id);
    assertMove('found_report', report.status_laporan, 'ditolak');
    await c.query(`UPDATE laporan_temuan SET status_laporan = 'ditolak', id_staff = $2 WHERE id_laporan_temuan = $1`,
      [id, req.staff.id_staff]);
  });
  res.json({ ok: true });
});

// Direct recovery never guesses which inventory item belongs to the reporter.
// Previously linked reports still go through the existing claim handover.
for (const [action, from, to] of [['found', 'dicari', 'cocok'], ['return', 'cocok', 'selesai']]) {
  router.post('/lost-reports/:id/' + action, async (req, res) => {
    const id = toId(req.params.id);
    assertMove('lost_report', from, to);
    const { rowCount } = await query(
      `UPDATE laporan_kehilangan SET status_laporan = $2
       WHERE id_laporan_hilang = $1 AND status_laporan = $3 AND id_barang IS NULL`,
      [id, to, from]);
    if (!rowCount) throw new HttpError(409, 'Report changed or linked to a claim. Refresh the dashboard.');
    res.json({ status_laporan: to });
  });
}

// Approve a claim (Memproses): claim -> disetujui, item tersimpan -> diklaim,
// other open claims on the item -> ditolak, and a lost report of ANOTHER student that was
// matched to this item goes back to dicari (unlinked), since the item belongs to the claimant.
router.post('/claims/:id/approve', async (req, res) => {
  const id = toId(req.params.id);
  const staff = req.staff.id_staff;
  const result = await withTransaction(async (c) => {
    const { claim, item } = await lockClaimAndItem(c, id);
    assertMove('claim', claim.status_klaim, 'disetujui');
    assertMove('item', item.status_barang, 'diklaim');
    await c.query(`UPDATE klaim SET status_klaim = 'disetujui', id_staff = $2 WHERE id_klaim = $1`, [id, staff]);
    await c.query(`UPDATE barang SET status_barang = 'diklaim' WHERE id_barang = $1`, [item.id_barang]);
    const others = await c.query(
      `UPDATE klaim SET status_klaim = 'ditolak', id_staff = $3
       WHERE id_barang = $1 AND id_klaim <> $2 AND status_klaim = 'diperiksa'`,
      [item.id_barang, id, staff],
    );
    const unmatched = await c.query(
      `UPDATE laporan_kehilangan SET status_laporan = 'dicari', id_barang = NULL
       WHERE id_barang = $1 AND nim <> $2 AND status_laporan = 'cocok'`,
      [item.id_barang, claim.nim],
    );
    return { otherClaimsRejected: others.rowCount, otherMatchesUndone: unmatched.rowCount };
  });
  res.json({ ok: true, ...result });
});

router.post('/claims/:id/reject', async (req, res) => {
  const id = toId(req.params.id);
  await withTransaction(async (c) => {
    const { claim } = await lockClaimAndItem(c, id);
    assertMove('claim', claim.status_klaim, 'ditolak');
    await c.query(`UPDATE klaim SET status_klaim = 'ditolak', id_staff = $2 WHERE id_klaim = $1`, [id, req.staff.id_staff]);
  });
  res.json({ ok: true });
});

// Handover: the approved claimant picked the item up. Item diklaim -> diambil, the claim
// gets tanggal_serah_terima, and the claimant's lost report matched to this item -> selesai.
router.post('/claims/:id/collect', async (req, res) => {
  const id = toId(req.params.id);
  await withTransaction(async (c) => {
    const { claim, item } = await lockClaimAndItem(c, id);
    if (claim.status_klaim !== 'disetujui' || claim.tanggal_serah_terima) {
      throw new HttpError(409, 'Only an approved claim that is waiting for pickup can be marked as collected.');
    }
    assertMove('item', item.status_barang, 'diambil');
    await c.query(`UPDATE klaim SET tanggal_serah_terima = $2 WHERE id_klaim = $1`, [id, todayCampus()]);
    await c.query(`UPDATE barang SET status_barang = 'diambil' WHERE id_barang = $1`, [item.id_barang]);
    await c.query(
      `UPDATE laporan_kehilangan SET status_laporan = 'selesai'
       WHERE id_barang = $1 AND nim = $2 AND status_laporan = 'cocok'`,
      [item.id_barang, claim.nim],
    );
  });
  res.json({ ok: true });
});

export default router;
