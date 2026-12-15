// Seeds sample data. Idempotent: every row has a fixed id and is upserted, so running it
// again resets the seed rows to these values and leaves rows created by the app alone.
// All people, ids, emails and phone numbers are fake (.example is a reserved domain).
// Photos point at the sample images the frontend serves from web/public/assets/.
//
// Passwords (never stored in this repo):
//  - DEMO_PASSWORD set (server/.env or the environment): every seeded account gets it.
//  - not set: each seeded account WITHOUT a password gets a random one, printed once below.
//    Accounts that already have a password keep it, so re-running never locks anyone out.
//
// npm run seed -- --accounts-only : only the demo students and staff (and the categories);
// no reports, items, photos or claims.
import { randomBytes } from 'node:crypto';
import { pool, withTransaction } from '../src/db.js';
import { hashPassword, newPasswordProblem } from '../src/passwords.js';

const mahasiswa = [
  ['2900000001', 'Rina Kusuma', 'rina.kusuma@binus.example', null, 'Undergraduate (Malang)', 'Binus Malang', 'School of Computer Science'],
  ['2900000002', 'Budi Santoso', 'budi.santoso@binus.example', '628000000002', 'Undergraduate (Malang)', 'Binus Malang', 'School of Design'],
  ['2900000003', 'Dewi Lestari', 'dewi.lestari@binus.example', '628000000003', 'Undergraduate (Malang)', 'Binus Malang', 'School of Business Management'],
  ['2900000004', 'Fajar Nugroho', 'fajar.nugroho@binus.example', '628000000004', 'Undergraduate (Malang)', 'Binus Malang', 'School of Computer Science'],
];

// id, name, role, campus, login email (lowercase)
const staff_sdc = [
  [1, 'Andi Pratama', 'SDC Staff', 'BINUS Malang', 'andi.pratama@binus.example'],
  [2, 'Sari Wulandari', 'SDC Coordinator', 'BINUS Malang', 'sari.wulandari@binus.example'],
];

const kategori_barang = [
  [1, 'Accessories', 'Wallets, bags, watches, glasses'],
  [2, 'Supplies', 'Bottles, umbrellas, stationery'],
  [3, 'Electronics', 'Calculators, phones, chargers, earphones'],
  [4, 'Keys', 'House, motorcycle and car keys'],
  [5, 'Clothing', 'Jackets, hats, shoes'],
  [6, 'Documents', 'ID cards, student cards, books'],
  [7, 'Others', null],
];

// id, nim, id_staff, id_kategori, nama, tanggal, lokasi, deskripsi, status, diserahkan, foto, dibuat_pada
const laporan_temuan = [
  [1, '2900000002', 1, 1, 'Black wallet', '2026-12-05', 'Canteen', 'Small scratch on the front, contains a KRL card and a cinema ticket', 'diterima', true, '/assets/item-0.jpg', '2026-12-05T10:00:00+07'],
  [2, '2900000003', 1, 2, 'Blue water bottle', '2026-11-20', 'Library', 'Cat sticker near the cap, dent at the bottom', 'diterima', true, '/assets/item-1.jpg', '2026-11-20T13:00:00+07'],
  [3, '2900000002', 2, 2, 'Folding umbrella', '2026-12-08', 'Lobby', 'Gray, one broken rib, name tag inside the cover', 'diterima', true, '/assets/item-3.jpg', '2026-12-08T08:30:00+07'],
  [4, '2900000004', 2, 4, 'Motorcycle key', '2026-12-09', 'Parking lot', 'Honda key with a small silver tag engraved "NOMBRE"', 'diterima', true, '/assets/item-4.jpg', '2026-12-09T17:10:00+07'],
  [5, '2900000003', 1, 5, 'Gray jacket', '2026-12-10', 'Auditorium', 'Size L, pen stain on the left sleeve', 'diterima', true, '/assets/item-5.jpg', '2026-12-10T15:45:00+07'],
  [6, '2900000003', null, 3, 'Calculator', '2026-12-12', 'Classroom B402', 'Casio fx-991, initials scratched on the back', 'menunggu', false, '/assets/item-2.jpg', '2026-12-12T11:20:00+07'],
];

// id, id_kategori, id_laporan_temuan, nama, deskripsi (distinctive features), status
const barang = [
  [1, 1, 1, 'Black wallet', 'Small scratch on the front, contains a KRL card and a cinema ticket', 'tersimpan'],
  [2, 2, 2, 'Blue water bottle', 'Cat sticker near the cap, dent at the bottom', 'diambil'],
  [3, 2, 3, 'Folding umbrella', 'Gray, one broken rib, name tag inside the cover', 'tersimpan'],
  [4, 4, 4, 'Motorcycle key', 'Honda key with a small silver tag engraved "NOMBRE"', 'tersimpan'],
  [5, 5, 5, 'Gray jacket', 'Size L, pen stain on the left sleeve', 'tersimpan'],
];

const foto_barang = [
  [1, 1, '/assets/item-0.jpg'],
  [2, 2, '/assets/item-1.jpg'],
  [3, 3, '/assets/item-3.jpg'],
  [4, 4, '/assets/item-4.jpg'],
  [5, 5, '/assets/item-5.jpg'],
];

// id, nim, id_barang, id_kategori, nama, tanggal, lokasi, deskripsi, status, kontak_wa, foto, dibuat_pada
const laporan_kehilangan = [
  [1, '2900000001', null, 3, 'Calculator', '2026-12-11', 'Classroom B402', 'Casio fx-991, my initials R.K. scratched on the back', 'dicari', false, '/assets/item-2.jpg', '2026-12-11T19:00:00+07'],
  [2, '2900000001', 2, 2, 'Blue water bottle', '2026-11-19', 'Library, 3rd floor', 'Blue bottle with a cat sticker', 'selesai', false, null, '2026-11-19T16:00:00+07'],
  [3, '2900000003', null, 4, 'Motorcycle key', '2026-12-09', 'Parking lot, basement', 'Honda key, silver tag with a word engraved on it', 'dicari', true, null, '2026-12-09T18:30:00+07'],
];

// id, nim, id_barang, id_staff, tanggal_klaim, bukti, status, serah_terima, ciri_khusus, waktu_lokasi_hilang
const klaim = [
  [1, '2900000001', 1, null, '2026-12-12', 'Photo of the wallet from my phone gallery', 'diperiksa', null, 'Scratch on the front, KRL card and a cinema ticket inside', '4 Dec, canteen 1st floor'],
  [2, '2900000001', 2, 1, '2026-11-21', 'Old photo with the bottle', 'disetujui', '2026-11-22', 'Cat sticker near the cap', '19 Nov, library 3rd floor'],
];

// Builds "INSERT ... VALUES ($1..) ON CONFLICT (pk) DO UPDATE SET every other column".
async function upsert(client, table, pk, columns, rows) {
  const updates = columns.filter((c) => c !== pk).map((c) => `${c} = EXCLUDED.${c}`).join(', ');
  const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
  const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})
               ON CONFLICT (${pk}) DO UPDATE SET ${updates}`;
  for (const row of rows) await client.query(sql, row);
}

// Move each serial past the seeded ids so app inserts never collide with them.
async function syncSequence(client, table, pk) {
  await client.query(
    `SELECT setval(pg_get_serial_sequence($1, $2), GREATEST((SELECT MAX(${pk}) FROM ${table}), 1))`,
    [table, pk],
  );
}

const demoPassword = process.env.DEMO_PASSWORD || null;
if (demoPassword && newPasswordProblem(demoPassword)) {
  console.error(`DEMO_PASSWORD: ${newPasswordProblem(demoPassword)}`);
  process.exit(1);
}

// Gives seeded accounts a password (see the top of this file). Returns the random ones to print.
async function seedPasswords(c) {
  const accounts = [
    ...mahasiswa.map(([nim, name]) => ({ table: 'mahasiswa', key: 'nim', id: nim, login: nim, name })),
    ...staff_sdc.map(([id, name, , , email]) => ({ table: 'staff_sdc', key: 'id_staff', id, login: email, name })),
  ];
  const generated = [];
  for (const a of accounts) {
    if (demoPassword) {
      await c.query(`UPDATE ${a.table} SET password_hash = $1 WHERE ${a.key} = $2`, [await hashPassword(demoPassword), a.id]);
      continue;
    }
    const pw = randomBytes(9).toString('base64url'); // 12 characters
    const { rowCount } = await c.query(
      `UPDATE ${a.table} SET password_hash = $1 WHERE ${a.key} = $2 AND password_hash IS NULL`,
      [await hashPassword(pw), a.id],
    );
    if (rowCount) generated.push({ login: a.login, name: a.name, password: pw });
  }
  return generated;
}

const accountsOnly = process.argv.includes('--accounts-only');

try {
  const generated = await withTransaction(async (c) => {
    await upsert(c, 'mahasiswa', 'nim', ['nim', 'nama_mahasiswa', 'email', 'no_hp', 'jenjang', 'kampus', 'fakultas'], mahasiswa);
    await upsert(c, 'staff_sdc', 'id_staff', ['id_staff', 'nama_staff', 'role', 'kampus', 'email'], staff_sdc);
    await upsert(c, 'kategori_barang', 'id_kategori', ['id_kategori', 'nama_kategori', 'deskripsi'], kategori_barang);
    if (accountsOnly) {
      await syncSequence(c, 'staff_sdc', 'id_staff');
      await syncSequence(c, 'kategori_barang', 'id_kategori');
      return seedPasswords(c);
    }
    await upsert(c, 'laporan_temuan', 'id_laporan_temuan', ['id_laporan_temuan', 'nim', 'id_staff', 'id_kategori', 'nama_barang',
      'tanggal_ditemukan', 'lokasi_ditemukan', 'deskripsi', 'status_laporan', 'diserahkan_ke_sdc', 'foto', 'dibuat_pada'], laporan_temuan);
    await upsert(c, 'barang', 'id_barang', ['id_barang', 'id_kategori', 'id_laporan_temuan', 'nama_barang', 'deskripsi', 'status_barang'], barang);
    await upsert(c, 'foto_barang', 'id_foto', ['id_foto', 'id_barang', 'nama_file'], foto_barang);
    await upsert(c, 'laporan_kehilangan', 'id_laporan_hilang', ['id_laporan_hilang', 'nim', 'id_barang', 'id_kategori', 'nama_barang',
      'tanggal_kehilangan', 'lokasi_kehilangan', 'deskripsi', 'status_laporan', 'kontak_wa', 'foto', 'dibuat_pada'], laporan_kehilangan);
    await upsert(c, 'klaim', 'id_klaim', ['id_klaim', 'nim', 'id_barang', 'id_staff', 'tanggal_klaim', 'bukti_kepemilikan',
      'status_klaim', 'tanggal_serah_terima', 'ciri_khusus', 'waktu_lokasi_hilang'], klaim);

    for (const [t, pk] of [['staff_sdc', 'id_staff'], ['kategori_barang', 'id_kategori'], ['laporan_temuan', 'id_laporan_temuan'],
      ['barang', 'id_barang'], ['foto_barang', 'id_foto'], ['laporan_kehilangan', 'id_laporan_hilang'], ['klaim', 'id_klaim']]) {
      await syncSequence(c, t, pk);
    }
    return seedPasswords(c);
  });

  const { rows } = await pool.query(`
    SELECT 'mahasiswa' AS table_name, count(*)::int AS rows FROM mahasiswa
    UNION ALL SELECT 'staff_sdc', count(*)::int FROM staff_sdc
    UNION ALL SELECT 'kategori_barang', count(*)::int FROM kategori_barang
    UNION ALL SELECT 'laporan_temuan', count(*)::int FROM laporan_temuan
    UNION ALL SELECT 'barang', count(*)::int FROM barang
    UNION ALL SELECT 'foto_barang', count(*)::int FROM foto_barang
    UNION ALL SELECT 'laporan_kehilangan', count(*)::int FROM laporan_kehilangan
    UNION ALL SELECT 'klaim', count(*)::int FROM klaim`);
  console.log(accountsOnly ? 'Demo accounts applied (no reports, items or claims).' : 'Seed applied.');
  console.table(rows);
  if (demoPassword) {
    console.log('All seeded accounts use DEMO_PASSWORD.');
  } else if (generated.length) {
    console.log('\nNew passwords (shown ONLY now, store them safely; change one with "npm run set-password -- <id>"):');
    console.table(generated);
  } else {
    console.log('Seeded accounts already had passwords; none were changed.');
  }
} catch (err) {
  console.error(`Seed failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
