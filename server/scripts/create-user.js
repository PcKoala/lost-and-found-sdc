// Creates one real account (there is no registration in the app).
//   npm run create-user
// Asks for the role, the login id (student NIM or staff email), the profile columns of that
// table and the password (hidden, asked twice). The table decides the role:
// mahasiswa = student, staff_sdc = staff. The password is never printed or logged.
import { pool, query } from '../src/db.js';
import { hashPassword, newPasswordProblem } from '../src/passwords.js';
import { ask, askHidden } from './lib/prompt.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Asks until the answer passes check(value) (returns an error message or null).
// optional: an empty answer is allowed and becomes null.
async function field(label, { max, optional = false, check, example } = {}) {
  const hint = [example && `e.g. ${example}`, optional && 'optional, Enter to skip'].filter(Boolean).join('; ');
  for (let tries = 0; tries < 5; tries++) {
    const value = (await ask(`${label}${hint ? ` (${hint})` : ''}: `)).trim();
    let problem = null;
    if (!value) problem = optional ? null : 'Required.';
    else if (max && value.length > max) problem = `At most ${max} characters.`;
    else if (check) problem = await check(value);
    if (!problem) return value || null;
    console.log(`  ${problem}`);
  }
  throw new Error('Too many invalid answers. Nothing was saved.');
}

const exists = async (sql, value) => (await query(sql, [value])).rowCount > 0;

// Students and staff both log in with their email, so an email may exist only once in total.
const emailTaken = (v) => exists(
  `SELECT 1 FROM mahasiswa WHERE lower(email) = $1 UNION ALL SELECT 1 FROM staff_sdc WHERE lower(email) = $1`,
  v.toLowerCase());

async function askStudent() {
  const nim = await field('NIM (Student ID, login id)', {
    max: 20, example: '2901234567',
    check: async (v) => (!/^[0-9]+$/.test(v) ? 'Digits only.'
      : await exists('SELECT 1 FROM mahasiswa WHERE nim = $1', v) ? 'A student with this NIM already exists.' : null),
  });
  const nama = await field('Full name', { max: 100 });
  const email = (await field('Email (also a login id)', {
    max: 100,
    check: async (v) => (!EMAIL.test(v) ? 'Not a valid email address.'
      : await emailTaken(v) ? 'This email is already used by another account.' : null),
  })).toLowerCase();
  const noHp = await field('Phone / WhatsApp', {
    max: 20, optional: true, example: '6281234567890',
    check: (v) => (/^\+?[0-9]{8,19}$/.test(v) ? null : 'Digits only (8-19), optionally starting with +.'),
  });
  const jenjang = await field('Program level (jenjang)', { max: 50, example: 'Undergraduate (Malang)' });
  const kampus = await field('Campus (kampus)', { max: 50, example: 'Binus Malang' });
  const fakultas = await field('Faculty (fakultas)', { max: 100, example: 'School of Computer Science' });
  return {
    role: 'student', login: nim, summary: { NIM: nim, Name: nama, Email: email, Phone: noHp ?? '-', 'Program level': jenjang, Campus: kampus, Faculty: fakultas },
    insert: (hash) => query(
      `INSERT INTO mahasiswa (nim, nama_mahasiswa, email, no_hp, jenjang, kampus, fakultas, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [nim, nama, email, noHp, jenjang, kampus, fakultas, hash]),
  };
}

async function askStaff() {
  const email = (await field('Email (login id)', {
    max: 100, example: 'name@binus.ac.id',
    check: async (v) => (!EMAIL.test(v) ? 'Not a valid email address.'
      : await emailTaken(v) ? 'This email is already used by another account.' : null),
  })).toLowerCase();
  const nama = await field('Full name', { max: 100 });
  const jabatan = await field('Job title (role column)', { max: 30, example: 'SDC Staff' });
  const kampus = await field('Campus (kampus)', { max: 50, example: 'BINUS Malang' });
  return {
    role: 'staff', login: email, summary: { Email: email, Name: nama, 'Job title': jabatan, Campus: kampus },
    insert: (hash) => query(
      `INSERT INTO staff_sdc (nama_staff, role, kampus, email, password_hash) VALUES ($1, $2, $3, $4, $5)`,
      [nama, jabatan, kampus, email, hash]),
  };
}

try {
  console.log('Create an account. Ctrl+C cancels; nothing is saved until the end.\n');
  const role = (await field('Role: student or staff', {
    check: (v) => (['student', 'staff'].includes(v.toLowerCase()) ? null : 'Type student or staff.'),
  })).toLowerCase();
  const account = role === 'student' ? await askStudent() : await askStaff();

  let password;
  for (let tries = 0; !password; tries++) {
    if (tries === 3) throw new Error('Too many attempts. Nothing was saved.');
    const pw = await askHidden('Password (min 8 characters, not shown): ');
    const problem = newPasswordProblem(pw);
    if (problem) { console.log(`  ${problem}`); continue; }
    if (pw !== await askHidden('Repeat the password: ')) { console.log('  The passwords do not match.'); continue; }
    password = pw;
  }

  console.log(`\nNew ${account.role} account:`);
  for (const [k, v] of Object.entries(account.summary)) console.log(`  ${k.padEnd(14)} ${v}`);
  const ok = (await ask('Save it? (yes/no): ')).trim().toLowerCase();
  if (ok !== 'yes' && ok !== 'y') {
    console.log('Cancelled. Nothing was saved.');
  } else {
    try {
      await account.insert(await hashPassword(password));
    } catch (err) {
      if (err.code === '23505') throw new Error('This account already exists (same id or email). Nothing was saved.');
      throw err;
    }
    console.log(`Saved. Log in at the app with: ${account.login}`);
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
