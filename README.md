# SmartLend — Sistem Peminjaman Inventaris

## Spesifikasi SmartLend

Lihat [PRD kanonis v1.1](architecture/PRD.md), [indeks diagram](architecture/SMARTLEND_V2_ACTIVITY_AND_SEQUENCE.md) dan [status bukti Fase 0 serta rencana uji](architecture/SMARTLEND_V2_TRACEABILITY.md). Bagian Sprint 2 di bawah mencatat baseline historis.

## Demo Sprint 2

Gunakan Node.js 22.13.1 atau lebih baru. Dari folder proyek, jalankan:

```sh
npm ci
npm run build
npm run demo
```

Buka **http://127.0.0.1:4181** untuk langsung melihat katalog, jadwal, dan keranjang. Gunakan **Masuk Pengelola** untuk membuka dashboard Admin atau Petugas Gudang. Terminal menampilkan dua akun demo tersebut.

Demo memakai SQLite dalam memori dengan 12 barang dan satu ruangan sintetis. Akun dan transaksi demo dibuat ulang saat proses dimulai kembali. Kata sandi sederhana ini khusus untuk demo lokal. Jika port dipakai, atur variabel lingkungan `PORT` sebelum menjalankan demo.

## Skill desain untuk AI

Panduan proyek mencatat 17 skill desain yang digunakan di workspace. Lihat [daftar sumber, versi, dan kegunaan skill](docs/DESIGN_SKILLS.md) untuk memasangnya secara lokal di `.agents/skills/`.

## Menjalankan dengan database yang sudah ada

Ikuti [panduan Sprint 2](docs/SPRINT2_STATUS.md) untuk menjalankan backend dengan `DB_PATH` dan frontend Vite. Kemampuan pengajuan dan field tambahan mengikuti migrasi yang tersedia di database tersebut. [Laporan aktivasi form](docs/SPRINT2_FORM_ACTIVATION_REPORT.md) mencatat status migrasi 003 pada database yang diuji.

## Status fitur

| Bagian | Status Sprint 2 |
| --- | --- |
| Akun dan sesi | Katalog menjadi halaman awal publik. Menu Masuk Pengelola menyediakan Admin dan Petugas Gudang. Sesi mahasiswa yang sudah sah tetap dapat membuka alur pengajuan. |
| Katalog dan Keranjang | Katalog barang dan ruang dari SQLite, pencarian dan filter barang, detail barang, serta edit jumlah dan hapus dari Keranjang. |
| Pengajuan Mahasiswa | Pengajuan beberapa barang dengan periode, keperluan, dan data kontak/kegiatan jika migrasi 003 aktif. Pengajuan tersimpan dengan nomor dan status awal Menunggu, lalu dapat dibaca kembali dari Peminjaman Saya. |
| Jadwal dan Admin | Kalender alokasi barang dan ruangan, serta daftar, filter, detail, dan statistik pengajuan Admin. Ketersediaan belum diverifikasi. |
| Keputusan Admin | Persetujuan dan penolakan masih dinonaktifkan pada aplikasi utama. Rancangan audit dan kapasitas diuji terpisah. |
| Petugas Gudang | Dashboard tersedia. Serah terima, pengembalian, dan pencatatan kondisi barang belum terhubung ke backend. |
| Ruang, dokumen, dan akses publik | Katalog ruang tersedia. Reservasi ruang, unggah dokumen, kebijakan resmi, registrasi publik, peminjam nonmahasiswa, dan pembayaran belum aktif. |

## Urutan pengembangan berikutnya

1. Selesaikan kontrak keputusan Admin. Mulai dari penolakan dengan alasan, audit aktor/waktu, pemeriksaan versi, dan retry aman. Tampilkan hasil dan alasan kepada mahasiswa.
2. Hubungkan verifikasi kapasitas dan persetujuan barang. Rekonsiliasi stok fisik lebih dulu, lalu simpan alokasi dan keputusan dalam satu transaksi. Uji dua Admin yang memperebutkan unit terakhir.
3. Hubungkan alur Petugas Gudang. Catat serah terima serta pengembalian per barang, termasuk unit rusak atau hilang, lalu uji pembaruan kapasitas dan riwayat.
4. Pilih fitur lanjutan berdasarkan cakupan tugas. Reservasi ruang memerlukan aturan jadwal dan fasilitas. Unggah PDF dan persetujuan syarat memerlukan kebijakan resmi. Akses nonmahasiswa dan pembayaran memerlukan keputusan identitas dan tarif.

Rujukan: [laporan integrasi](docs/FRONTEND_BACKEND_INTEGRATION_REPORT.md), [kontrak keputusan Admin](docs/BACKEND_SESSION3_REPORT.md), dan [rencana dokumen serta verifikasi kapasitas](docs/DOCUMENTS_AND_CAPACITY_ACTIVATION_PLAN.md).
