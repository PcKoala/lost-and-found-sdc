-- PostgreSQL schema for Lost & Found SDC.
-- Source of truth: docs/ERD_SDC_revisi.png (Chen ERD).
-- Relationship names in comments match the ERD. Columns marked "not in ERD" were added
-- because a screen or form needs them; relationships marked "not in ERD (yet)" were
-- approved and still have to be drawn in the ERD.

CREATE TABLE mahasiswa (
  nim varchar(20) PRIMARY KEY,
  nama_mahasiswa varchar(100) NOT NULL,
  email varchar(100) NOT NULL UNIQUE,
  no_hp varchar(20),
  jenjang varchar(50),                                   -- not in ERD: sidebar
  kampus varchar(50),                                    -- not in ERD: read-only "Campus Area" on forms
  fakultas varchar(100),                                 -- not in ERD: read-only "Faculty" on forms
  password_hash varchar(100)                             -- not in ERD: bcrypt hash for login (NULL = cannot log in yet)
);

CREATE TABLE staff_sdc (
  id_staff serial PRIMARY KEY,
  nama_staff varchar(100) NOT NULL,
  role varchar(30) NOT NULL,
  kampus varchar(50),                                    -- not in ERD: sidebar
  email varchar(100) NOT NULL UNIQUE,                    -- not in ERD: staff login id (stored lowercase)
  password_hash varchar(100)                             -- not in ERD: bcrypt hash for login (NULL = cannot log in yet)
);

CREATE TABLE kategori_barang (
  id_kategori serial PRIMARY KEY,
  nama_kategori varchar(50) NOT NULL,
  deskripsi text
);

CREATE TABLE laporan_temuan (
  id_laporan_temuan serial PRIMARY KEY,
  nim varchar(20) NOT NULL REFERENCES mahasiswa(nim),            -- Menemukan (Mahasiswa 1 : n)
  id_staff int REFERENCES staff_sdc(id_staff),                    -- Verifikasi (Staff_SDC 1 : n), set when staff verify
  id_kategori int NOT NULL REFERENCES kategori_barang(id_kategori), -- not in ERD (yet): Kategori_Barang 1 : n Laporan_Temuan
  nama_barang varchar(100) NOT NULL,
  tanggal_ditemukan date,
  lokasi_ditemukan varchar(150),
  deskripsi text,
  status_laporan varchar(20) NOT NULL DEFAULT 'menunggu'
    CHECK (status_laporan IN ('menunggu', 'diterima', 'ditolak')),
  diserahkan_ke_sdc boolean NOT NULL DEFAULT false,       -- not in ERD: "already handed to SDC" checkbox
  foto varchar(255),                                      -- not in ERD: photo before a barang exists
  dibuat_pada timestamptz NOT NULL DEFAULT now()          -- not in ERD: My Status timeline
);

CREATE TABLE barang (
  id_barang serial PRIMARY KEY,
  id_kategori int NOT NULL REFERENCES kategori_barang(id_kategori),                    -- Memiliki (Kategori_Barang 1 : n)
  id_laporan_temuan int NOT NULL UNIQUE REFERENCES laporan_temuan(id_laporan_temuan), -- Menjadi (1 : 1)
  nama_barang varchar(100) NOT NULL,
  deskripsi text,                                         -- distinctive features: staff / claim verification only
  status_barang varchar(20) NOT NULL DEFAULT 'tersimpan'
    CHECK (status_barang IN ('tersimpan', 'diklaim', 'diambil'))
);

CREATE TABLE laporan_kehilangan (
  id_laporan_hilang serial PRIMARY KEY,
  nim varchar(20) NOT NULL REFERENCES mahasiswa(nim),             -- Melaporkan (Mahasiswa 1 : n)
  id_barang int UNIQUE REFERENCES barang(id_barang),              -- Dicocokkan (1 : 1), set when matched
  id_kategori int NOT NULL REFERENCES kategori_barang(id_kategori), -- not in ERD (yet): Kategori_Barang 1 : n Laporan_Kehilangan
  nama_barang varchar(100) NOT NULL,
  tanggal_kehilangan date,
  lokasi_kehilangan varchar(150),
  deskripsi text,
  status_laporan varchar(20) NOT NULL DEFAULT 'dicari'
    CHECK (status_laporan IN ('dicari', 'cocok', 'selesai')),
  kontak_wa boolean NOT NULL DEFAULT false,               -- not in ERD: "contact me via WhatsApp" checkbox
  foto varchar(255),                                      -- not in ERD: optional photo on the lost form
  dibuat_pada timestamptz NOT NULL DEFAULT now()          -- not in ERD: My Status timeline
);

CREATE TABLE foto_barang (
  id_foto serial PRIMARY KEY,
  id_barang int NOT NULL REFERENCES barang(id_barang) ON DELETE CASCADE, -- Punya (Barang 1 : n)
  nama_file varchar(255) NOT NULL,
  keterangan text,
  CONSTRAINT foto_barang_id_barang_nama_file_key UNIQUE (id_barang, nama_file) -- one row per file per item
);

CREATE TABLE klaim (
  id_klaim serial PRIMARY KEY,
  nim varchar(20) NOT NULL REFERENCES mahasiswa(nim),     -- Mengajukan (Mahasiswa 1 : n)
  id_barang int NOT NULL REFERENCES barang(id_barang),    -- Diklaim (Barang 1 : n)
  id_staff int REFERENCES staff_sdc(id_staff),            -- Memproses (Staff_SDC 1 : n), set when staff process
  tanggal_klaim date NOT NULL DEFAULT current_date,
  bukti_kepemilikan text,
  status_klaim varchar(20) NOT NULL DEFAULT 'diperiksa'
    CHECK (status_klaim IN ('diperiksa', 'disetujui', 'ditolak')),
  tanggal_serah_terima date,
  ciri_khusus text,                                       -- not in ERD: claim form, staff-only
  waktu_lokasi_hilang text,                               -- not in ERD: claim form, staff-only
  bukti_foto varchar(255)                                 -- not in ERD: proof photo file name (uuid.ext) in server/uploads-private/, NULL = none; staff + claimant only
);

-- Supabase exposes the public schema through its REST API. RLS on with no policies blocks
-- that route entirely; the Express server connects as postgres, which bypasses RLS.
ALTER TABLE mahasiswa ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_sdc ENABLE ROW LEVEL SECURITY;
ALTER TABLE kategori_barang ENABLE ROW LEVEL SECURITY;
ALTER TABLE laporan_temuan ENABLE ROW LEVEL SECURITY;
ALTER TABLE barang ENABLE ROW LEVEL SECURITY;
ALTER TABLE laporan_kehilangan ENABLE ROW LEVEL SECURITY;
ALTER TABLE foto_barang ENABLE ROW LEVEL SECURITY;
ALTER TABLE klaim ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS pesan_laporan (
  id_pesan serial PRIMARY KEY,
  id_laporan_hilang int NOT NULL REFERENCES laporan_kehilangan(id_laporan_hilang) ON DELETE CASCADE,
  id_staff int REFERENCES staff_sdc(id_staff), -- NULL means the reporter replied
  isi text NOT NULL CHECK (length(trim(isi)) BETWEEN 1 AND 1000),
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS pesan_per_laporan ON pesan_laporan(id_laporan_hilang, id_pesan);
ALTER TABLE pesan_laporan ENABLE ROW LEVEL SECURITY;
