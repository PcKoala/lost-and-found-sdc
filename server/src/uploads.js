// Photo uploads, stored on the server's disk in server/uploads/ and served at /uploads/<file>.
// The database stores that URL (laporan_*.foto, later copied to foto_barang.nama_file).
// To move to Supabase Storage later, only savePhoto() and removePhoto() need to change.
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { HttpError } from './http.js';

export const UPLOAD_DIR = fileURLToPath(new URL('../uploads/', import.meta.url));
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
await mkdir(UPLOAD_DIR, { recursive: true });

const parse = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 20, fieldSize: 16 * 1024 },
}).single('foto');

// The file's real type from its first bytes. The name and the browser's MIME type can lie.
function sniff(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length >= 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

async function savePhoto(buffer, ext) {
  const name = `${randomUUID()}.${ext}`;
  await writeFile(join(UPLOAD_DIR, name), buffer, { flag: 'wx' });
  return `/uploads/${name}`;
}

async function removePhoto(url) {
  const name = url.replace(/^\/uploads\//, '');
  if (/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(name)) await unlink(join(UPLOAD_DIR, name)).catch(() => {});
}

// Middleware for a multipart form with an optional/required "foto" file (jpg, png or webp, max 5 MB).
// Sets req.photoUrl. If the request then fails (any 4xx/5xx), the saved file is deleted again.
export function photoUpload({ required = false } = {}) {
  return async (req, res, next) => {
    try {
      await new Promise((resolve, reject) => parse(req, res, (err) => (err ? reject(err) : resolve())));
    } catch (err) {
      if (err.code === 'LIMIT_FILE_SIZE') throw new HttpError(400, 'Photo must be 5 MB or smaller.');
      if (err instanceof multer.MulterError) throw new HttpError(400, 'Send one photo, in the "foto" field.');
      throw err;
    }
    if (!req.file) {
      if (required) throw Object.assign(new HttpError(400, 'Upload a photo of the item.'), { fields: { foto: 'required' } });
      return next();
    }
    const ext = sniff(req.file.buffer);
    if (!ext) throw Object.assign(new HttpError(400, 'Photo must be a jpg, png or webp image.'), { fields: { foto: 'type' } });
    req.photoUrl = await savePhoto(req.file.buffer, ext);
    // 'close' fires after every response, and also when the client disconnects mid-way.
    res.on('close', () => { if (!res.writableFinished || res.statusCode >= 400) removePhoto(req.photoUrl); });
    next();
  };
}
