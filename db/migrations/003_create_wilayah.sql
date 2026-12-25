-- Batas resmi desa -> dusun -> SLS (BPS Wilkerstat). Diisi oleh scripts/isi-database.mjs.
CREATE TABLE IF NOT EXISTS sig_wilayah (
  kode text PRIMARY KEY,
  tingkat text NOT NULL CHECK (tingkat IN ('desa', 'dusun', 'sls')),
  induk text REFERENCES sig_wilayah (kode),
  nama text NOT NULL,
  properties jsonb NOT NULL,
  geometry jsonb NOT NULL
);
