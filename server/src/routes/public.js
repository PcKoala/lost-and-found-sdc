// Public, read-only data. NEVER select barang.deskripsi here: it holds the item's
// distinctive features, which are only for staff and claim verification.
import { Router } from 'express';
import { query } from '../db.js';
import { FIRST_PHOTO, HttpError, escapeLike, toId } from '../http.js';

const router = Router();

// The only item columns the public may see.
const PUBLIC_ITEM = `
  SELECT b.id_barang, b.nama_barang, b.id_kategori, k.nama_kategori, b.status_barang,
         lt.lokasi_ditemukan, lt.tanggal_ditemukan, ${FIRST_PHOTO} AS foto
  FROM barang b
  JOIN kategori_barang k ON k.id_kategori = b.id_kategori
  JOIN laporan_temuan lt ON lt.id_laporan_temuan = b.id_laporan_temuan`;

router.get('/categories', async (_req, res) => {
  const { rows } = await query(`SELECT id_kategori, nama_kategori FROM kategori_barang ORDER BY id_kategori`);
  res.json(rows);
});

// Items stored at SDC. ?q= searches the name, ?id_kategori= filters by category.
router.get('/items', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length > 100) throw new HttpError(400, 'Search text is too long (max 100 characters).');
  const kategori = req.query.id_kategori ? toId(req.query.id_kategori, 'id_kategori') : null;

  const { rows } = await query(
    `${PUBLIC_ITEM}
     WHERE b.status_barang = 'tersimpan'
       AND ($1 = '' OR b.nama_barang ILIKE '%' || $1 || '%')
       AND ($2::int IS NULL OR b.id_kategori = $2)
     ORDER BY lt.tanggal_ditemukan DESC NULLS LAST, b.id_barang DESC`,
    [escapeLike(q), kategori],
  );
  res.json(rows);
});

// One item in any status (Item Detail shows "Claimed"/"Collected" too).
router.get('/items/:id', async (req, res) => {
  const { rows } = await query(`${PUBLIC_ITEM} WHERE b.id_barang = $1`, [toId(req.params.id)]);
  if (!rows[0]) throw new HttpError(404, 'Item not found.');
  res.json(rows[0]);
});

export default router;
