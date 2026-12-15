// Sessions: a signed JWT (HS256, 8 h) in an httpOnly cookie. The browser's JavaScript never
// sees the token. Identity on every student/staff route comes ONLY from this verified cookie.
import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config, sessionSecret } from './config.js';
import { query } from './db.js';
import { HttpError } from './http.js';

export const COOKIE = 'sdc_session';
const MAX_AGE_MS = 8 * 60 * 60 * 1000;

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: config.isProduction,
  path: '/',
});

// Short fingerprint of the current password hash. Changing the password changes it,
// which ends every session that was created with the old password.
const passwordVersion = (hash) => createHash('sha256').update(hash).digest('base64url').slice(0, 16);

// role: 'student' (id = NIM) or 'staff' (id = id_staff).
export function startSession(res, { role, id, password_hash }) {
  const token = jwt.sign({ role, pv: passwordVersion(password_hash) }, sessionSecret(),
    { algorithm: 'HS256', subject: String(id), expiresIn: Math.floor(MAX_AGE_MS / 1000) });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: MAX_AGE_MS });
}

export function endSession(res) {
  res.clearCookie(COOKIE, cookieOptions());
}

const STUDENT_SQL = `SELECT nim, nama_mahasiswa, email, no_hp, jenjang, kampus, fakultas, password_hash
                     FROM mahasiswa WHERE nim = $1`;
const STAFF_SQL = `SELECT id_staff, nama_staff, role, kampus, email, password_hash
                   FROM staff_sdc WHERE id_staff = $1`;

async function loadRow(role, id) {
  const { rows } = await query(role === 'staff' ? STAFF_SQL : STUDENT_SQL, [role === 'staff' ? Number(id) : String(id)]);
  return rows[0] ?? null;
}

function toAccount(role, row) {
  const { password_hash: _hidden, ...user } = row; // the hash never leaves the server
  return { role, user };
}

// { role, user } for an account just verified by login.
export async function accountById(role, id) {
  return toAccount(role, await loadRow(role, id));
}

// The logged-in account from the cookie: { role, user } or throws 401.
export async function currentAccount(req) {
  const token = req.cookies?.[COOKIE];
  if (!token) throw new HttpError(401, 'Please log in.');
  let claims;
  try {
    claims = jwt.verify(token, sessionSecret(), { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }
  if (claims.role !== 'staff' && claims.role !== 'student') throw new HttpError(401, 'Please log in.');
  const row = await loadRow(claims.role, claims.sub);
  // Account deleted, password removed or changed since login -> the session is no longer valid.
  if (!row?.password_hash || passwordVersion(row.password_hash) !== claims.pv) {
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }
  return toAccount(claims.role, row);
}

export async function requireStudent(req, res, next) {
  const account = await currentAccount(req).catch((err) => { endSession(res); throw err; });
  if (account.role !== 'student') throw new HttpError(403, 'This is only available to students.');
  req.student = account.user;
  next();
}

export async function requireStaff(req, res, next) {
  const account = await currentAccount(req).catch((err) => { endSession(res); throw err; });
  if (account.role !== 'staff') throw new HttpError(403, 'This is only available to SDC staff.');
  req.staff = account.user;
  next();
}
