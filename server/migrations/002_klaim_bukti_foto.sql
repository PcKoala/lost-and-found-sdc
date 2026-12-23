-- 002: a claim can carry an optional proof-of-ownership photo.
-- klaim.bukti_foto = stored file name "<uuid>.<jpg|png|webp>" in server/uploads-private/ (NULL = no photo).
-- The original file name is never stored. Staff-only + the claimant, served by GET /api/claims/:id/proof-photo.
-- Applied to an existing database by "npm run migrate -- --update". Safe to run again.
-- A fresh "npm run migrate" already gets this column from schema.sql.
ALTER TABLE klaim ADD COLUMN IF NOT EXISTS bukti_foto varchar(255);
