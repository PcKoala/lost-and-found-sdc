// Photo uploads, stored on the server's disk. Two kinds:
//  - public photos (lost/found reports, items): server/uploads/, served at /uploads/<file>.
//    The database stores that URL (laporan_*.foto, later copied to foto_barang.nama_file).
//  - private photos (claim proof, klaim.bukti_foto): server/uploads-private/, which has NO static
//    route. The database stores only "<uuid>.<ext>"; the file is sent by GET /api/claims/:id/proof-photo,
//    which checks the session (staff, or the student who made the claim).
// Every file gets a random UUID name; the original file name is never stored.
// To move to Supabase Storage later, only savePhoto(), removePhoto() and privatePhotoPath() need to change.
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { HttpError } from './http.js';

export const UPLOAD_DIR = fileURLToPath(new URL('../uploads/', import.meta.url));
export const PRIVATE_UPLOAD_DIR = fileURLToPath(new URL('../uploads-private/', import.meta.url));
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
await mkdir(UPLOAD_DIR, { recursive: true });
await mkdir(PRIVATE_UPLOAD_DIR, { recursive: true });

const STORED_NAME = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

const parser = (field) => multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 20, fieldSize: 16 * 1024 },
}).single(field);

// The file's real type from its first bytes. The name and the browser's MIME type can lie.
function sniff(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length >= 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

// Returns what the database stores: "/uploads/<name>" (public) or "<name>" (private).
async function savePhoto(buffer, ext, isPrivate) {
  const name = `${randomUUID()}.${ext}`;
  await writeFile(join(isPrivate ? PRIVATE_UPLOAD_DIR : UPLOAD_DIR, name), buffer, { flag: 'wx' });
  return isPrivate ? name : `/uploads/${name}`;
}

async function removePhoto(stored, isPrivate) {
  const name = isPrivate ? stored : stored.replace(/^\/uploads\//, '');
  if (STORED_NAME.test(name)) await unlink(join(isPrivate ? PRIVATE_UPLOAD_DIR : UPLOAD_DIR, name)).catch(() => {});
}

// Disk path of a private photo from its stored name, or null if the name is not one we made.
export function privatePhotoPath(name) {
  return typeof name === 'string' && STORED_NAME.test(name) ? join(PRIVATE_UPLOAD_DIR, name) : null;
}

// Middleware for a multipart form with an optional/required photo in `field` (jpg, png or webp, max 5 MB).
// Sets req.photoUrl (public) or req.privatePhoto (private: the stored name). If the request then
// fails (any 4xx/5xx), the saved file is deleted again. A JSON body passes through untouched.
export function photoUpload({ required = false, field = 'foto', private: isPrivate = false } = {}) {
  const parse = parser(field);
  return async (req, res, next) => {
    try {
      await new Promise((resolve, reject) => parse(req, res, (err) => (err ? reject(err) : resolve())));
    } catch (err) {
      if (err.code === 'LIMIT_FILE_SIZE') throw Object.assign(new HttpError(400, 'Photo must be 5 MB or smaller.'), { fields: { [field]: 'size' } });
      if (err instanceof multer.MulterError) throw new HttpError(400, `Send one photo, in the "${field}" field.`);
      throw err;
    }
    if (!req.file) {
      if (required) throw Object.assign(new HttpError(400, 'Upload a photo of the item.'), { fields: { [field]: 'required' } });
      return next();
    }
    const ext = sniff(req.file.buffer);
    if (!ext) throw Object.assign(new HttpError(400, 'Photo must be a jpg, png or webp image.'), { fields: { [field]: 'type' } });
    const stored = await savePhoto(req.file.buffer, ext, isPrivate);
    if (isPrivate) req.privatePhoto = stored; else req.photoUrl = stored;
    // 'close' fires after every response, and also when the client disconnects mid-way.
    res.on('close', () => { if (!res.writableFinished || res.statusCode >= 400) removePhoto(stored, isPrivate); });
    next();
  };
}
