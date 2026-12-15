// Sets (or resets) the password of one account. There is no self-registration.
//   npm run set-password -- 2900000001                    (student, by NIM)
//   npm run set-password -- andi.pratama@binus.example    (staff, by email)
// Asks twice for the password without showing it. When stdin is not a terminal (piped),
// it reads one line instead, for automation. The password is never printed or logged.
import { pool, query } from '../src/db.js';
import { findAccountForScript, hashPassword, newPasswordProblem } from '../src/passwords.js';
import { askHidden } from './lib/prompt.js';

const identifier = process.argv[2];
if (!identifier) {
  console.error('Usage: npm run set-password -- <student NIM or staff email>');
  process.exit(1);
}

try {
  const account = await findAccountForScript({ query }, identifier);
  if (!account) throw new Error(`No student with NIM or staff with email "${identifier}".`);
  console.log(`Setting the password for ${account.name} (${account.role}).`);
  const pw = await askHidden('New password (min 8 characters): ');
  const problem = newPasswordProblem(pw);
  if (problem) throw new Error(problem);
  if (pw !== await askHidden('Repeat the password: ')) throw new Error('The passwords do not match.');
  await query(`UPDATE ${account.table} SET password_hash = $1 WHERE ${account.key} = $2`, [await hashPassword(pw), account.id]);
  console.log('Password saved. Any open session of this account has been logged out.');
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
