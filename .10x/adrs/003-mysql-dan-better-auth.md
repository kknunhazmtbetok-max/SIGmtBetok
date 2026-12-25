# ADR-003: MySQL Hostinger dan Better Auth

**Status:** Accepted · **Tanggal:** 2026-12-26

**Konteks:** Pemilik proyek meminta MySQL dan hosting di Hostinger. Server Neon Auth proyek menjawab 404 "role not found", sehingga login tidak berfungsi.

**Keputusan:** Data dan akun disimpan di satu database MySQL. Login memakai Better Auth, pustaka yang juga dipakai Neon Auth. Aplikasi membuat tabel dan data awal saat database kosong.

**Alternatif:** tetap memakai Neon Auth dengan data di MySQL; login tetap rusak dan bergantung pada dua layanan.

**Konsekuensi:** akun Neon Auth lama tidak ikut pindah (tabel persetujuan lama kosong). JSON disimpan sebagai LONGTEXT.
