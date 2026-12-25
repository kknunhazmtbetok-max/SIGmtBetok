# SIG Desa Montong Betok

Peta publik dan dashboard admin untuk mengelola fasilitas, kategori, dan batas dusun.
Data dan akun disimpan di MySQL/MariaDB; hanya admin yang disetujui yang dapat mengubahnya.

## Menjalankan secara lokal

1. Jalankan `npm install`.
2. Nyalakan MySQL (misalnya dari XAMPP) dan buat database kosong bernama `sig`.
3. Di `.env.local`, isi `DATABASE_URL=mysql://root@127.0.0.1:3306/sig`.
4. Jalankan `npm run dev`.

Tabel, data wilayah, dan data fasilitas awal dibuat otomatis saat database masih kosong. Data yang sudah ada tidak ditimpa.

## Administrator pertama

1. Daftar di `/auth/sign-up`, lalu masuk sekali di `/auth/sign-in`. Halaman akan menampilkan "Menunggu persetujuan".
2. Di phpMyAdmin, buka tabel `sig_user_approvals` dan ubah `status` baris akun Anda menjadi `approved`. Pastikan `email` pada baris itu benar milik Anda.

Pengguna berikutnya disetujui dari dashboard. Alternatifnya, isi `ADMIN_USER_ID` dengan ID akun (kolom `user_id`).

## Deploy ke Hostinger

Situs `sig.oypoint.online` berjalan sebagai Node.js 22 (Next.js, `npm run build`; Turbopack gagal di server Hostinger dengan Node 24) dan dibangun ulang setiap push ke GitHub. `DATABASE_URL` sudah dibuat oleh Hostinger. Kunci sesi login diturunkan darinya, jadi mengganti kata sandi database membuat semua orang keluar; isi `BETTER_AUTH_SECRET` bila ingin kunci terpisah. Bila alamat situs berubah, perbarui `allowedHosts` di `src/lib/auth/server.ts`.

## Data wilayah (desa, dusun, RT/SLS)

Batas berasal dari BPS Wilkerstat 2025 (`src/data/wilayah/sumber-sls-ID5203031003.geojson`). Batas dusun dan desa digabung dari SLS:

```bash
node scripts/build-wilayah.mjs
node scripts/check-sinkron.mjs
```

Aplikasi mengisi tabel `sig_wilayah` (1 desa, 11 dusun, 37 SLS) saat tabel itu kosong. Setelah data sumber berubah, kosongkan tabel itu lalu mulai ulang aplikasi. Dusun tiap fasilitas dihitung dari lokasi titiknya; isian admin hanya dipakai bila titik di luar semua dusun.
