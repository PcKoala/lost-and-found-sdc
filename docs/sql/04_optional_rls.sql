-- =====================================================================
-- Lost & Found SDC (BINUS) - 04_optional_rls.sql (OPTIONAL)
-- Run after 01_schema.sql only if you want the same setting as the live (Supabase) database.
-- Row Level Security is ON with no policies: roles that are subject to RLS see no rows.
-- The table owner (the app connects as the owner) bypasses RLS, so the app keeps working.
-- Not needed for 02_data.sql or 03_queries.sql.
-- =====================================================================

ALTER TABLE mahasiswa          ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_sdc          ENABLE ROW LEVEL SECURITY;
ALTER TABLE kategori_barang    ENABLE ROW LEVEL SECURITY;
ALTER TABLE laporan_temuan     ENABLE ROW LEVEL SECURITY;
ALTER TABLE barang             ENABLE ROW LEVEL SECURITY;
ALTER TABLE laporan_kehilangan ENABLE ROW LEVEL SECURITY;
ALTER TABLE foto_barang        ENABLE ROW LEVEL SECURITY;
ALTER TABLE klaim              ENABLE ROW LEVEL SECURITY;
