# SIG Desa Montong Betok

Peta publik dan dashboard admin untuk mengelola fasilitas, kategori, dan batas dusun.
Data spasial disimpan di Neon Postgres; hanya admin yang terdaftar yang dapat mengubahnya.

## Menjalankan secara lokal

1. Install dependensi dengan `npm install`.
2. Salin `.env.example` menjadi `.env.local`.
3. Isi variabel berikut di `.env.local`:
   - `DATABASE_URL`: pooled connection string Neon (host memuat `-pooler`).
   - `NEON_AUTH_BASE_URL`: Auth URL dari pengaturan Neon Auth proyek.
   - `NEON_AUTH_COOKIE_SECRET`: nilai acak minimal 32 karakter.
   - `ADMIN_USER_ID`: ID akun Neon Auth administrator utama. Buat akun dahulu, ambil ID dari dashboard Neon Auth, lalu isi variabel ini sebelum membuka dashboard.
4. Di pengaturan Neon Auth pada branch yang digunakan, nonaktifkan **Verify email at signup** agar pendaftaran tidak meminta kode email.
5. Jalankan `npm run dev`, buka `/auth/sign-up` untuk membuat akun administrator utama, lalu salin ID akun dari dashboard Neon Auth ke `ADMIN_USER_ID` dan mulai ulang aplikasi. Pengguna lain dapat mendaftar dan login, tetapi dashboard tetap terkunci sampai disetujui administrator.

Untuk mengisi connection string tanpa menaruhnya di kode, login ulang ke CLI Neon lalu jalankan dari folder proyek:

```bash
neon login
neon link --org-id org-lingering-paper-04571434 --project-id delicate-frog-88954483 --branch production --yes
neon deploy
```

Skema database ada di `db/migrations/`. Jalankan `neon deploy` untuk menerapkan migrasi, termasuk tabel persetujuan pengguna. Baris data spasial awal dibuat otomatis dari data SIG yang ada. Jika browser memiliki data `localStorage` versi sebelumnya, dashboard admin akan mengimpornya satu kali saat database masih berisi data awal.

## Deploy ke Vercel

- `vercel.json` mengarahkan Functions ke region Singapore (`sin1`), dekat dengan Neon `aws-ap-southeast-1`.
- Tambahkan `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, dan `ADMIN_USER_ID` ke Environment Variables Vercel. Jangan commit `.env.local` atau connection string.
- Tambahkan origin lokal dan URL deploy Vercel ke trusted domains di Neon Auth. URL produksi belum tersedia saat konfigurasi dibuat.
- Isi `ADMIN_USER_ID` dengan ID Neon Auth administrator utama. Pengguna lain bisa mendaftar tanpa OTP; setelah disetujui, mereka mendapat akses administrator penuh, termasuk menyetujui/menolak pengguna lain. ID digunakan agar akun publik tidak bisa mengaku sebagai administrator hanya dengan mendaftarkan alamat email yang sama.
- Shared email sender Neon cocok untuk pengujian; siapkan SMTP khusus sebelum penggunaan produksi.

## Deploy ke Hostinger

Aplikasi berjalan sebagai Node.js 24 (Next.js, build `npm run build`) dan dibangun ulang otomatis setiap push ke GitHub. Isi empat environment variable yang sama seperti di atas lewat hPanel, dan tambahkan alamat situs ke trusted domains Neon Auth.

## Data wilayah (desa, dusun, RT/SLS)

Batas berasal dari BPS Wilkerstat 2025 (`src/data/wilayah/sumber-sls-ID5203031003.geojson`). Batas dusun dan desa digabung dari SLS:

```bash
node scripts/build-wilayah.mjs
node scripts/check-sinkron.mjs
node --env-file=.env scripts/isi-database.mjs
```

Perintah terakhir mengisi tabel `sig_wilayah` (1 desa, 11 dusun, 37 SLS) yang dibaca API, dan aman dijalankan ulang. Dusun tiap fasilitas dihitung dari lokasi titiknya; isian admin hanya dipakai bila titik di luar semua dusun.
