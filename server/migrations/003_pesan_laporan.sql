CREATE TABLE IF NOT EXISTS pesan_laporan (
  id_pesan serial PRIMARY KEY,
  id_laporan_hilang int NOT NULL REFERENCES laporan_kehilangan(id_laporan_hilang) ON DELETE CASCADE,
  id_staff int REFERENCES staff_sdc(id_staff), -- NULL means the reporter replied
  isi text NOT NULL CHECK (length(trim(isi)) BETWEEN 1 AND 1000),
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS pesan_per_laporan ON pesan_laporan(id_laporan_hilang, id_pesan);
ALTER TABLE pesan_laporan ENABLE ROW LEVEL SECURITY;
