// Small helpers shared by the routes.

// Throw this from a handler to send { error: message } with the given status.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Express 5 forwards rejected promises to the error handler, so handlers can be plain async functions.

// Parse a positive integer id from a path or query value, or throw 400.
export function toId(value, name = 'id') {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n <= 0 || String(value).trim() !== String(n)) {
    throw new HttpError(400, `${name} must be a positive whole number.`);
  }
  return n;
}

// Escape % _ and \ so user text is matched literally inside ILIKE '%...%'.
export const escapeLike = (s) => s.replace(/[\\%_]/g, '\\$&');

// SQL fragment: the first photo of barang b, or NULL.
export const FIRST_PHOTO = `(SELECT f.nama_file FROM foto_barang f WHERE f.id_barang = b.id_barang ORDER BY f.id_foto LIMIT 1)`;

// SQL fragment: the protected URL of claim k's proof photo, or NULL. The stored file name
// (k.bukti_foto) never leaves the server. Use only in staff routes and the claimant's own claims.
export const PROOF_PHOTO_URL = `CASE WHEN k.bukti_foto IS NULL THEN NULL
  ELSE '/api/claims/' || k.id_klaim || '/proof-photo' END`;
