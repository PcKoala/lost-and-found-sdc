// The logged-in student's own data. A student may see what they wrote themselves
// (their reports and claim answers) but never an item's distinctive features (barang.deskripsi).
import { Router } from 'express';
import { query, withTransaction } from '../db.js';
import { requireStudent } from '../auth.js';
import { FIRST_PHOTO, HttpError, PROOF_PHOTO_URL, escapeLike, toId } from '../http.js';
import { Validator } from '../validate.js';
import { photoUpload } from '../uploads.js';

const router = Router();
router.use(requireStudent);

router.get('/me', (req, res) => res.json(req.student));

// The student's latest claim on one item, or null.
router.get('/me/claims', async (req, res) => {
  const id_barang = toId(req.query.id_barang, 'id_barang');
  const { rows } = await query(
    `SELECT id_klaim, id_barang, status_klaim, tanggal_klaim, tanggal_serah_terima
     FROM klaim WHERE nim = $1 AND id_barang = $2 ORDER BY id_klaim DESC LIMIT 1`,
    [req.student.nim, id_barang],
  );
  res.json(rows[0] ?? null);
});

// Lost Items page: open lost reports of ALL students, so anyone who found one can report it.
// PRIVACY: never the reporter's name, NIM, email, phone or kontak_wa. Only the item fields,
// plus "mine" (computed here) so a student can recognise their own report.
router.get('/lost-items', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length > 100) throw new HttpError(400, 'Search text is too long (max 100 characters).');
  const kategori = req.query.id_kategori ? toId(req.query.id_kategori, 'id_kategori') : null;
  const { rows } = await query(
    `SELECT l.id_laporan_hilang, l.nama_barang, l.id_kategori, k.nama_kategori, l.tanggal_kehilangan,
            l.lokasi_kehilangan, l.deskripsi, l.foto, l.dibuat_pada, (l.nim = $3) AS mine
     FROM laporan_kehilangan l JOIN kategori_barang k ON k.id_kategori = l.id_kategori
     WHERE l.status_laporan = 'dicari'
       AND ($1 = '' OR l.nama_barang ILIKE '%' || $1 || '%')
       AND ($2::int IS NULL OR l.id_kategori = $2)
     ORDER BY l.dibuat_pada DESC, l.id_laporan_hilang DESC
     LIMIT 500`,
    [escapeLike(q), kategori, req.student.nim],
  );
  res.json(rows);
});

// Shared history uses only item fields. Unverified finds and private claims stay off this feed.
router.get('/history', async (_req, res) => {
  const { rows } = await query(`
    SELECT 'Lost' AS type, id_laporan_hilang AS id, nama_barang, foto,
           tanggal_kehilangan AS tanggal, lokasi_kehilangan AS lokasi,
           status_laporan AS status, dibuat_pada
    FROM laporan_kehilangan
    UNION ALL
    SELECT 'Found', b.id_barang, b.nama_barang, ${FIRST_PHOTO},
           t.tanggal_ditemukan, t.lokasi_ditemukan, b.status_barang, t.dibuat_pada
    FROM barang b JOIN laporan_temuan t ON t.id_laporan_temuan = b.id_laporan_temuan
    WHERE t.status_laporan = 'diterima'
    ORDER BY dibuat_pada DESC, type, id DESC`);
  res.json(rows);
});

// Everything for My Status.
router.get('/me/status', async (req, res) => {
  const { nim } = req.student;
  const [claims, lost, found] = await Promise.all([
    query(
      `SELECT k.id_klaim, k.id_barang, k.status_klaim, k.tanggal_klaim, k.tanggal_serah_terima,
              k.bukti_kepemilikan, k.ciri_khusus, k.waktu_lokasi_hilang, ${PROOF_PHOTO_URL} AS bukti_foto_url,
              k.tanggal_klaim::text AS dibuat_pada, b.nama_barang, ${FIRST_PHOTO} AS foto
       FROM klaim k JOIN barang b ON b.id_barang = k.id_barang
       WHERE k.nim = $1 ORDER BY k.id_klaim DESC`,
      [nim],
    ),
    query(
      `SELECT l.id_laporan_hilang, l.id_barang, l.id_kategori, l.nama_barang, l.tanggal_kehilangan,
              l.lokasi_kehilangan, l.deskripsi, l.status_laporan, l.kontak_wa, l.dibuat_pada,
              COALESCE(l.foto, ${FIRST_PHOTO}) AS foto
       FROM laporan_kehilangan l LEFT JOIN barang b ON b.id_barang = l.id_barang
       WHERE l.nim = $1 ORDER BY l.dibuat_pada DESC`,
      [nim],
    ),
    query(
      `SELECT id_laporan_temuan, id_kategori, nama_barang, tanggal_ditemukan, lokasi_ditemukan, deskripsi,
              status_laporan, diserahkan_ke_sdc, foto, dibuat_pada
       FROM laporan_temuan WHERE nim = $1 ORDER BY dibuat_pada DESC`,
      [nim],
    ),
  ]);
  res.json({ claims: claims.rows, lostReports: lost.rows, foundReports: found.rows });
});

// ---------------------------------------------------------------------------
// Writes. The NIM always comes from the session cookie (req.student), never from the body:
// any nim/id_staff/status the client sends is ignored.
// ---------------------------------------------------------------------------

// Fields shared by lost and found reports.
function validateReport(body, dateLabel) {
  const v = new Validator(body);
  v.text('nama_barang', 'Item name', { min: 3, max: 100 });
  v.id('id_kategori', 'Category');
  v.pastDate('tanggal', dateLabel);
  v.text('lokasi', 'Location', { min: 3, max: 150 });
  v.text('deskripsi', 'Description', { min: 10, max: 1000 });
  v.phone('no_hp', 'Phone number');
  return v;
}

async function assertCategory(client, id_kategori) {
  const { rowCount } = await client.query(`SELECT 1 FROM kategori_barang WHERE id_kategori = $1`, [id_kategori]);
  if (!rowCount) throw new HttpError(400, 'Selected category does not exist.');
}

// A typed phone number updates the student's profile in the same transaction.
async function savePhone(client, nim, no_hp) {
  if (no_hp) await client.query(`UPDATE mahasiswa SET no_hp = $1 WHERE nim = $2`, [no_hp, nim]);
}

// Multipart form: text fields + optional photo "foto".
router.post('/me/lost-reports', photoUpload(), async (req, res) => {
  const v = validateReport(req.body, 'Date lost');
  v.bool('kontak_wa', 'Contact via WhatsApp');
  const d = v.done();
  if (d.kontak_wa && !d.no_hp && !req.student.no_hp) {
    throw Object.assign(new HttpError(400, 'Phone number is required to be contacted via WhatsApp.'), { fields: { no_hp: 'required' } });
  }
  const row = await withTransaction(async (c) => {
    await assertCategory(c, d.id_kategori);
    await savePhone(c, req.student.nim, d.no_hp);
    const { rows } = await c.query(
      `INSERT INTO laporan_kehilangan (nim, id_kategori, nama_barang, tanggal_kehilangan, lokasi_kehilangan, deskripsi, kontak_wa, foto)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id_laporan_hilang, id_barang, id_kategori, nama_barang, tanggal_kehilangan, lokasi_kehilangan,
                 deskripsi, status_laporan, kontak_wa, foto, dibuat_pada`,
      [req.student.nim, d.id_kategori, d.nama_barang, d.tanggal, d.lokasi, d.deskripsi, d.kontak_wa, req.photoUrl ?? null],
    );
    return rows[0];
  });
  res.status(201).json(row);
});

// Multipart form: text fields + required photo "foto" (the form requires one too).
router.post('/me/found-reports', photoUpload({ required: true }), async (req, res) => {
  const v = validateReport(req.body, 'Date found');
  v.bool('diserahkan_ke_sdc', 'Delivered to SDC');
  const d = v.done();
  const row = await withTransaction(async (c) => {
    await assertCategory(c, d.id_kategori);
    await savePhone(c, req.student.nim, d.no_hp);
    const { rows } = await c.query(
      `INSERT INTO laporan_temuan (nim, id_kategori, nama_barang, tanggal_ditemukan, lokasi_ditemukan, deskripsi, diserahkan_ke_sdc, foto)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id_laporan_temuan, id_kategori, nama_barang, tanggal_ditemukan, lokasi_ditemukan, deskripsi,
                 status_laporan, diserahkan_ke_sdc, foto, dibuat_pada`,
      [req.student.nim, d.id_kategori, d.nama_barang, d.tanggal, d.lokasi, d.deskripsi, d.diserahkan_ke_sdc, req.photoUrl ?? null],
    );
    return rows[0];
  });
  res.status(201).json(row);
});

const ACTIVE_CLAIM = ['diperiksa', 'disetujui'];

// Multipart form: text fields + optional proof photo "bukti_foto" (jpg/png/webp, max 5 MB).
// The photo is private (see uploads.js and routes/claims.js). A JSON body without a photo still works.
router.post('/me/claims', photoUpload({ field: 'bukti_foto', private: true }), async (req, res) => {
  const v = new Validator(req.body);
  v.id('id_barang', 'Item');
  v.text('ciri_khusus', 'Details only the owner would know', { min: 10, max: 1000 });
  v.text('waktu_lokasi_hilang', 'When and where it was lost', { min: 3, max: 200 });
  v.text('bukti_kepemilikan', 'Proof of ownership (description)', { min: 3, max: 1000 });
  const d = v.done();
  const { nim } = req.student;

  const row = await withTransaction(async (c) => {
    // Lock the item so two claims on it are checked one after the other.
    const { rows: items } = await c.query(
      `SELECT b.status_barang, lt.nim AS finder FROM barang b
       JOIN laporan_temuan lt ON lt.id_laporan_temuan = b.id_laporan_temuan
       WHERE b.id_barang = $1 FOR UPDATE OF b`,
      [d.id_barang],
    );
    if (!items[0]) throw new HttpError(404, 'Item not found.');
    if (items[0].status_barang !== 'tersimpan') throw new HttpError(409, 'This item can no longer be claimed.');
    if (items[0].finder === nim) throw new HttpError(409, 'You reported finding this item, so you cannot claim it.');
    const { rowCount } = await c.query(
      `SELECT 1 FROM klaim WHERE nim = $1 AND id_barang = $2 AND status_klaim = ANY($3)`,
      [nim, d.id_barang, ACTIVE_CLAIM],
    );
    if (rowCount) throw new HttpError(409, 'You already submitted a claim for this item.');
    const { rows } = await c.query(
      `INSERT INTO klaim AS k (nim, id_barang, bukti_kepemilikan, ciri_khusus, waktu_lokasi_hilang, bukti_foto)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id_klaim, id_barang, status_klaim, tanggal_klaim, tanggal_serah_terima,
                 bukti_kepemilikan, ciri_khusus, waktu_lokasi_hilang, ${PROOF_PHOTO_URL} AS bukti_foto_url`,
      [nim, d.id_barang, d.bukti_kepemilikan, d.ciri_khusus, d.waktu_lokasi_hilang, req.privatePhoto ?? null],
    );
    return rows[0];
  });
  res.status(201).json(row);
});

export default router;
