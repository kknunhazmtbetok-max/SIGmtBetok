# ADR-001: Batas dusun diturunkan dari SLS BPS

**Status:** Accepted · **Tanggal:** 2026-12-26

**Konteks:** Batas dusun di aplikasi berupa perkiraan gambar tangan. Proyek pemetaan-suara memuat poligon SLS BPS Wilkerstat 2025 untuk Montong Betok (35 RT, 2 blok sawah).

**Keputusan:** Data SLS disimpan statis di `src/data/wilayah/`. Dusun dan desa digabung dari SLS saat build data. Penyelarasan dilakukan saat baca/simpan (`src/lib/sinkron.ts`): perkiraan bernama sama dengan dusun resmi diganti, wilayah lain buatan admin tetap.

**Alternatif:** menulis ulang baris database lewat migrasi (mengubah data produksi tanpa persetujuan admin) — ditolak.

**Konsekuensi:** batas resmi tidak bisa diedit admin. Poligon perkiraan lama hilang dari database pada penyimpanan admin berikutnya (cadangan: `docs/cadangan-data-spasial-2026-12-26.json`). Batas SLS adalah batas statistik, bukan penetapan administrasi.
