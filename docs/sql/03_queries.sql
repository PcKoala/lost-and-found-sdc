-- =====================================================================
-- Lost & Found SDC (BINUS) - 03_queries.sql (complex queries)
-- Run after 01_schema.sql and 02_data.sql. Read-only (SELECT only).
-- Each query combines a JOIN, a subquery or CTE, and an aggregate or window function.
-- =====================================================================


-- ---------------------------------------------------------------------
-- Q1. Business question: per month and category, how many items were reported lost,
--     found and returned to the owner, and which categories were the busiest that month?
--     JOIN: klaim-barang, result-kategori_barang | CTE: events, monthly
--     Aggregate: COUNT ... FILTER, SUM | Window: RANK(), SUM() OVER
-- ---------------------------------------------------------------------
WITH events AS (
  -- one row per event: a lost report, an accepted/pending found report, or a handover
  SELECT date_trunc('month', lk.tanggal_kehilangan)::date AS bulan, lk.id_kategori, 'lost' AS jenis
  FROM laporan_kehilangan lk
  UNION ALL
  SELECT date_trunc('month', lt.tanggal_ditemukan)::date, lt.id_kategori, 'found'
  FROM laporan_temuan lt
  WHERE lt.status_laporan <> 'ditolak'                     -- rejected reports were not real lost property
  UNION ALL
  SELECT date_trunc('month', k.tanggal_serah_terima)::date, b.id_kategori, 'returned'
  FROM klaim k
  JOIN barang b ON b.id_barang = k.id_barang
  WHERE k.status_klaim = 'disetujui' AND k.tanggal_serah_terima IS NOT NULL
),
monthly AS (
  SELECT bulan,
         id_kategori,
         COUNT(*) FILTER (WHERE jenis = 'lost')     AS lost,
         COUNT(*) FILTER (WHERE jenis = 'found')    AS found,
         COUNT(*) FILTER (WHERE jenis = 'returned') AS returned
  FROM events
  GROUP BY bulan, id_kategori
)
SELECT to_char(m.bulan, 'YYYY-MM')                                      AS month,
       kb.nama_kategori                                                 AS category,
       m.lost,
       m.found,
       m.returned,
       RANK() OVER (PARTITION BY m.bulan ORDER BY m.lost + m.found DESC) AS busiest_rank,
       SUM(m.lost + m.found) OVER (PARTITION BY m.bulan)                AS month_total_reports
FROM monthly m
JOIN kategori_barang kb ON kb.id_kategori = m.id_kategori
ORDER BY m.bulan, busiest_rank, kb.nama_kategori;


-- ---------------------------------------------------------------------
-- Q2. Business question: for each open lost report, which stored, still-unmatched items
--     in the same category are the best candidates, ranked by how close the found date
--     is to the lost date (top 3 per report)?
--     JOIN: open_lost LEFT JOIN free_items, barang-laporan_temuan, mahasiswa
--     Subquery: NOT EXISTS (already matched), scalar COUNT (pending claims) | CTE: open_lost, free_items, ranked
--     Window: ROW_NUMBER(), COUNT() OVER
-- ---------------------------------------------------------------------
WITH open_lost AS (
  SELECT lk.id_laporan_hilang, lk.nim, lk.id_kategori, lk.nama_barang, lk.tanggal_kehilangan
  FROM laporan_kehilangan lk
  WHERE lk.status_laporan = 'dicari'
),
free_items AS (
  SELECT b.id_barang, b.id_kategori, b.nama_barang, lt.tanggal_ditemukan, lt.lokasi_ditemukan,
         (SELECT COUNT(*) FROM klaim k
          WHERE k.id_barang = b.id_barang AND k.status_klaim = 'diperiksa') AS pending_claims
  FROM barang b
  JOIN laporan_temuan lt ON lt.id_laporan_temuan = b.id_laporan_temuan
  WHERE b.status_barang = 'tersimpan'
    AND NOT EXISTS (SELECT 1 FROM laporan_kehilangan m WHERE m.id_barang = b.id_barang) -- not matched yet
),
ranked AS (
  SELECT ol.id_laporan_hilang,
         ol.nama_barang                                        AS lost_item,
         ol.tanggal_kehilangan                                 AS lost_on,
         ol.nim,
         fi.id_barang,
         fi.nama_barang                                        AS candidate_item,
         fi.tanggal_ditemukan                                  AS found_on,
         fi.lokasi_ditemukan                                   AS found_at,
         fi.tanggal_ditemukan - ol.tanggal_kehilangan          AS days_after_loss,   -- negative = found before the reported loss
         fi.pending_claims,
         ROW_NUMBER() OVER (PARTITION BY ol.id_laporan_hilang
                            ORDER BY abs(fi.tanggal_ditemukan - ol.tanggal_kehilangan),
                                     fi.tanggal_ditemukan >= ol.tanggal_kehilangan DESC,  -- ties: found after loss first
                                     fi.id_barang)     AS candidate_rank,
         COUNT(fi.id_barang) OVER (PARTITION BY ol.id_laporan_hilang) AS candidates_in_category
  FROM open_lost ol
  LEFT JOIN free_items fi ON fi.id_kategori = ol.id_kategori
)
SELECT r.id_laporan_hilang AS lost_report,
       r.lost_item,
       r.lost_on,
       mh.nama_mahasiswa   AS reported_by,                  -- staff view only, never shown to the public
       kb.nama_kategori    AS category,
       r.candidates_in_category,
       r.candidate_rank,
       r.id_barang         AS candidate_id,
       r.candidate_item,
       r.found_on,
       r.found_at,
       r.days_after_loss,
       r.pending_claims
FROM ranked r
JOIN mahasiswa mh ON mh.nim = r.nim
JOIN laporan_kehilangan lk ON lk.id_laporan_hilang = r.id_laporan_hilang
JOIN kategori_barang kb ON kb.id_kategori = lk.id_kategori
WHERE r.candidate_rank <= 3
ORDER BY r.id_laporan_hilang, r.candidate_rank;


-- ---------------------------------------------------------------------
-- Q3. Business question: how is the work split between SDC staff (found reports
--     verified and claims processed), and what share of all staff actions does each one do?
--     JOIN: staff_sdc LEFT JOIN verified, processed | CTE: verified, processed
--     Aggregate: COUNT ... FILTER | Window: SUM() OVER (), RANK()
-- ---------------------------------------------------------------------
WITH verified AS (
  SELECT id_staff,
         COUNT(*)                                            AS reports_verified,
         COUNT(*) FILTER (WHERE status_laporan = 'diterima') AS reports_accepted,
         COUNT(*) FILTER (WHERE status_laporan = 'ditolak')  AS reports_rejected
  FROM laporan_temuan
  WHERE id_staff IS NOT NULL
  GROUP BY id_staff
),
processed AS (
  SELECT id_staff,
         COUNT(*)                                          AS claims_processed,
         COUNT(*) FILTER (WHERE status_klaim = 'disetujui') AS claims_approved,
         COUNT(*) FILTER (WHERE status_klaim = 'ditolak')   AS claims_rejected
  FROM klaim
  WHERE id_staff IS NOT NULL
  GROUP BY id_staff
),
workload AS (
  SELECT s.id_staff,
         s.nama_staff,
         s.role,
         COALESCE(v.reports_verified, 0) AS reports_verified,
         COALESCE(v.reports_accepted, 0) AS reports_accepted,
         COALESCE(v.reports_rejected, 0) AS reports_rejected,
         COALESCE(p.claims_processed, 0) AS claims_processed,
         COALESCE(p.claims_approved, 0)  AS claims_approved,
         COALESCE(p.claims_rejected, 0)  AS claims_rejected,
         COALESCE(v.reports_verified, 0) + COALESCE(p.claims_processed, 0) AS total_actions
  FROM staff_sdc s
  LEFT JOIN verified  v ON v.id_staff = s.id_staff
  LEFT JOIN processed p ON p.id_staff = s.id_staff
)
SELECT nama_staff AS staff,
       role,
       reports_verified,
       reports_accepted,
       reports_rejected,
       claims_processed,
       claims_approved,
       claims_rejected,
       total_actions,
       ROUND(100.0 * total_actions / NULLIF(SUM(total_actions) OVER (), 0), 1) AS share_of_total_pct,
       RANK() OVER (ORDER BY total_actions DESC)                               AS workload_rank
FROM workload
ORDER BY workload_rank, staff;


-- ---------------------------------------------------------------------
-- Q4. Business question: for every item already handed back, how many days did it take
--     from being found to being collected, and is its category faster or slower than average?
--     JOIN: klaim-barang-laporan_temuan-kategori_barang, mahasiswa | Subquery: overall average (scalar)
--     Aggregate + window: AVG() OVER (PARTITION BY category)
-- ---------------------------------------------------------------------
SELECT kb.nama_kategori                                        AS category,
       b.nama_barang                                           AS item,
       mh.nama_mahasiswa                                       AS collected_by,
       lt.tanggal_ditemukan                                    AS found_on,
       k.tanggal_klaim                                         AS claimed_on,
       k.tanggal_serah_terima                                  AS collected_on,
       k.tanggal_serah_terima - lt.tanggal_ditemukan           AS days_to_return,
       ROUND(AVG(k.tanggal_serah_terima - lt.tanggal_ditemukan)
             OVER (PARTITION BY kb.id_kategori), 1)            AS category_avg_days,
       ROUND((SELECT AVG(k2.tanggal_serah_terima - lt2.tanggal_ditemukan)
              FROM klaim k2
              JOIN barang b2          ON b2.id_barang = k2.id_barang
              JOIN laporan_temuan lt2 ON lt2.id_laporan_temuan = b2.id_laporan_temuan
              WHERE k2.tanggal_serah_terima IS NOT NULL), 1)   AS overall_avg_days
FROM klaim k
JOIN barang b           ON b.id_barang = k.id_barang
JOIN laporan_temuan lt  ON lt.id_laporan_temuan = b.id_laporan_temuan
JOIN kategori_barang kb ON kb.id_kategori = b.id_kategori
JOIN mahasiswa mh       ON mh.nim = k.nim
WHERE k.status_klaim = 'disetujui'
  AND k.tanggal_serah_terima IS NOT NULL
ORDER BY days_to_return, item;
