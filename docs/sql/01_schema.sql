-- =====================================================================
-- Lost & Found SDC (BINUS) - 01_schema.sql (DDL)
-- Plain PostgreSQL. Run on an EMPTY database, in this order:
--   01_schema.sql -> 02_data.sql -> 03_queries.sql   (04_optional_rls.sql is optional)
-- Matches the live database: 8 tables, same columns, types, keys, CHECKs and DEFAULTs.
-- Tables are created in dependency order (parents before children).
-- Foreign key comments name the relationship in the Chen ERD (docs/ERD_SDC_revisi.png).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. mahasiswa (student). A student logs in with NIM or email.
-- ---------------------------------------------------------------------
CREATE TABLE mahasiswa (
  nim             varchar(20)  PRIMARY KEY,
  nama_mahasiswa  varchar(100) NOT NULL,
  email           varchar(100) NOT NULL UNIQUE,
  no_hp           varchar(20),
  jenjang         varchar(50),
  kampus          varchar(50),
  fakultas        varchar(100),
  password_hash   varchar(100)          -- bcrypt hash; NULL = cannot log in yet
);

-- ---------------------------------------------------------------------
-- 2. staff_sdc (SDC staff). Staff log in with email.
-- ---------------------------------------------------------------------
CREATE TABLE staff_sdc (
  id_staff       serial       PRIMARY KEY,
  nama_staff     varchar(100) NOT NULL,
  role           varchar(30)  NOT NULL,
  kampus         varchar(50),
  email          varchar(100) NOT NULL UNIQUE,
  password_hash  varchar(100)           -- bcrypt hash; NULL = cannot log in yet
);

-- ---------------------------------------------------------------------
-- 3. kategori_barang (item category)
-- ---------------------------------------------------------------------
CREATE TABLE kategori_barang (
  id_kategori    serial      PRIMARY KEY,
  nama_kategori  varchar(50) NOT NULL,
  deskripsi      text
);

-- ---------------------------------------------------------------------
-- 4. laporan_temuan (found report, submitted by a student)
-- ---------------------------------------------------------------------
CREATE TABLE laporan_temuan (
  id_laporan_temuan  serial       PRIMARY KEY,
  nim                varchar(20)  NOT NULL
                     REFERENCES mahasiswa (nim),                  -- ERD "Menemukan": Mahasiswa 1 : N Laporan_Temuan
  id_staff           int
                     REFERENCES staff_sdc (id_staff),             -- ERD "Verifikasi": Staff_SDC 1 : N Laporan_Temuan (NULL until verified)
  id_kategori        int          NOT NULL
                     REFERENCES kategori_barang (id_kategori),    -- Kategori_Barang 1 : N Laporan_Temuan (added to ERD in revision)
  nama_barang        varchar(100) NOT NULL,
  tanggal_ditemukan  date,
  lokasi_ditemukan   varchar(150),
  deskripsi          text,
  status_laporan     varchar(20)  NOT NULL DEFAULT 'menunggu'
                     CHECK (status_laporan IN ('menunggu', 'diterima', 'ditolak')),
  diserahkan_ke_sdc  boolean      NOT NULL DEFAULT false,
  foto               varchar(255),
  dibuat_pada        timestamptz  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 5. barang (item stored by SDC, created when a found report is accepted)
-- ---------------------------------------------------------------------
CREATE TABLE barang (
  id_barang          serial       PRIMARY KEY,
  id_kategori        int          NOT NULL
                     REFERENCES kategori_barang (id_kategori),    -- ERD "Memiliki": Kategori_Barang 1 : N Barang
  id_laporan_temuan  int          NOT NULL UNIQUE
                     REFERENCES laporan_temuan (id_laporan_temuan), -- ERD "Menjadi": Laporan_Temuan 1 : 1 Barang (UNIQUE makes it 1:1)
  nama_barang        varchar(100) NOT NULL,
  deskripsi          text,                                       -- distinctive features: staff / claim verification only
  status_barang      varchar(20)  NOT NULL DEFAULT 'tersimpan'
                     CHECK (status_barang IN ('tersimpan', 'diklaim', 'diambil'))
);

-- ---------------------------------------------------------------------
-- 6. laporan_kehilangan (lost report, submitted by a student)
-- ---------------------------------------------------------------------
CREATE TABLE laporan_kehilangan (
  id_laporan_hilang   serial       PRIMARY KEY,
  nim                 varchar(20)  NOT NULL
                      REFERENCES mahasiswa (nim),                 -- ERD "Melaporkan": Mahasiswa 1 : N Laporan_Kehilangan
  id_barang           int          UNIQUE
                      REFERENCES barang (id_barang),              -- ERD "Dicocokkan": Laporan_Kehilangan 1 : 1 Barang (NULL until matched)
  id_kategori         int          NOT NULL
                      REFERENCES kategori_barang (id_kategori),   -- Kategori_Barang 1 : N Laporan_Kehilangan (added to ERD in revision)
  nama_barang         varchar(100) NOT NULL,
  tanggal_kehilangan  date,
  lokasi_kehilangan   varchar(150),
  deskripsi           text,
  status_laporan      varchar(20)  NOT NULL DEFAULT 'dicari'
                      CHECK (status_laporan IN ('dicari', 'cocok', 'selesai')),
  kontak_wa           boolean      NOT NULL DEFAULT false,
  foto                varchar(255),
  dibuat_pada         timestamptz  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 7. foto_barang (photos of a stored item)
-- ---------------------------------------------------------------------
CREATE TABLE foto_barang (
  id_foto     serial       PRIMARY KEY,
  id_barang   int          NOT NULL
              REFERENCES barang (id_barang) ON DELETE CASCADE,   -- ERD "Punya": Barang 1 : N Foto_Barang
  nama_file   varchar(255) NOT NULL,
  keterangan  text,
  CONSTRAINT foto_barang_id_barang_nama_file_key
    UNIQUE (id_barang, nama_file)                                 -- the same file is stored at most once per item
);

-- ---------------------------------------------------------------------
-- 8. klaim (claim on a stored item)
-- ---------------------------------------------------------------------
CREATE TABLE klaim (
  id_klaim              serial      PRIMARY KEY,
  nim                   varchar(20) NOT NULL
                        REFERENCES mahasiswa (nim),               -- ERD "Mengajukan": Mahasiswa 1 : N Klaim
  id_barang             int         NOT NULL
                        REFERENCES barang (id_barang),            -- ERD "Diklaim": Barang 1 : N Klaim
  id_staff              int
                        REFERENCES staff_sdc (id_staff),          -- ERD "Memproses": Staff_SDC 1 : N Klaim (NULL until processed)
  tanggal_klaim         date        NOT NULL DEFAULT current_date,
  bukti_kepemilikan     text,
  status_klaim          varchar(20) NOT NULL DEFAULT 'diperiksa'
                        CHECK (status_klaim IN ('diperiksa', 'disetujui', 'ditolak')),
  tanggal_serah_terima  date,
  ciri_khusus           text,                                    -- staff-only
  waktu_lokasi_hilang   text,                                    -- staff-only
  bukti_foto            varchar(255)                             -- optional proof photo: stored file name (uuid.ext), NULL = none; staff + claimant only
);

CREATE TABLE IF NOT EXISTS pesan_laporan (
  id_pesan serial PRIMARY KEY,
  id_laporan_hilang int NOT NULL REFERENCES laporan_kehilangan(id_laporan_hilang) ON DELETE CASCADE,
  id_staff int REFERENCES staff_sdc(id_staff), -- NULL means the reporter replied
  isi text NOT NULL CHECK (length(trim(isi)) BETWEEN 1 AND 1000),
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS pesan_per_laporan ON pesan_laporan(id_laporan_hilang, id_pesan);
ALTER TABLE pesan_laporan ENABLE ROW LEVEL SECURITY;
