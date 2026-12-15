// Password hashing, shared by login and the account scripts.
import bcrypt from 'bcryptjs';

export const BCRYPT_COST = 12;

// Problem with a new password, or null if it is acceptable.
// bcrypt only uses the first 72 bytes, so longer passwords are refused instead of silently cut.
export function newPasswordProblem(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return 'Password must be at least 8 characters.';
  if (Buffer.byteLength(pw, 'utf8') > 72) return 'Password must be at most 72 bytes.';
  return null;
}

export const hashPassword = (pw) => bcrypt.hash(pw, BCRYPT_COST);

// Finds an account by login id: an email = staff_sdc, else a student with that email;
// anything without @ = mahasiswa NIM.
export async function findAccountForScript(client, identifier) {
  const id = identifier.trim();
  if (id.includes('@')) {
    const email = id.toLowerCase();
    const staff = await client.query(`SELECT id_staff AS id, nama_staff AS name FROM staff_sdc WHERE lower(email) = $1`, [email]);
    if (staff.rows[0]) return { role: 'staff', table: 'staff_sdc', key: 'id_staff', ...staff.rows[0] };
    const student = await client.query(`SELECT nim AS id, nama_mahasiswa AS name FROM mahasiswa WHERE lower(email) = $1`, [email]);
    return student.rows[0] && { role: 'student', table: 'mahasiswa', key: 'nim', ...student.rows[0] };
  }
  const { rows } = await client.query(`SELECT nim AS id, nama_mahasiswa AS name FROM mahasiswa WHERE nim = $1`, [id]);
  return rows[0] && { role: 'student', table: 'mahasiswa', key: 'nim', ...rows[0] };
}
