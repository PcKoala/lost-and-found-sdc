-- =====================================================================
-- Lost & Found SDC (BINUS) - 02_data.sql (DML: sample data)
-- Run after 01_schema.sql on an empty database.
-- All people are fictional (example.ac.id emails, 0800 phone numbers). No real data.
-- password_hash is NULL for every account (nobody can log in with this data).
-- Fixed ids keep the foreign keys readable; sequences are moved past them at the end.
-- Dates run from September to December 2026.
--
-- Story of the data (every status value appears at least once):
--   found report  menunggu: 10, 12   diterima: 1-9, 13, 14   ditolak: 11
--   item          tersimpan: 2, 5, 7, 8, 9, 10, 11   diklaim: 4, 6   diambil: 1, 3
--   lost report   dicari: 5, 6, 7, 8   cocok: 3, 4   selesai: 1, 2
--   claim         diperiksa: 5, 7   disetujui: 1, 2, 3, 6   ditolak: 4
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- Students (6)
-- ---------------------------------------------------------------------
INSERT INTO mahasiswa (nim, nama_mahasiswa, email, no_hp, jenjang, kampus, fakultas, password_hash) VALUES
  ('2700000101', 'Andi Pratama',     'andi.pratama@student.example.ac.id',     '0800-0000-0101', 'Undergraduate', 'Kemanggisan', 'School of Computer Science', NULL),
  ('2700000102', 'Bella Kurniawan',  'bella.kurniawan@student.example.ac.id',  '0800-0000-0102', 'Undergraduate', 'Alam Sutera', 'School of Design',           NULL),
  ('2700000103', 'Chandra Wijaya',   'chandra.wijaya@student.example.ac.id',   '0800-0000-0103', 'Undergraduate', 'Kemanggisan', 'BINUS Business School',      NULL),
  ('2700000104', 'Dina Maharani',    'dina.maharani@student.example.ac.id',    '0800-0000-0104', 'Undergraduate', 'Kemanggisan', 'Faculty of Humanities',      NULL),
  ('2700000105', 'Eko Saputra',      'eko.saputra@student.example.ac.id',      NULL,             'Undergraduate', 'Alam Sutera', 'Faculty of Engineering',     NULL),
  ('2700000106', 'Fitri Handayani',  'fitri.handayani@student.example.ac.id',  '0800-0000-0106', 'Master',        'Kemanggisan', 'BINUS Graduate Program',     NULL);

-- ---------------------------------------------------------------------
-- SDC staff (2)
-- ---------------------------------------------------------------------
INSERT INTO staff_sdc (id_staff, nama_staff, role, kampus, email, password_hash) VALUES
  (1, 'Rina Susanti',  'Coordinator', 'Kemanggisan', 'rina.susanti@sdc.example.ac.id', NULL),
  (2, 'Budi Hartono',  'Officer',     'Alam Sutera', 'budi.hartono@sdc.example.ac.id', NULL);

-- ---------------------------------------------------------------------
-- Categories (the 7 used by the app)
-- ---------------------------------------------------------------------
INSERT INTO kategori_barang (id_kategori, nama_kategori, deskripsi) VALUES
  (1, 'Accessories', 'Wallets, bags, watches, glasses'),
  (2, 'Supplies',    'Bottles, umbrellas, stationery'),
  (3, 'Electronics', 'Calculators, phones, chargers, earphones'),
  (4, 'Keys',        'House, motorcycle and car keys'),
  (5, 'Clothing',    'Jackets, hats, shoes'),
  (6, 'Documents',   'ID cards, student cards, books'),
  (7, 'Others',      NULL);

-- ---------------------------------------------------------------------
-- Found reports (14). id_staff is set once staff verify (diterima / ditolak).
-- ---------------------------------------------------------------------
INSERT INTO laporan_temuan (id_laporan_temuan, nim, id_staff, id_kategori, nama_barang, tanggal_ditemukan, lokasi_ditemukan,
                            deskripsi, status_laporan, diserahkan_ke_sdc, foto, dibuat_pada) VALUES
  ( 1, '2700000102', 1,    1, 'Black wallet',          '2026-09-08', 'Canteen, 1st floor',  'Black leather wallet found under a table',        'diterima', true,  'temuan-01.jpg', '2026-09-08 12:15+07'),
  ( 2, '2700000103', 2,    3, 'Wireless earphones',    '2026-09-15', 'Library, 2nd floor',  'White earphones in a charging case',              'diterima', true,  'temuan-02.jpg', '2026-09-15 16:40+07'),
  ( 3, '2700000104', 1,    2, 'Blue water bottle',     '2026-10-02', 'Classroom B402',      'Blue metal bottle left on a desk',                'diterima', true,  'temuan-03.jpg', '2026-10-02 10:05+07'),
  ( 4, '2700000105', 1,    4, 'Motorcycle key',        '2026-10-10', 'Parking, basement 1', 'Single key with a keychain',                      'diterima', true,  'temuan-04.jpg', '2026-10-10 18:20+07'),
  ( 5, '2700000106', 2,    5, 'Gray hoodie',           '2026-10-21', 'Auditorium',          'Gray hoodie left on a seat after an event',       'diterima', true,  'temuan-05.jpg', '2026-10-21 20:00+07'),
  ( 6, '2700000104', 1,    6, 'Student ID card',       '2026-11-04', 'Main lobby',          'Student card found near the turnstile',           'diterima', true,  'temuan-06.jpg', '2026-11-04 08:30+07'),
  ( 7, '2700000102', 2,    3, 'Scientific calculator', '2026-11-18', 'Lab 601',             'Calculator left after an exam',                   'diterima', true,  'temuan-07.jpg', '2026-11-18 15:10+07'),
  ( 8, '2700000103', 1,    2, 'Folding umbrella',      '2026-12-01', 'Main lobby',          'Black folding umbrella in the umbrella stand',    'diterima', true,  'temuan-08.jpg', '2026-12-01 17:45+07'),
  ( 9, '2700000104', 2,    7, 'Badminton racket',      '2026-12-05', 'Sports hall',         'Racket in a red cover',                           'diterima', true,  'temuan-09.jpg', '2026-12-05 19:30+07'),
  (10, '2700000105', NULL, 1, 'Silver watch',          '2026-12-12', 'Canteen, 2nd floor',  'Analog watch with a metal strap',                 'menunggu', false, 'temuan-10.jpg', '2026-12-12 13:00+07'),
  (11, '2700000106', 2,    7, 'Empty snack box',       '2026-11-25', 'Classroom A301',      'Empty plastic box, nothing inside',               'ditolak',  false, NULL,            '2026-11-25 11:00+07'),
  (12, '2700000101', NULL, 3, 'Phone charger',         '2026-12-14', 'Lab 602',             'USB-C charger still plugged into the wall',       'menunggu', true,  'temuan-12.jpg', '2026-12-14 09:20+07'),
  (13, '2700000103', 2,    3, 'Power bank',            '2026-12-06', 'Library, 1st floor',  'White power bank with a short cable',             'diterima', true,  'temuan-13.jpg', '2026-12-06 14:00+07'),
  (14, '2700000105', 1,    2, 'Pencil case',           '2026-11-10', 'Classroom A301',      'Black zipper pencil case with pens inside',       'diterima', true,  'temuan-14.jpg', '2026-11-10 16:30+07');

-- ---------------------------------------------------------------------
-- Items (11): one per accepted found report (Menjadi 1 : 1).
-- deskripsi holds the distinctive features used to verify claims.
-- ---------------------------------------------------------------------
INSERT INTO barang (id_barang, id_kategori, id_laporan_temuan, nama_barang, deskripsi, status_barang) VALUES
  (1, 1, 1, 'Black wallet',          'Scratch on the front, contains a transit card and a cinema ticket', 'diambil'),
  (2, 3, 2, 'Wireless earphones',    'Sticker of a star on the case, left earbud slightly cracked',     'tersimpan'),
  (3, 2, 3, 'Blue water bottle',     'Cat sticker near the cap, dent at the bottom',                    'diambil'),
  (4, 4, 4, 'Motorcycle key',        'Silver tag with an engraved word, red rubber cover',              'diklaim'),
  (5, 5, 5, 'Gray hoodie',           'Size L, pen stain on the left sleeve',                            'tersimpan'),
  (6, 6, 6, 'Student ID card',       'Card in a green lanyard with a keyring',                          'diklaim'),
  (7, 3, 7, 'Scientific calculator', 'Initials scratched on the back, battery cover taped',             'tersimpan'),
  (8, 2, 8, 'Folding umbrella',      'One broken rib, name tag inside the cover',                       'tersimpan'),
  (9, 7, 9, 'Badminton racket',      'Grip tape is purple, string broken near the top',                 'tersimpan'),
  (10, 3, 13, 'Power bank',          'Small dent on one corner, sticker of a flag on the back',          'tersimpan'),
  (11, 2, 14, 'Pencil case',         'Initials written inside the lid, one broken zipper pull',          'tersimpan');

-- ---------------------------------------------------------------------
-- Item photos (14): file names only.
-- ---------------------------------------------------------------------
INSERT INTO foto_barang (id_foto, id_barang, nama_file, keterangan) VALUES
  ( 1, 1, 'barang-01-front.jpg', 'Front'),
  ( 2, 1, 'barang-01-inside.jpg', 'Inside, cards blurred'),
  ( 3, 2, 'barang-02-case.jpg',  'Charging case'),
  ( 4, 3, 'barang-03.jpg',       NULL),
  ( 5, 4, 'barang-04.jpg',       NULL),
  ( 6, 5, 'barang-05-front.jpg', 'Front'),
  ( 7, 5, 'barang-05-back.jpg',  'Back'),
  ( 8, 6, 'barang-06.jpg',       'Photo side covered'),
  ( 9, 7, 'barang-07.jpg',       NULL),
  (10, 8, 'barang-08.jpg',       NULL),
  (11, 9, 'barang-09-cover.jpg', 'In its cover'),
  (12, 9, 'barang-09-grip.jpg',  'Grip'),
  (13, 10, 'barang-10.jpg',      NULL),
  (14, 11, 'barang-11.jpg',      'Open, contents visible');

-- ---------------------------------------------------------------------
-- Lost reports (8). id_barang is set when staff match the report with an item.
-- ---------------------------------------------------------------------
INSERT INTO laporan_kehilangan (id_laporan_hilang, nim, id_barang, id_kategori, nama_barang, tanggal_kehilangan, lokasi_kehilangan,
                                deskripsi, status_laporan, kontak_wa, foto, dibuat_pada) VALUES
  (1, '2700000101', 1,    1, 'Black wallet',       '2026-09-07', 'Canteen',             'Black leather wallet with a transit card',  'selesai', false, NULL,           '2026-09-07 19:00+07'),
  (2, '2700000106', 3,    2, 'Blue water bottle',  '2026-10-01', 'Classroom B402',      'Blue bottle with a cat sticker',            'selesai', true,  NULL,           '2026-10-01 21:10+07'),
  (3, '2700000103', 4,    4, 'Motorcycle key',     '2026-10-09', 'Parking, basement',   'Key with a silver tag',                     'cocok',   true,  NULL,           '2026-10-09 22:00+07'),
  (4, '2700000105', 7,    3, 'Calculator',         '2026-11-17', 'Lab 601',             'Casio calculator, initials on the back',    'cocok',   false, NULL,           '2026-11-17 20:30+07'),
  (5, '2700000102', NULL, 3, 'Earphones',          '2026-09-14', 'Library',             'White wireless earphones',                  'dicari',  true,  'hilang-05.jpg', '2026-09-14 18:00+07'),
  (6, '2700000104', NULL, 5, 'Black jacket',       '2026-10-25', 'Auditorium',          'Black jacket with a zipper pocket',         'dicari',  false, NULL,           '2026-10-25 21:45+07'),
  (7, '2700000101', NULL, 2, 'Umbrella',           '2026-11-29', 'Main lobby',          'Black folding umbrella',                    'dicari',  false, NULL,           '2026-11-29 17:00+07'),
  (8, '2700000106', NULL, 6, 'Lecture notebook',   '2026-12-10', 'Classroom A301',      'Blue notebook with course notes',           'dicari',  true,  'hilang-08.jpg', '2026-12-10 12:00+07');

-- ---------------------------------------------------------------------
-- Claims (7). id_staff is set once staff approve or reject.
-- tanggal_serah_terima is set when the owner collects the item.
-- ---------------------------------------------------------------------
-- bukti_foto: optional proof photo (stored file name in server/uploads-private/), NULL = none.
INSERT INTO klaim (id_klaim, nim, id_barang, id_staff, tanggal_klaim, bukti_kepemilikan, status_klaim, tanggal_serah_terima,
                   ciri_khusus, waktu_lokasi_hilang, bukti_foto) VALUES
  (1, '2700000101', 1, 1,    '2026-09-09', 'Photo of the wallet in my gallery',    'disetujui', '2026-09-10', 'Scratch on the front, transit card inside', '7 Sep, canteen at lunch',  'bukti-klaim-01.jpg'),
  (2, '2700000106', 3, 2,    '2026-10-03', 'Old photo with the bottle',            'disetujui', '2026-10-08', 'Cat sticker near the cap',                  '1 Oct, classroom B402',    NULL),
  (3, '2700000103', 4, 1,    '2026-10-12', 'Spare key with the same tag',          'disetujui', NULL,         'Silver engraved tag, red rubber cover',     '9 Oct, basement parking',  NULL),
  (4, '2700000104', 2, 2,    '2026-09-20', 'Receipt for a different brand',        'ditolak',   NULL,         'Black case',                                '18 Sep, library',          NULL),
  (5, '2700000105', 7, NULL, '2026-11-20', 'Photo of my exam desk with the calculator', 'diperiksa', NULL,    'Initials on the back',                      '17 Nov, lab 601',          'bukti-klaim-05.jpg'),
  (6, '2700000102', 6, 2,    '2026-11-06', 'Name and photo match the card',        'disetujui', NULL,         'Green lanyard with a keyring',              '4 Nov, main lobby',        NULL),
  (7, '2700000102', 2, NULL, '2026-12-04', 'Purchase receipt from the store app',  'diperiksa', NULL,         'Star sticker on the case',                  '3 Dec, library',           NULL);

-- ---------------------------------------------------------------------
-- Move the serial sequences past the fixed ids, so new rows get free ids.
-- ---------------------------------------------------------------------
SELECT setval(pg_get_serial_sequence('staff_sdc',          'id_staff'),          (SELECT max(id_staff)          FROM staff_sdc));
SELECT setval(pg_get_serial_sequence('kategori_barang',    'id_kategori'),       (SELECT max(id_kategori)       FROM kategori_barang));
SELECT setval(pg_get_serial_sequence('laporan_temuan',     'id_laporan_temuan'), (SELECT max(id_laporan_temuan) FROM laporan_temuan));
SELECT setval(pg_get_serial_sequence('barang',             'id_barang'),         (SELECT max(id_barang)         FROM barang));
SELECT setval(pg_get_serial_sequence('foto_barang',        'id_foto'),           (SELECT max(id_foto)           FROM foto_barang));
SELECT setval(pg_get_serial_sequence('laporan_kehilangan', 'id_laporan_hilang'), (SELECT max(id_laporan_hilang) FROM laporan_kehilangan));
SELECT setval(pg_get_serial_sequence('klaim',              'id_klaim'),          (SELECT max(id_klaim)          FROM klaim));

COMMIT;
