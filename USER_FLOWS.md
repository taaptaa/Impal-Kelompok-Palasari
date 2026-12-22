# Alur pengguna SmartLend

[README](../README.md) · [Pengujian](TESTING_GUIDE.md) · [Tanggung jawab peran](ROLE_RESPONSIBILITIES.md) · [Arsip](archive/README.md)

Dokumen ini menggabungkan aturan dari dokumentasi lama dan hasil inspeksi working tree pada 8 November 2026. Tidak ada pengujian browser baru atau perubahan aturan pada source dalam restrukturisasi dokumentasi ini.

## Cara membaca status implementasi

- **Ada di kode lokal:** handler/komponen tersedia, tetapi belum berarti alur dapat dijalankan dari halaman awal atau tersimpan di server.
- **Terblokir/tidak konsisten:** bagian kode belum tersambung atau tidak menyepakati status/data yang sama.
- **Diharapkan:** aturan operasional dari dokumen lama yang belum sepenuhnya diterapkan. Bagian yang saling bertentangan memerlukan keputusan pemilik, bukan penyesuaian source otomatis.

## Data dan batas sesi

[MainApp.tsx](../src/app/screens/MainApp.tsx) menginisialisasi `items` dan `loanRequests` dari [mockData.ts](../src/app/data/mockData.ts). Tidak ada penyimpanan transaksi ke database pada alur ini. Refresh menginisialisasi ulang data. Logout di [App.tsx](../src/app/App.tsx) melepas `MainApp`, sehingga masuk kembali juga memulai state transaksi dari mock.

Pemfilteran riwayat memakai `studentId === user.id`. Login mahasiswa menghasilkan ID `STD001`; registrasi menghasilkan ID acak. Catatan lama bahwa semua mahasiswa melihat semua peminjaman tidak lagi sesuai. Ini tetap pemfilteran demo di frontend, bukan kontrol akses backend.

[Dump SQL](../smartlend_tubes.sql) adalah artefak terpisah. Tabel ruangan dan rekomendasi AI bukan bukti adanya integrasi fitur tersebut. Tipe frontend, ID, dan status tidak boleh dianggap sudah dipetakan ke skema SQL.

## 1. Masuk dan registrasi

**Diharapkan:** pengguna memilih role, masuk, lalu melihat area yang sesuai perannya.

**Ada di kode lokal:**

- [LoginScreen](../src/app/screens/LoginScreen.tsx) memiliki langkah username dan password; keduanya wajib tidak kosong. Handler membentuk objek pengguna dan memanggil `onLogin`, tanpa pemeriksaan credential ke server.
- [RegistrationScreen](../src/app/screens/RegistrationScreen.tsx) memeriksa username minimum 3 karakter, password minimum 6 karakter, dan konfirmasi yang cocok. Handler langsung membentuk pengguna lokal; tidak menyimpan akun untuk login berikutnya.
- Role frontend adalah `student`, `admin`, dan `warehouse`.

**Terblokir:** kondisi awal `App` memiliki `selectedRole = null`. Landing hanya mengubah `currentScreen` menjadi `login/register`. Kedua form mensyaratkan `selectedRole`, sedangkan pemilih role dirender ketika `currentUser` sudah ada. Oleh sebab itu, instruksi lama untuk langsung memilih role dan menjalankan semua dashboard tidak menggambarkan jalur masuk saat ini.

## 2. Pengajuan peminjaman

**Diharapkan:** mahasiswa memilih barang, memeriksa ketersediaan, mengisi jumlah, waktu pinjam/kembali dan keperluan, lalu mengirim permintaan untuk ditinjau admin.

**Ada di kode lokal:**

1. [CatalogScreen](../src/app/screens/CatalogScreen.tsx) menerima inventaris dari `MainApp` dan meneruskan callback pengajuan ke [ItemDetailModal](../src/app/components/ItemDetailModal.tsx).
2. Modal memeriksa tanggal dan keperluan terisi, jumlah minimal 1, tanggal kembali setelah tanggal pinjam, serta jumlah tidak melebihi stok tersedia.
3. `MainApp.handleLoanSubmit` memeriksa item dan stok, membuat ID berbasis panjang daftar, lalu menambah permintaan `pending` ke state.
4. Permintaan baru memiliki `studentId` pengguna sesi dan dapat tampil pada riwayatnya dalam instance `MainApp` yang sama.

**Batas:** pemeriksaan tersebut memakai stok mock saat ini, bukan ketersediaan berdasarkan kalender, reservasi antar-pengguna, atau transaksi database. ID lokal bukan jaminan keunikan global. Kemampuan mengisi tanggal bukan bukti adanya pencegahan bentrok jadwal.

## 3. Review, persetujuan, dan penolakan

**Diharapkan:** admin meninjau identitas, barang, jumlah, tanggal, alasan, dan stok sebelum mengambil keputusan. Persetujuan tidak boleh menyebabkan alokasi melebihi kapasitas.

**Ada di kode lokal** pada [AdminDashboard](../src/app/screens/AdminDashboard.tsx):

- Persetujuan mengubah status menjadi `approved`, mencatat `approvedBy`, `approvedDate`, catatan admin opsional pada `notes`, dan payload QR `SMARTLEND:<loanId>:<itemId>:<quantity>`.
- Penolakan memerlukan alasan tidak kosong dan panjang minimum 10 karakter menurut pemeriksaan `rejectReason.length`. Status menjadi `rejected`, disertai `rejectReason` dan metadata admin.
- Approval/rejection tidak mengurangi stok. Daftar dan hitungan dashboard berubah dalam state lokal.

**Belum diterapkan:** handler approval tidak memeriksa stok atau reservasi sebelum menyetujui. Metadata admin bukan audit trail lengkap dan permanen. Notifikasi persetujuan/penolakan tidak dikirim lewat backend.

Admin juga memiliki tambah/edit/hapus inventaris lokal. Nama, deskripsi, dan total stok minimal 1 diperiksa ketika menyimpan. Ini belum merupakan CRUD database atau jaminan integritas inventaris terhadap seluruh peminjaman.

## 4. QR dan pengambilan

**Diharapkan:** mahasiswa menunjukkan QR peminjamannya; gudang memeriksa identitas, persetujuan, tanggal, jumlah, kondisi fisik, dan ketersediaan sebelum menyerahkan barang. Peminjaman yang belum disetujui atau sudah diambil tidak diproses ulang.

**Ada di kode lokal:**

- [HistoryScreen](../src/app/screens/HistoryScreen.tsx) merender `QRCodeSVG` dari payload loan yang memiliki QR. Ukuran saat diinspeksi 160, bukan 280 seperti catatan lama.
- [WarehouseDashboard](../src/app/screens/WarehouseDashboard.tsx) mencari berdasarkan ID, kecocokan payload QR, atau substring payload. Mode pickup mensyaratkan status `approved`.
- Konfirmasi serah-terima mengubah status menjadi `active` dan mengisi `pickedUpDate`.
- `MainApp.handleUpdateLoan` mengurangi `availableStock` sebesar jumlah loan saat menerima update `active`.

**Batas:** scanner adalah timer yang memilih loan pertama berstatus sesuai mode. Tidak ada pemindaian kamera, token bertanda tangan, expiry QR, atau validasi lengkap tanggal/identitas. Kecocokan substring bukan verifikasi keamanan QR. Pemeriksaan status ada pada alur pencarian gudang, bukan state machine backend yang menjamin transaksi atomik.

## 5. Request pengembalian oleh mahasiswa

**Diharapkan dalam dokumentasi fitur pengembalian:** setelah mengambil barang, mahasiswa mengajukan pengembalian; status `returning` menandai permintaan yang menunggu penerimaan fisik gudang. Permintaan ini belum sama dengan barang sudah dikembalikan.

**Ada di kode lokal:**

- [HomeScreen](../src/app/screens/HomeScreen.tsx) memasukkan loan `approved` maupun `active` ke daftar aktif dan menyediakan konfirmasi pengembalian.
- `MainApp.handleRequestReturn` menerima kedua status tersebut dan menulis `returning` melalui cast `as any`.
- Handler menulis `actualReturnDate` saat request dibuat, bukan `returnRequestDate` seperti contoh dokumen lama.
- Modal Home berisi detail dan petunjuk pengembalian, tetapi tidak merender QR di dalamnya.

**Tidak konsisten:** [LoanStatus](../src/app/types.ts) tidak memuat `returning`. Gudang hanya menerima `active` untuk pengembalian, sehingga request tersebut tidak memiliki jalur penyelesaian yang konsisten. Mengizinkan pengembalian dari `approved` juga bertentangan dengan aturan barang harus sudah diambil. Pemisahan tanggal request dan tanggal penerimaan belum tersedia.

## 6. Penerimaan pengembalian, kerusakan, dan kehilangan

**Diharapkan:** gudang memverifikasi identitas dan loan, menghitung unit, memeriksa fisik, fungsi, dan kelengkapan aksesori, lalu mencatat kondisi. Barang baik dapat tersedia lagi; barang rusak perlu penanganan terpisah; barang hilang tidak dapat dianggap stok fisik yang kembali.

**Ada di kode lokal:** mode return gudang hanya menerima `active`. `handleProcessReturn` mengubah status menjadi `completed`, menulis `actualReturnDate`, dan menyimpan `returnCondition` sebagai `good`, `damaged`, atau `lost`. Handler tidak menyimpan catatan pengembalian dan tidak memvalidasi minimum karakter catatan kerusakan.

| Kondisi | Catatan aturan pada sumber lama | Perilaku kode sekarang |
|---|---|---|
| Baik | Pemeriksaan lengkap; catatan opsional; stok kembali tersedia | `good`; seluruh jumlah ditambah ke `availableStock` |
| Rusak ringan | Catatan wajib; panduan uji menyebut minimum 10 karakter; pisahkan untuk repair | Tidak ada kategori ringan; hanya `damaged`; stok tetap ditambah |
| Rusak berat | Catatan wajib; panduan uji menyebut minimum 20 karakter; jangan menambah stok layak pinjam | Tidak ada kategori berat; hanya `damaged`; stok tetap ditambah |
| Hilang | Dokumen lama kadang menggabungkan kehilangan dengan rusak berat | `lost` tersedia, tetapi stok tersedia tetap ditambah seperti barang baik |

Penambahan stok terjadi di `MainApp` untuk semua update `completed`, tanpa memeriksa kondisi. Belum ada pemisahan `damagedStock/brokenStock`, status repair, biaya kerusakan, penggantian, denda, foto, atau notifikasi otomatis ke teknisi/finance. Nama field pada rancangan lama seperti `returnNotes`, `receivedBy`, `damageFlag`, dan `replacementNeeded` bukan field yang ditulis handler aktif.

### Konflik aturan yang perlu keputusan pemilik

- Dokumen lama memakai dua klasifikasi berbeda: baik/rusak/hilang dan baik/rusak ringan/rusak berat. Kehilangan perlu didefinisikan terpisah dari barang rusak yang masih kembali secara fisik.
- Catatan rusak ringan menyebut stok kembali sekaligus perlu perbaikan. Tentukan apakah unit layak dipinjam selama menunggu repair; kode belum memiliki pemisahan ini.
- Minimum 10/20 karakter pada panduan gudang bertentangan dengan beberapa contoh uji yang lebih pendek. Keduanya dipertahankan di arsip; belum menjadi validasi aktif.
- Aturan tanggal, identitas petugas penerima, biaya/denda, persetujuan penggantian, dan notifikasi pemangku kepentingan memerlukan penetapan sebelum diklaim sebagai fitur.
- Gagasan partial return, pengingat, upload foto, delivery, dan rating pada dokumen lama tetap merupakan gagasan historis, bukan komitmen implementasi.

## Ringkasan status dan stok

| Transisi | Pelaku | Ada di kode lokal | Dampak stok lokal |
|---|---|---|---|
| Pengajuan → `pending` | Mahasiswa | Ya, callback katalog/modal | Tidak berubah |
| `pending` → `approved` | Admin | Ya, handler persetujuan | Tidak berubah; belum ada reservasi |
| `pending` → `rejected` | Admin | Ya, alasan penolakan diperiksa | Tidak berubah |
| `approved` → `active` | Gudang | Ya, pencarian memeriksa status | Dikurangi jumlah loan |
| `approved/active` → `returning` | Mahasiswa | Ditulis handler, tetapi tidak didukung tipe/gudang | Tidak berubah |
| `active` → `completed` | Gudang | Ya, kondisi good/damaged/lost | Ditambah jumlah loan untuk semua kondisi |
| `returning` → `completed` | Gudang | Terblokir oleh pemeriksaan status | Tidak memiliki alur konsisten |

Tipe frontend juga memuat `returned`, tetapi handler yang ditelusuri menggunakan `completed` saat penerimaan. Jangan menyamakan keduanya dengan `returning`.

Untuk stok setelah pickup, kode memilih `out-of-stock` bila hasil tepat 0, `low-stock` bila kurang dari 3, dan `available` selainnya. Setelah completion, kode memilih `low-stock` bila hasil kurang dari 3, selainnya `available`. Batas 3 berarti tersedia pada kedua perhitungan; formula ini belum menjamin stok tidak negatif atau tidak melebihi total.

## Notifikasi dan sinkronisasi

[NotificationScreen](../src/app/screens/NotificationScreen.tsx) menggunakan `demoNotifications` statis meskipun menerima props loan. Toast hanya memberi umpan balik di sesi lokal. Tidak ada bukti pengiriman notifikasi gudang, email, SMS, push, atau sinkronisasi multi-pengguna melalui backend.

Karena state diinisialisasi ulang saat berganti role melalui logout, rangkaian mahasiswa → admin → mahasiswa → gudang dalam panduan lama tidak boleh dilaporkan sebagai alur end-to-end yang berhasil saat ini.

## Sumber historis yang dipertahankan

- [Workflow lama](archive/development-notes/WORKFLOW_GUIDE.md): alur utama, persetujuan/penolakan, pengambilan, dan pemeriksaan fisik.
- [Fitur pengembalian lama](archive/development-notes/RETURN_FEATURE_DOCUMENTATION.md): intent `returning`, tanggal request, modal, serta gagasan lanjutan.
- [Penanganan kerusakan lama](archive/development-notes/WAREHOUSE_DAMAGE_FLOW.md): klasifikasi kerusakan, repair, kehilangan, penalti, dan pencatatan.
- [Tanggung jawab role lama](archive/development-notes/ROLE_RESPONSIBILITIES.md): pembagian kewenangan dan ekspektasi audit trail.
- [Pengujian gudang lama](archive/development-notes/WAREHOUSE_QUICK_TEST.md): validasi catatan dan contoh yang saling bertentangan.
