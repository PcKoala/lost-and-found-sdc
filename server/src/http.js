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
