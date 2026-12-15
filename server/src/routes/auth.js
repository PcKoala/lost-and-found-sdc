// Login, logout and "who am I". There is no registration: accounts are created by scripts
// (npm run create-user, npm run seed). The table decides the role: mahasiswa = student
// (log in with NIM or email), staff_sdc = staff (log in with email).
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import { query } from '../db.js';
import { HttpError } from '../http.js';
import { accountById, currentAccount, endSession, startSession } from '../auth.js';
import { BCRYPT_COST } from '../passwords.js';
const INVALID = 'Invalid ID or password';

// Compared against when the account does not exist, so a wrong ID takes as long as a wrong password.
const DUMMY_HASH = await bcrypt.hash(randomBytes(16).toString('hex'), BCRYPT_COST);

const router = Router();

// 10 login attempts per IP per 15 minutes (successful ones count too).
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({ error: 'Too many login attempts. Try again in 15 minutes.' }),
});

// An email can belong to a student or a staff member; anything else is a student NIM.
// An email found in BOTH tables is refused (null): one login id must mean one account.
async function findAccount(identifier) {
  if (!identifier.includes('@')) {
    const { rows } = await query(`SELECT nim AS id, password_hash FROM mahasiswa WHERE nim = $1`, [identifier]);
    return rows[0] && { role: 'student', ...rows[0] };
  }
  const email = identifier.toLowerCase();
  const { rows } = await query(
    `SELECT 'staff' AS role, id_staff::text AS id, password_hash FROM staff_sdc WHERE lower(email) = $1
     UNION ALL
     SELECT 'student', nim, password_hash FROM mahasiswa WHERE lower(email) = $1`, [email]);
  if (rows.length !== 1) return null;
  const [row] = rows;
  return row.role === 'staff' ? { ...row, id: Number(row.id) } : row;
}

router.post('/login', loginLimiter, async (req, res) => {
  const { identifier, password } = req.body ?? {};
  // Shape checks only; the reply stays generic. Passwords are never logged or echoed.
  if (typeof identifier !== 'string' || typeof password !== 'string'
      || !identifier.trim() || identifier.length > 100 || !password || password.length > 200) {
    throw new HttpError(400, 'Enter your Student ID or email and your password.');
  }
  const account = await findAccount(identifier.trim());
  const ok = await bcrypt.compare(password, account?.password_hash ?? DUMMY_HASH);
  if (!account?.password_hash || !ok) throw new HttpError(401, INVALID);

  startSession(res, account);
  res.json(await accountById(account.role, account.id));
});

router.post('/logout', (_req, res) => {
  endSession(res);
  res.status(204).end();
});

// { role: 'student' | 'staff', user: {...profile} }, or 401.
router.get('/me', async (req, res) => {
  try {
    res.json(await currentAccount(req));
  } catch (err) {
    endSession(res);
    throw err;
  }
});

// Demo only (DEMO_MODE=true): who can log in, so testers know which IDs exist. Never passwords.
router.get('/demo-accounts', async (_req, res) => {
  if (!config.demoMode) throw new HttpError(404, 'Not found.');
  const { rows } = await query(`
    SELECT nim AS id, nama_mahasiswa AS name, 'student' AS role FROM mahasiswa WHERE password_hash IS NOT NULL
    UNION ALL
    SELECT email, nama_staff, 'staff' FROM staff_sdc WHERE password_hash IS NOT NULL
    ORDER BY role, id`);
  res.json(rows);
});

export default router;
