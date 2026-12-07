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
   - `ADMIN_EMAILS`: email admin, dipisahkan koma jika lebih dari satu. Kosong berarti dashboard tetap terkunci.
4. Jalankan `npm run dev`, lalu buka `/auth/sign-up` untuk membuat akun atau `/auth/sign-in` untuk login. Pendaftaran meminta kode OTP verifikasi email.

Untuk mengisi connection string tanpa menaruhnya di kode, login ulang ke CLI Neon lalu jalankan dari folder proyek:

```bash
neon login
neon link --org-id org-lingering-paper-04571434 --project-id delicate-frog-88954483 --branch production --yes
neon deploy
```

Skema database ada di `db/migrations/001_create_spatial_data.sql`. Baris data awal dibuat otomatis dari data SIG yang ada. Jika browser memiliki data `localStorage` versi sebelumnya, dashboard admin akan mengimpornya satu kali saat database masih berisi data awal.

## Deploy ke Vercel

- `vercel.json` mengarahkan Functions ke region Singapore (`sin1`), dekat dengan Neon `aws-ap-southeast-1`.
- Tambahkan `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, dan `ADMIN_EMAILS` ke Environment Variables Vercel. Jangan commit `.env.local` atau connection string.
- Tambahkan origin lokal dan URL deploy Vercel ke trusted domains di Neon Auth. URL produksi belum tersedia saat konfigurasi dibuat.
- Isi `ADMIN_EMAILS` dengan email akun Neon Auth yang berhak mengedit. Tanpa nilai ini, halaman admin dan endpoint penulisan tetap tertutup.
- Shared email sender Neon cocok untuk pengujian; siapkan SMTP khusus sebelum penggunaan produksi.
