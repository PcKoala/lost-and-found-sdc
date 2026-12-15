-- 001: an item cannot list the same photo file twice.
-- Applied to an existing database by "npm run migrate -- --update". Safe to run again.
-- A fresh "npm run migrate" already gets this constraint from schema.sql.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'foto_barang'::regclass AND conname = 'foto_barang_id_barang_nama_file_key'
  ) THEN
    ALTER TABLE foto_barang
      ADD CONSTRAINT foto_barang_id_barang_nama_file_key UNIQUE (id_barang, nama_file);
  END IF;
END $$;
