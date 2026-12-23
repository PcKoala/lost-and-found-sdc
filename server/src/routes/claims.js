// GET /api/claims/:id/proof-photo: the proof-of-ownership photo of one claim (klaim.bukti_foto).
// PRIVATE: only SDC staff and the student who submitted that claim may fetch it. The file lives in
// server/uploads-private/, which has no static route, so this is the only way to get it.
// Anyone else gets 404 (not 403), so the response does not reveal which claims have a photo.
import { Router } from 'express';
import { query } from '../db.js';
import { currentAccount, endSession } from '../auth.js';
import { HttpError, toId } from '../http.js';
import { privatePhotoPath } from '../uploads.js';

const router = Router();

router.get('/:id/proof-photo', async (req, res) => {
  const account = await currentAccount(req).catch((err) => { endSession(res); throw err; });
  const id = toId(req.params.id);
  const { rows } = await query(`SELECT nim, bukti_foto FROM klaim WHERE id_klaim = $1`, [id]);
  const claim = rows[0];
  const allowed = claim && (account.role === 'staff' || claim.nim === account.user.nim);
  const path = allowed ? privatePhotoPath(claim.bukti_foto) : null;
  if (!path) throw new HttpError(404, 'Photo not found.');
  res.set({
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  });
  // The extension (jpg/png/webp) was set from the file's checked content, so it gives the type.
  await new Promise((resolve, reject) => res.sendFile(path, { dotfiles: 'deny' }, (err) => {
    if (!err) return resolve();
    reject(err.code === 'ENOENT' ? new HttpError(404, 'Photo not found.') : err);
  }));
});

export default router;
