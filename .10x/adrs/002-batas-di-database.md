# ADR-002: Batas resmi disimpan di tabel sig_wilayah

**Status:** Accepted, menggantikan bagian penyimpanan ADR-001 · **Tanggal:** 2026-12-26

**Konteks:** Pemilik proyek meminta data lama tidak dipakai dan batas BPS masuk database. Situs Vercel lama memakai database yang sama dan menolak MultiPolygon di `sig_spatial_data.boundaries`.

**Keputusan:** Desa, dusun, dan SLS disimpan di `sig_wilayah` dan digabungkan oleh API. `sig_spatial_data.boundaries` hanya berisi wilayah tambahan admin. Dusun fasilitas dihitung dari lokasi titik.

**Alternatif:** menyimpan semuanya dalam satu JSON; merusak situs lama dan membuat setiap simpan admin menulis ulang batas resmi.

**Konsekuensi:** situs Vercel lama tidak menampilkan batas dusun sampai diperbarui. Salinan data di `src/data/wilayah/` tetap dipakai untuk tampilan pertama sebelum API menjawab.
