# Menyiapkan SmartLend untuk Render dan PostgreSQL

Repository ini sudah memiliki konfigurasi Render, driver PostgreSQL, dan skema PostgreSQL. `npm run server` memakai `DATABASE_URL` bila tersedia, menjalankan inisialisasi skema yang aman diulang, lalu mendengarkan pada `0.0.0.0:$PORT`. SQLite tetap dipakai oleh `npm run demo` untuk demo lokal.

## Deploy dari GitHub

1. Push perubahan ini ke branch GitHub yang akan dipakai Render.
2. Buat database PostgreSQL di Neon. Salin connection string yang memakai SSL; gunakan URL pooled bila tersedia.
3. Di Render, buat **Blueprint** dari repository tersebut agar Render membaca `render.yaml`. Isi `DATABASE_URL` ketika diminta; Render membuat `APP_SECRET` secara acak. Jika membuat Web Service secara manual, gunakan build `npm ci && npm run build` dan start `npm run server`, lalu isi `DATABASE_URL` dan `APP_SECRET` (minimal 32 karakter) di bagian Environment. Simpan `APP_SECRET` yang sama untuk semua instance dan deploy agar token pelacakan serta batas percobaan kode sewa tidak berubah.
4. Deploy. Render menyediakan `PORT`; kode mengikatnya ke `0.0.0.0`. Untuk domain Render, origin diambil dari `RENDER_EXTERNAL_URL`. Jika memakai domain sendiri, isi `APP_ORIGIN` dengan alamat HTTPS lengkap, misalnya `https://pinjam.example.id`.

Jangan taruh connection string, password, atau berkas `.env` di GitHub. Simpan `DATABASE_URL` di Environment Render. Contoh definisi `sync: false` di `render.yaml` memang meminta nilainya melalui pengaturan Render.

## Membuat akun awal

Setelah database Neon dibuat, jalankan sekali dari komputer pengelola dengan `DATABASE_URL` dan variabel berikut. Script membuat akun mahasiswa, Admin, Petugas, serta akun internal untuk pengajuan publik. Script hanya menerima tabel akun yang masih kosong; script tidak menimpa akun lama.

| Variabel | Isi |
| --- | --- |
| `SMARTLEND_PROVISION_CONFIRM` | `CREATE_EMPTY_POSTGRES_ACCOUNTS` |
| `SMARTLEND_STUDENT_NAME`, `SMARTLEND_STUDENT_EMAIL`, `SMARTLEND_STUDENT_PASSWORD` | Akun mahasiswa awal |
| `SMARTLEND_ADMIN_NAME`, `SMARTLEND_ADMIN_EMAIL`, `SMARTLEND_ADMIN_PASSWORD` | Akun Admin awal |
| `SMARTLEND_WAREHOUSE_NAME`, `SMARTLEND_WAREHOUSE_EMAIL`, `SMARTLEND_WAREHOUSE_PASSWORD` | Akun Petugas awal |

Password harus 12–200 karakter dan tidak dicetak oleh script. Setelah mengatur variabel di terminal privat, jalankan `npm run db:provision:postgres`, lalu hapus variabel dari sesi terminal. Jangan tempel nilai password atau `DATABASE_URL` ke chat, GitHub, atau log.

## Data barang dan ruangan

Skema kosong tidak berisi stok inventaris kampus. Isi data `barang`, `ruangan`, fasilitas, serta referensi ruang setelah jumlah dan nama barang diverifikasi oleh pengelola. Akun awal saja belum membuat katalog yang benar dan belum cukup untuk uji peminjaman sungguhan.

Pengajuan publik barang aktif setelah akun internal dibuat. Alur pengajuan ruangan juga aktif; fasilitas umum yang belum dipetakan ke tabel `ruangan` tetap masuk sebagai permintaan untuk ditinjau Admin. Bila ruangan tertentu sudah memiliki baris operasional, set `PUBLIC_ROOM_IDS_JSON` pada Render ke objek nama pilihan dan `id_ruangan` yang benar, misalnya `{"TULT-AULA-16":9107,"gsg":9104}`. Jangan gunakan contoh ID itu kecuali memang cocok dengan data database. Tanpa pemetaan TULT yang cocok, pengajuan ruangan TULT akan ditolak karena ruangnya belum ditemukan.

## Batas yang perlu diketahui

- PostgreSQL menyimpan data lintas restart dan instance server. Penyimpanan file identitas dan proposal saat ini tetap berada di kolom database sebagai bytea.
- Layar memperbarui data melalui polling yang sudah ada (sekitar 10 detik), bukan WebSocket; koneksi PostgreSQL tidak mengubah jeda tampilan itu.
- Migrasi ini membuat database PostgreSQL baru. Data demo SQLite yang berada di RAM tidak dipindahkan otomatis.
- Render Free dapat menidurkan Web Service setelah tidak aktif. Cocok untuk presentasi dan uji coba, tetapi ada jeda saat dibuka kembali.
