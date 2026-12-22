# PRD — SmartLend

> **Dokumen historis.** Acuan kebutuhan aktif ada di [PRD SmartLend v1.1](architecture/PRD.md).

## 1. Informasi dokumen

| Atribut | Keterangan |
| --- | --- |
| Produk | SmartLend — Sistem Peminjaman Inventaris |
| Proyek | Impal Kelompok Palasari |
| Versi | 1.0 |
| Tanggal | 27 November 2026 |
| Status | Draft untuk peninjauan tim |
| Dasar penyusunan | Kode pada workspace saat penyusunan, README, dan dokumentasi Sprint 2 |
| Pemilik produk / pemberi persetujuan | Belum ditetapkan |

Dokumen ini menetapkan tujuan, cakupan, kebutuhan produk, dan kriteria penerimaan SmartLend. Status implementasi merupakan hasil penelaahan kode dan dokumentasi, bukan hasil pengujian ulang atau pernyataan kesiapan produksi.

**Istilah status:**

- **Tersedia:** terhubung ke implementasi aplikasi, dengan ketergantungan lingkungan yang disebutkan.
- **Demo:** hanya tersedia pada server demo dengan data sintetis dalam memori.
- **Sebagian:** tampilan atau sebagian alur tersedia, tetapi alur operasional belum lengkap.
- **Direncanakan:** kebutuhan target yang belum aktif pada aplikasi utama.
- **Perlu keputusan:** aturan produk yang harus ditetapkan tim sebelum implementasi.

## 2. Ringkasan produk

SmartLend adalah aplikasi web untuk menelusuri inventaris kampus, menyusun pengajuan peminjaman barang, memantau pengajuan, dan mendukung pengelolaan peminjaman oleh Admin serta Petugas Gudang.

Alur produk yang dituju:

**Katalog → Keranjang → Pengajuan → Pemeriksaan Admin → Pengambilan → Pengembalian → Riwayat.**

Implementasi saat ini berfokus pada katalog, keranjang, pengajuan barang, pembacaan pengajuan oleh Admin, dan jadwal alokasi. Katalog ruangan tersedia, sedangkan reservasi ruang menjadi pengembangan lanjutan.

## 3. Masalah dan tujuan

### 3.1 Masalah yang ingin diselesaikan

Berikut merupakan rumusan masalah produk yang perlu divalidasi dengan pengguna, bukan hasil riset lapangan yang sudah dilakukan:

1. Peminjam membutuhkan satu tempat untuk mencari barang, melihat jadwal, dan menyampaikan kebutuhan kegiatan.
2. Admin membutuhkan pengajuan dengan informasi konsisten agar pemeriksaan dan keputusan dapat ditelusuri.
3. Petugas Gudang membutuhkan catatan serah terima, jumlah, serta kondisi pengembalian yang terhubung ke pengajuan.
4. Tim pengelola perlu membedakan jumlah inventaris, alokasi pada jadwal, dan kapasitas layak pinjam agar tidak menjanjikan barang yang belum dapat dipastikan tersedia.

### 3.2 Tujuan produk

- Memusatkan katalog dan proses pengajuan multi-barang.
- Memberikan nomor pengajuan serta status yang dapat dibaca kembali dari database.
- Membantu Admin mengambil keputusan dengan alasan dan riwayat yang jelas.
- Mencegah alokasi melebihi kapasitas setelah verifikasi stok dan persetujuan diaktifkan.
- Menghubungkan pengambilan serta pengembalian dengan kondisi fisik barang.

### 3.3 Ukuran keberhasilan

Target berikut adalah usulan penerimaan produk, bukan metrik yang sudah dicapai.

| Indikator | Target / cara ukur |
| --- | --- |
| Kelengkapan pengajuan | Seluruh pengajuan yang diterima memiliki nomor unik, periode, keperluan, dan rincian barang yang valid |
| Konsistensi data | Data pengajuan yang sama cocok pada konfirmasi, detail peminjam, dan detail Admin sesuai hak akses |
| Ketahanan pengiriman ulang | Pengulangan request dengan kunci dan payload sama menghasilkan satu pengajuan |
| Ketepatan otorisasi | Seluruh skenario akses lintas pemilik atau peran yang dilarang ditolak pada uji penerimaan |
| Keamanan alokasi, setelah aktivasi | Tidak ada alokasi berlebih dalam skenario dua Admin memperebutkan unit terakhir |
| Ketertelusuran keputusan, setelah aktivasi | Setiap keputusan menyimpan aktor, waktu, perubahan status, dan alasan penolakan bila relevan |
| Kemudahan penggunaan | Sedikitnya 4 dari 5 peserta uji dapat menemukan barang dan mengirim pengajuan tanpa bantuan; target awal untuk divalidasi tim |

Waktu penyelesaian pengajuan dan waktu respons Admin dicatat saat uji pengguna awal. Target layanan ditetapkan setelah baseline dan jam operasional diketahui.

## 4. Pengguna dan hak akses

| Pengguna | Kebutuhan utama | Akses saat ini | Target berikutnya |
| --- | --- | --- | --- |
| Pengunjung publik | Melihat barang, ruang, jadwal, dan menyusun kebutuhan | Katalog, jadwal agregat, keranjang, draf; pengiriman publik hanya pada demo | Identitas dan pelacakan pengajuan publik perlu keputusan |
| Mahasiswa dengan sesi sah | Mengajukan barang dan memantau peminjaman sendiri | Pengajuan, detail, dan Peminjaman Saya; field tambahan mengikuti capability backend | Melihat hasil keputusan dan bukti pengambilan |
| Admin | Memeriksa dan memutuskan pengajuan | Login pengelola, daftar, filter, statistik, dan detail pengajuan | Penolakan beralasan, persetujuan berbasis kapasitas, serta audit |
| Petugas Gudang | Menyerahkan dan menerima barang | Login pengelola dan dashboard hanya-baca | Serah terima, pengembalian, serta pencatatan kondisi per barang |

Halaman awal adalah katalog publik. Dialog **Masuk Pengelola** menyediakan akses Admin dan Petugas Gudang. Backend masih mendukung sesi mahasiswa, tetapi UI login mahasiswa baru belum tersedia pada alur publik saat ini. Penyediaan akses mahasiswa perlu diselesaikan sebelum peluncuran alur mahasiswa kepada pengguna baru.

## 5. Cakupan dan prioritas

**P0:** wajib untuk rilis operasional peminjaman barang. **P1:** pengembangan setelah alur inti stabil. **P2:** kandidat lanjutan yang memerlukan validasi.

### 5.1 Matriks cakupan

| Fitur | Prioritas | Status saat penyusunan |
| --- | --- | --- |
| Katalog barang, pencarian, filter, dan detail | P0 | Tersedia |
| Keranjang multi-barang dan perubahan jumlah | P0 | Tersedia; state dalam tab |
| Login pengelola dan pemeriksaan sesi | P0 | Tersedia |
| Akses masuk mahasiswa dari UI | P0 | Sebagian; sesi sah didukung, jalur masuk baru perlu keputusan |
| Pengajuan mahasiswa dan Peminjaman Saya | P0 | Tersedia pada schema yang mendukung pengajuan |
| Kontak, informasi kegiatan, dan konfirmasi informatif | P0 | Tersedia bila migrasi 003/capability aktif |
| Pengajuan tanpa login untuk demonstrasi | Pendukung demo | Demo; bukan akses peminjam umum operasional |
| Daftar, detail, filter, dan statistik Admin | P0 | Tersedia |
| Jadwal alokasi barang/ruang | P0 | API tersedia; jadwal barang terhubung pada UI; bukan jaminan ketersediaan |
| Penolakan beralasan dan audit keputusan | P0 | Direncanakan; endpoint utama masih diblokir |
| Verifikasi kapasitas dan persetujuan atomik | P0 | Direncanakan; prototipe terisolasi tersedia |
| Serah terima, pengembalian, dan kondisi barang | P0 | Sebagian; dashboard tersedia, transaksi backend belum terhubung |
| Katalog ruangan | P1 | Tersedia |
| Reservasi ruangan dan fasilitas terkait | P1 | Direncanakan |
| QR/bukti pengambilan yang diverifikasi server | P1 | Direncanakan untuk alur terintegrasi |
| Dokumen pendukung dan kebijakan resmi berversi | P1 | Prototipe/struktur tersedia; belum aktif |
| Pembatalan pengajuan tersimpan | P1 | Status dikenal; aturan aktor dan batas waktu perlu keputusan |
| Notifikasi otomatis | P1 | Direncanakan; bukan pembaruan real-time aktif |
| Akses Dosen/Staf/Umum, pembayaran, rekomendasi AI | P2 | Perlu keputusan dan validasi kebutuhan |

### 5.2 Di luar rilis operasional awal

Registrasi publik, pembayaran, tarif atau denda otomatis, reservasi ruang, rekomendasi AI, integrasi SSO, unggah identitas pribadi, dan notifikasi eksternal tidak menjadi syarat rilis awal peminjaman barang. Keberadaan tabel, komponen, atau dokumen prototipe tidak berarti fitur tersebut telah aktif.

## 6. Alur pengguna

### 6.1 Penelusuran dan penyusunan kebutuhan

1. Pengunjung membuka katalog tanpa login.
2. Pengunjung mencari atau memfilter barang dan membuka detail.
3. Pengunjung menambahkan beberapa barang ke keranjang, mengubah jumlah, atau menghapus barang.
4. Pengunjung melihat jadwal alokasi untuk merencanakan periode.
5. Sistem menjelaskan bahwa keranjang dan jadwal belum menjamin ketersediaan.

### 6.2 Pengajuan mahasiswa

1. Mahasiswa memiliki sesi yang sah dan keranjang berisi barang.
2. Mahasiswa memilih waktu mulai/kembali dalam WIB dan mengisi keperluan.
3. Jika capability tersedia, mahasiswa mengisi kontak serta kegiatan dan menyetujui konfirmasi informatif.
4. Sistem memvalidasi data dan mengirim satu paket pengajuan.
5. Setelah transaksi berhasil, sistem menampilkan nomor dan status **Menunggu**.
6. Mahasiswa dapat membaca ulang pengajuan melalui Peminjaman Saya.
7. Jika hasil pengiriman belum pasti, pengguna dapat mencoba kembali dengan kunci dan data pengiriman yang sama.

### 6.3 Pengajuan publik pada demo

1. Pengunjung mengisi nama, email, kontak, kegiatan, periode, dan keperluan menggunakan data contoh.
2. Pengiriman hanya tersedia jika backend mengaktifkan capability pengajuan demo.
3. Sistem menampilkan nomor pengajuan dan status Menunggu; Admin demo dapat membacanya.
4. Pengunjung tidak memperoleh akun atau riwayat pribadi yang persisten. Data demo dibuat ulang saat server dimulai kembali.

### 6.4 Pemeriksaan Admin

1. Admin masuk dan membuka daftar pengajuan.
2. Admin menggunakan filter, statistik, dan detail untuk memeriksa pengajuan.
3. Pada implementasi saat ini, keputusan ditampilkan sebagai belum aktif.
4. Target berikutnya: Admin dapat menolak dengan alasan atau menyetujui seluruh paket setelah kapasitas dinyatakan valid.
5. Hasil keputusan tersimpan dan dapat dibaca kembali oleh mahasiswa pemilik.

### 6.5 Pengambilan dan pengembalian — target

1. Petugas mencari pengajuan yang disetujui melalui nomor atau bukti pengambilan yang sah.
2. Petugas memeriksa peminjam, barang, jumlah, serta kondisi sebelum menyerahkan.
3. Konfirmasi serah terima mengubah status menjadi Dipinjam dan mencatat petugas serta waktu aktual.
4. Saat pengembalian, petugas mencatat jumlah baik, rusak, atau hilang untuk setiap barang.
5. Sistem merekonsiliasi seluruh unit sebelum menetapkan status Selesai dan memperbarui kapasitas layak pinjam.

## 7. Kebutuhan fungsional dan kriteria penerimaan

Kriteria untuk fitur direncanakan berlaku sebagai syarat implementasi berikutnya, bukan klaim bahwa fitur sudah lulus.

| ID | Kebutuhan | Kriteria penerimaan |
| --- | --- | --- |
| FR-01 | Katalog publik | Data barang/ruang berasal dari API; pencarian dan filter barang bekerja; keadaan memuat, kosong, dan gagal ditampilkan jelas |
| FR-02 | Keranjang | Pengguna dapat menambah, mengubah, dan menghapus barang; jumlah harus integer positif dan tidak melebihi batas total katalog; perubahan belum mengunci stok |
| FR-03 | Sesi dan peran | Akses internal diverifikasi backend; peran tidak dapat ditentukan oleh payload pengguna; logout berhasil mengakhiri sesi serta membersihkan draf terkait |
| FR-04 | Validasi pengajuan | Pengajuan memiliki 1–100 jenis barang unik, waktu valid, akhir setelah awal, waktu mulai baru tidak di masa lalu, dan keperluan maksimal 150 karakter |
| FR-05 | Penyimpanan pengajuan | Header, seluruh detail, serta metadata yang dikirim tersimpan dalam satu transaksi; kegagalan satu bagian membatalkan seluruh penulisan |
| FR-06 | Retry aman | Kunci sama dengan payload sama mengembalikan hasil sebelumnya; kunci sama dengan payload berbeda menghasilkan konflik tanpa pengajuan tambahan |
| FR-07 | Metadata formulir | Dukungan field mengikuti capability backend; metadata yang diterima dapat dibaca kembali; draf berisi metadata tidak dibuang diam-diam jika backend belum mendukungnya |
| FR-08 | Peminjaman Saya | Mahasiswa hanya melihat pengajuan sendiri; nomor, status, periode, barang, dan metadata yang tersimpan tetap konsisten setelah refresh |
| FR-09 | Dashboard Admin | Daftar, detail, statistik, filter, dan pagination membaca database; pengajuan multi-barang dihitung satu kali sebagai pengajuan |
| FR-10 | Jadwal publik | Jadwal menampilkan alokasi agregat tanpa identitas peminjam; rentang API maksimal 31 hari; nilai ketersediaan belum terverifikasi ditampilkan sebagai belum diketahui |
| FR-11 | Penolakan Admin | Hanya Admin dapat menolak pengajuan Menunggu; alasan wajib, aktor/waktu/versi tercatat; retry tidak menggandakan audit atau mengubah stok |
| FR-12 | Verifikasi inventaris | Pemeriksa berwenang mencatat hasil rekonsiliasi fisik beserta bukti, waktu, dan revisi; jumlah belum diperiksa atau konflik data tidak dianggap kapasitas sah |
| FR-13 | Persetujuan Admin | Kapasitas dihitung ulang saat transaksi; seluruh barang disetujui dan dialokasikan bersama atau seluruhnya gagal; dua keputusan bersamaan tidak boleh menghasilkan alokasi berlebih |
| FR-14 | Serah terima | Hanya Petugas berwenang dapat menyerahkan pengajuan Disetujui; jumlah dan waktu aktual tercatat; pengambilan ulang tidak menggandakan transaksi |
| FR-15 | Pengembalian | Jumlah baik/rusak/hilang direkonsiliasi per barang; status Selesai hanya setelah seluruh unit dipertanggungjawabkan; unit rusak/hilang tidak otomatis kembali menjadi layak pinjam |
| FR-16 | Audit dan riwayat | Perubahan operasional mencatat aktor, waktu server, status sebelum/sesudah, dan alasan relevan; koreksi tidak menimpa riwayat tanpa jejak |
| FR-17 | Capability demo publik | Endpoint pengajuan publik tersedia hanya jika diaktifkan server demo; keberhasilan menampilkan nomor dari backend; server biasa tidak menerima pengajuan publik |
| FR-18 | Bukti pengambilan | Jika QR diaktifkan, server memverifikasi pengajuan dan status aktual; isi QR tidak menjadi otoritas untuk jumlah, identitas, atau perubahan status |

### 7.1 Data formulir

| Field | Aturan |
| --- | --- |
| Identitas mahasiswa | Diambil dari sesi backend; bukan nama/ID pemilik yang dapat diganti melalui payload |
| Nama dan email publik demo | Wajib, masing-masing maksimal 100 karakter; email memiliki format valid; bukan verifikasi identitas |
| Barang dan jumlah | ID unik, jumlah integer positif, barang ditemukan pada katalog |
| Mulai dan kembali | Input WIB, dikirim sebagai ISO UTC kanonik |
| Keperluan | Wajib, maksimal 150 karakter |
| Nomor telepon | Wajib pada payload lengkap; 8–15 digit dengan awalan `+` opsional |
| NIM / ID peminjam | Opsional, maksimal 40 karakter; bukan bukti verifikasi institusional |
| Program studi / unit | Opsional, maksimal 120 karakter |
| Nama kegiatan | Wajib pada payload lengkap, maksimal 120 karakter |
| Lokasi kegiatan | Wajib pada payload lengkap, maksimal 160 karakter |
| Deskripsi kegiatan | Maksimal 1.000 karakter; opsional untuk mahasiswa, wajib pada pengajuan publik demo |
| Konfirmasi informatif | Payload lengkap memerlukan versi `submission-info-v1` dan persetujuan `true`; waktu dicatat server |

Pengajuan dasar mahasiswa tanpa metadata tambahan tetap didukung oleh kontrak yang ada. Konfirmasi informatif menjelaskan bahwa pengajuan menunggu pemeriksaan dan belum menjadi reservasi; konfirmasi ini bukan persetujuan atas kebijakan resmi kampus.

## 8. Aturan bisnis

### 8.1 Status pengajuan

| Status database | Label | Makna |
| --- | --- | --- |
| `menunggu` | Menunggu | Pengajuan diterima, belum diputuskan, tidak mereservasi stok |
| `disetujui` | Disetujui | Paket telah disetujui dan, pada implementasi target, memiliki alokasi sah |
| `dipinjam` | Dipinjam | Barang telah diserahkan dan masih menjadi tanggung jawab peminjam |
| `selesai` | Selesai | Pengembalian dan kondisi seluruh unit telah direkonsiliasi |
| `ditolak` | Ditolak | Pengajuan ditolak Admin dengan alasan pada implementasi target |
| `dibatalkan` | Dibatalkan | Pengajuan dibatalkan sesuai kebijakan yang masih perlu ditetapkan |

Transisi target:

```text
menunggu → disetujui → dipinjam → selesai
menunggu → ditolak
menunggu / disetujui → dibatalkan [setelah kebijakan ditetapkan]
```

- Pengajuan baru selalu berstatus `menunggu`.
- Perubahan langsung dari Menunggu menjadi Dipinjam atau Selesai tidak diizinkan.
- Keterlambatan merupakan kondisi turunan dari tenggat dan pengembalian aktual, bukan status terminal.
- Berakhirnya periode rencana tidak membuktikan barang sudah kembali.
- Membatalkan draf formulir berbeda dari membatalkan pengajuan yang sudah tersimpan.
- Transisi keputusan dan transaksi Gudang di atas belum aktif pada aplikasi utama.

### 8.2 Kapasitas dan alokasi

1. `stok_total` adalah jumlah inventaris tercatat, bukan jumlah yang pasti tersedia.
2. Kapasitas layak pinjam harus berasal dari pemeriksaan fisik dan rekonsiliasi kondisi, fasilitas, serta pemakaian yang belum selesai.
3. Ketersediaan dihitung dari kapasitas sah dikurangi puncak alokasi bersamaan pada periode yang diminta.
4. Periode menggunakan interval `[mulai, selesai)`; dua periode yang hanya bersentuhan di batas tidak dianggap overlap.
5. Satu barang gagal memenuhi kapasitas menyebabkan persetujuan seluruh paket gagal.
6. Pengajuan atau persetujuan tidak mengurangi `stok_total` untuk menyimulasikan reservasi; alokasi dan inventaris harus dibedakan.
7. Nilai belum terverifikasi tetap `null`/belum diketahui, bukan nol atau stok total.
8. Persetujuan, pembatalan, pengembalian, serta perubahan kondisi harus mengikuti aturan transaksi yang konsisten agar kapasitas tidak diperhitungkan dua kali.

### 8.3 Kebijakan yang belum ditetapkan

Durasi maksimum, batas pengajuan per peminjam, jam pengambilan, tenggat pemeriksaan Admin, pembatalan, perpanjangan, sanksi keterlambatan, dan tanggung jawab barang hilang/rusak belum menjadi aturan resmi produk.

## 9. Kebutuhan nonfungsional

| ID | Area | Kebutuhan dan penerimaan |
| --- | --- | --- |
| NFR-01 | Otorisasi dan privasi | Hak akses diperiksa backend; mahasiswa hanya mengakses miliknya; jadwal publik tidak memuat nama, email, keperluan, atau nomor pengajuan |
| NFR-02 | Autentikasi | Password disimpan sebagai hash; sesi menggunakan cookie HttpOnly/SameSite; mutasi berbasis sesi memverifikasi Origin dan CSRF; sesi tidak sah ditolak |
| NFR-03 | Integritas | Penulisan paket atomik, relasi data valid, dan retry aman; target keputusan menggunakan pemeriksaan versi serta audit dalam transaksi yang sama |
| NFR-04 | Pemulihan kesalahan | Gagal jaringan menampilkan pesan dan opsi coba lagi; formulir/keranjang tidak hilang akibat kegagalan submit; sukses hanya ditampilkan setelah konfirmasi backend |
| NFR-05 | Responsivitas | Alur utama dapat digunakan pada lebar 320, 390, 768, dan 1440 piksel tanpa konten penting terpotong atau kontrol tidak terjangkau |
| NFR-06 | Aksesibilitas | Form memiliki label dan pesan kesalahan; navigasi dapat memakai keyboard; modal mengelola fokus; status tidak disampaikan melalui warna saja |
| NFR-07 | Kejelasan waktu | UI menyebut WIB; API menggunakan UTC kanonik; waktu legacy yang ambigu tidak dipakai sebagai dasar persetujuan tanpa rekonsiliasi |
| NFR-08 | Operasional | Rilis operasional menggunakan penyimpanan persisten dan prosedur backup/restore yang diuji; restart demo memang menghapus data demo |
| NFR-09 | Kinerja | Ukur waktu respons katalog, pengajuan, dan daftar Admin pada volume yang disepakati; target latensi dan concurrency ditetapkan sebelum rilis, belum diklaim sebagai SLA |

## 10. Data dan batas teknis

### 10.1 Entitas utama

- **Pengguna dan sesi:** identitas, peran, status aktif, serta otorisasi.
- **Barang:** kode, nama, jenis, satuan, dan stok total tercatat.
- **Ruangan dan fasilitas:** kapasitas ruang, lokasi, status operasional, serta relasi fasilitas.
- **Peminjaman dan detail barang:** nomor, peminjam, periode, keperluan, status, serta jumlah tiap barang.
- **Informasi pengajuan:** kontak, kegiatan, dan konfirmasi informatif bila migrasi tersedia.
- **Pengembalian dan detail kondisi:** struktur data tersedia; transaksi operasional belum terintegrasi.
- **Audit keputusan, baseline kapasitas, dan alokasi:** kontrak/prototipe pengembangan berikutnya.
- **Identitas pengajuan publik demo:** data khusus demo, bukan model identitas publik final.

### 10.2 Implementasi saat ini

- Frontend: React 18, TypeScript/JavaScript, Vite 6, dan Tailwind CSS 4.
- Backend: Node.js dengan HTTP native dan `node:sqlite`; dokumentasi menjalankan proyek menggunakan Node.js 22.13.1 atau lebih baru.
- Database aktif yang didukung backend: SQLite. Dump MySQL/MariaDB tersedia sebagai artefak proyek, tetapi adapter MariaDB belum aktif.
- Demo: SQLite dalam memori dengan 12 barang dan satu ruangan sintetis.
- Database existing: kemampuan pengajuan mengikuti migrasi/schema yang benar-benar tersedia; migrasi pada satu database tidak berarti semua lingkungan sudah mendukungnya.

### 10.3 Kelompok API

| Area | Endpoint utama | Kondisi |
| --- | --- | --- |
| Katalog | `GET /api/catalog` | Publik |
| Sesi | `POST /api/login`, `GET /api/me`, `POST /api/logout` | Sesuai autentikasi dan perlindungan mutasi |
| Pengajuan mahasiswa | `POST /api/loans`, `GET /api/loans/mine`, `GET /api/loans/:id` | Mahasiswa terautentikasi; baca terbatas pemilik |
| Capability form | `GET /api/loans/form-options` | Mahasiswa terautentikasi |
| Pengajuan demo publik | `GET/POST /api/public-loans` | Khusus konfigurasi server demo |
| Admin | `GET /api/admin/loans`, `/api/admin/loans/:id`, `/api/admin/loans/stats`, `/api/admin/loans/readiness` | Admin terautentikasi |
| Jadwal | `GET /api/schedule` | Publik, agregat satu resource per request |
| Keputusan | `POST /api/admin/loans/:id/approve`, `/api/admin/loans/:id/reject` | Masih mengembalikan blokir 503 setelah pemeriksaan akses |

## 11. Tahapan pengembangan

| Tahap | Hasil yang dituju | Syarat selesai |
| --- | --- | --- |
| A — Baseline pengajuan | Katalog, keranjang, pengajuan, Peminjaman Saya, dan pembacaan Admin konsisten | Akses mahasiswa diputuskan; kemampuan schema jelas; pengajuan dapat dibaca kembali pada lingkungan tujuan |
| B — Penolakan Admin | Penolakan dengan alasan, audit, versi, dan retry aman | Satu keputusan sah per versi; alasan dapat dibaca pemilik; konflik dan replay teruji |
| C — Kapasitas dan persetujuan | Baseline inventaris, alokasi paket, serta persetujuan | Rekonsiliasi sah; transaksi atomik; perebutan unit terakhir dan approve-vs-reject teruji |
| D — Operasional Gudang | Serah terima, pengembalian, dan kondisi per barang | Tidak ada transaksi ganda; unit rusak/hilang tertangani; kapasitas dan riwayat konsisten |
| E — Ekspansi | Ruangan, QR, dokumen, notifikasi, atau pengguna tambahan | Cakupan dipilih tim; aturan domain, identitas, dan kontrak data disepakati |

Estimasi waktu dan penanggung jawab tiap tahap ditetapkan tim setelah meninjau PRD ini.

## 12. Ketergantungan dan keputusan terbuka

| ID | Keputusan / ketergantungan | Dampak |
| --- | --- | --- |
| D-01 | Siapa pemilik produk dan pemberi persetujuan aturan peminjaman? | Menentukan otoritas kebijakan dan prioritas |
| D-02 | Bagaimana mahasiswa memperoleh akun dan masuk dari UI? | Menentukan akses pengguna baru ke pengajuan dan riwayat |
| D-03 | Apakah pengajuan publik akan menjadi fitur operasional? Bagaimana verifikasi dan pelacakannya? | Demo tanpa login belum menyelesaikan identitas atau riwayat publik |
| D-04 | SQLite atau MariaDB sebagai database operasional? | Menentukan adapter, migrasi, locking, dan pengujian deployment |
| D-05 | Siapa yang memverifikasi stok, dan bagaimana fasilitas/perbaikan dihitung? | Menentukan kapasitas sah sebelum persetujuan |
| D-06 | Bagaimana pengembalian parsial, keterlambatan, kehilangan, dan koreksi ditangani? | Menentukan ledger pengembalian dan kapasitas berikutnya |
| D-07 | Kapan pembatalan atau perpanjangan diizinkan? | Menentukan hak aktor, transisi status, dan pelepasan alokasi |
| D-08 | Dokumen apa yang diperlukan, berapa batas ukuran dan retensinya? | UI menyebut kandidat 10 MB dan identitas, sedangkan sandbox memakai PDF opsional 2 × 2 MiB; keduanya belum menjadi kebijakan operasional |
| D-09 | Apakah publikasi metadata jadwal telah disetujui? | Menentukan cakupan jadwal publik saat peluncuran |
| D-10 | Berapa skala pengguna, target respons sistem, dan jam layanan Admin/Gudang? | Menentukan uji beban serta target layanan yang realistis |

## 13. Penerimaan rilis

### 13.1 Baseline pengajuan

- [ ] Katalog, pencarian, filter, detail, dan keranjang berjalan pada desktop serta mobile.
- [ ] Pengajuan valid tersimpan atomik dengan nomor dan status Menunggu.
- [ ] Pengiriman ulang tidak menghasilkan pengajuan ganda.
- [ ] Pengajuan mahasiswa dapat dibaca kembali oleh pemilik dan Admin sesuai hak akses.
- [ ] Metadata tambahan hanya dikirim jika backend mendukungnya.
- [ ] Jadwal dan stok tidak memberi klaim ketersediaan yang belum terverifikasi.
- [ ] Lingkungan demo dan database persisten memiliki perilaku yang dijelaskan dengan benar.
- [ ] Akses masuk mahasiswa untuk lingkungan tujuan telah ditetapkan dan diverifikasi.

### 13.2 Tambahan untuk rilis operasional penuh

- [ ] Penolakan dan persetujuan memenuhi FR-11 sampai FR-13.
- [ ] Skenario keputusan bersamaan, kapasitas kurang, dan rollback paket lulus.
- [ ] Serah terima dan pengembalian memenuhi FR-14 sampai FR-16.
- [ ] Tidak ada unit rusak/hilang atau peminjaman terlambat yang otomatis dianggap tersedia.
- [ ] Aturan operasional kritis dan database tujuan sudah ditetapkan.
- [ ] Backup/restore serta pemulihan kegagalan diuji pada lingkungan yang mewakili rilis.

Daftar ini merupakan target penerimaan; kotak yang belum dicentang tidak menyatakan semua fitur terkait belum ada.

Perintah verifikasi yang sudah disediakan proyek:

```sh
npm run build
npm run test:backend
npm run test:read-models
npm run test:checkout
npm run test:integration
npm run test:activation
```

Suite `test:activation` mencakup pengujian migrasi dan prototipe terisolasi. Kelulusan suite tersebut tidak otomatis mengaktifkan keputusan Admin, dokumen, atau verifikasi kapasitas pada aplikasi utama. Pengujian tambahan untuk alur Gudang dan fitur baru diperlukan saat implementasinya tersedia.

## 14. Referensi dan pemeliharaan

- [README](README.md) — ringkasan dan cara menjalankan proyek.
- [Status Sprint 2](docs/SPRINT2_STATUS.md) — lingkungan, kemampuan, dan batas integrasi.
- [Laporan integrasi frontend–backend](docs/FRONTEND_BACKEND_INTEGRATION_REPORT.md).
- [Kontrak keputusan Admin dan jadwal](docs/BACKEND_SESSION3_REPORT.md).
- [Laporan aktivasi form](docs/SPRINT2_FORM_ACTIVATION_REPORT.md).
- [Rencana dokumen dan kapasitas](docs/DOCUMENTS_AND_CAPACITY_ACTIVATION_PLAN.md).
- [Tanggung jawab peran](ROLE_RESPONSIBILITIES.md) — referensi alur awal; klaim prototipe perlu dicocokkan dengan implementasi terbaru.
- [Server aplikasi](backend/server.mjs), [pengajuan demo](backend/public-loans.mjs), dan [runner demo](tools/run-demo.mjs).
- [Form pengajuan](src/app/screens/LoanFormScreen.tsx), [validasi dasar](src/app/loan-validation.mjs), dan [validasi metadata](src/app/loan-form-validation.mjs).

Jika dokumen lama berbeda dengan kode saat ini, bagian status PRD mengikuti kode yang diperiksa saat penyusunan. Perubahan aturan bisnis yang belum disahkan tetap dicatat sebagai usulan atau keputusan terbuka. Perbarui PRD ketika cakupan, aturan, capability, atau kriteria penerimaan berubah.
