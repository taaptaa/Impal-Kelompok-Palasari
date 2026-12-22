sud# SmartLend — Product Requirements Document (PRD)

**Versi:** 0.1 (DRAF — perlu review dan persetujuan)  
**Proyek:** SmartLend / Kelompok Palasari — IF-48-01, Telkom University  
**Tanggal draf:** 8 November 2026  
**Pemilik keputusan:** Tim SmartLend / dosen pembimbing untuk cakupan akademik  
**Dokumen terkait (di repo lokal):** `README.md`, `docs/USER_FLOWS.md`, `docs/ROLE_RESPONSIBILITIES.md`, `docs/TESTING_GUIDE.md`  
**Status:** Belum merupakan spesifikasi final; jangan mulai implementasi hanya dari draf ini.

> **Sumber dan batas bukti:** Draf ini disusun dari laporan IMPAL Week 4, Tugas 5, Week 6, Tugas 7 yang dibagikan, hasil audit OpenCode atas working tree sebelum/selama konsolidasi dokumentasi, dan konsep produk yang disepakati dalam percakapan. Dokumen SKPL/DPPL asli belum dibaca secara utuh dalam penyusunan draf ini; Tugas 7 merujuk SKPL FR-04 dan skenario/sequence-nya. OpenCode **wajib** melakukan rekonsiliasi terhadap `docs/` terbaru dan SKPL/DPPL asli bila tersedia sebelum menetapkan status `Approved`.

## 1. Ringkasan produk

**SmartLend** adalah aplikasi web untuk menemukan, mengajukan, menyetujui, menyerahkan, dan mengembalikan barang inventaris kampus, serta (dalam perluasan cakupan Tugas 5) melakukan reservasi ruangan kampus berdasarkan jadwal. Mahasiswa mendapat informasi inventaris dan perkembangan pengajuan tanpa harus mengandalkan pencatatan manual yang tersebar. Admin memvalidasi pengajuan, sementara petugas inventaris/gudang menangani serah-terima dan pemeriksaan kondisi fisik.

**Prinsip produk:**
- Transparan: jenis barang/ruangan, detail, stok/ketersediaan, dan status peminjaman dapat dilihat dengan jelas.
- Dapat diaudit: identitas peminjam, keputusan admin, waktu, perubahan status, dan kondisi pengembalian tercatat.
- Aman terhadap konflik: backend memastikan kuota barang dan jadwal ruangan tidak dialokasikan ganda.
- Tepat cakupan: pinjaman internal kampus **gratis**; tidak ada checkout pembayaran pada MVP akademik.
- AI tidak boleh menjadi sumber kebenaran stok, jadwal, status, atau persetujuan.

## 2. Landasan akademik dan kategori cakupan

| Sumber | Pernyataan yang didukung | Status terhadap PRD |
|---|---|---|
| **Tugas Week 4 — IMK** | UI login mahasiswa, katalog barang, form pengajuan modal; React/TypeScript/Vite; menggunakan data mock/state, belum backend | Bukti prototipe UI historis |
| **Tugas 5 — Database** | Sistem barang **dan ruangan**; barang portabel versus fasilitas tetap; pinjaman gratis; rancangan 9 tabel dan 45 data contoh, MySQL 8+ | Perluasan model data/target produk; belum bukti integrasi |
| **Tugas Week 6** | Implementasi kelas domain dan demo autentikasi/login terintegrasi terpisah; bisnis peminjaman/persetujuan belum terhubung end-to-end | Bukti modul eksperimen teknis, bukan seluruh aplikasi jadi |
| **Tugas 7** | Use case **Mengajukan Peminjaman Barang**, merujuk SKPL FR-04; validasi, insert header-detail, status `menunggu`, notifikasi admin, rollback saat gagal | Alur acuan untuk requirement pengajuan barang; kode demo terpisah |
| **Audit repository 8 Nov 2026** | UI aktif masih memanfaatkan mock React, login demo, beberapa ketidakkonsistenan status/stock, tidak ada bukti backend terintegrasi pada source aktif | Asesmen implementasi, perlu cek ulang setelah perubahan |
| **Konsep produk tim** | Nuansa Modern Banking + Minimalist SaaS; identitas warna Telkom merah `#BE1E2D`; katalog foto, alur mudah di mobile | Arah pengalaman/desain; spesifikasi detail dibuat terpisah |

**Aturan prioritas sumber:** SKPL/DPPL yang disetujui > tugas terbaru yang secara eksplisit memperluas cakupan > keputusan produk yang disetujui > kode/prototipe sebagai bukti status saat ini. Jika terjadi konflik, catat sebagai keputusan terbuka; jangan diam-diam mengganti sumber lama.

## 3. Pengguna dan kewenangan

| Aktor | Tujuan | Kewenangan target |
|---|---|---|
| **Mahasiswa** | Menemukan barang/ruangan dan meminjamnya untuk kegiatan kampus | Masuk, melihat katalog/detail, melihat ketersediaan jadwal, mengajukan, memantau status, melihat bukti, mengembalikan melalui prosedur |
| **Admin** | Memastikan pengajuan layak dan alokasi tidak bertabrakan | Memeriksa pengajuan, menyetujui/menolak dengan alasan, memeriksa stok/jadwal aktual, mengelola inventaris berdasarkan otorisasi |
| **Petugas inventaris/gudang** | Serah-terima fisik dan pencatatan kondisi | Memverifikasi transaksi siap diambil, menandai barang diserahkan, menerima kembali, mencatat baik/rusak/hilang |
| **Dosen/staf** | Peminjaman internal kampus | **Usulan perluasan aktor**, belum otomatis menjadi role dalam baseline tiga peran |
| **Pengguna eksternal** | Menyewa ruangan publik tertentu | **Di luar cakupan akademik/MVP**; membutuhkan persetujuan requirement, aturan pembayaran, dan legalitas terpisah |

**Batas keamanan:** identitas peminjam berasal dari sesi terautentikasi, bukan ID pengguna yang bebas dikirim lewat form. Admin dan petugas tidak boleh saling mengambil hak akses tanpa aturan tertulis.

## 4. Tujuan, ukuran keberhasilan, dan non-tujuan

### 4.1 Tujuan
1. Pengguna dapat menemukan barang dan mengetahui ketersediaan relevan untuk waktu tertentu.
2. Mahasiswa dapat mengirim pengajuan lengkap dan menerima status yang dapat ditelusuri.
3. Admin dapat memproses pengajuan tanpa menyebabkan kelebihan stok/bentrok jadwal.
4. Petugas dapat memproses serah-terima serta kondisi pengembalian secara konsisten.
5. Alur penting dapat diuji otomatis dan manual, termasuk kegagalan/konflik.

### 4.2 Indikator penerimaan MVP (bukan klaim pencapaian)
- Seluruh alur utama barang dapat dilalui dengan data yang tersimpan dan tidak hilang setelah logout/login.
- Pengajuan yang gagal tidak meninggalkan header/detail/notifikasi parsial.
- Dua persetujuan bersamaan tidak dapat mengalokasikan stok melebihi kapasitas.
- Hak akses dan transisi status invalid ditolak oleh server.
- Pengembalian rusak/hilang tidak otomatis dikembalikan ke stok layak.
- UI dasar dapat digunakan melalui keyboard dan lebar layar mobile.

### 4.3 Bukan tujuan MVP
Pembayaran, marketplace publik, sistem denda otomatis, chatbot generatif, rekomendasi AI produksi, OCR/scan kamera produksi, analitik lanjutan, dan otomasi lintas kampus. Jika komponen mock/SQL sudah memuat istilah tersebut, keberadaannya bukan persetujuan scope MVP.

## 5. Batas rilis

### Rilis A — MVP peminjaman barang (prioritas pertama)
Autentikasi dan role, katalog barang, ketersediaan barang menurut waktu, formulir pengajuan, riwayat/status, persetujuan/penolakan admin, notifikasi dasar, serah-terima, pengembalian, dan perubahan stok yang sah.

### Rilis B — Ruangan dan fasilitas (cakupan Tugas 5)
Katalog ruangan, kapasitas/lokasi/fasilitas tetap, pemilihan rentang waktu, aturan anti-overlap, admin approval, dan opsi barang portabel tambahan tanpa menghitung fasilitas tetap sebagai barang yang dibawa pulang.

### Rilis C — Setelah persetujuan perubahan scope
Akun dosen/staf tambahan, AI rekomendasi/chatbot yang hanya membaca hasil backend, peminjaman/penyewaan eksternal berbayar pada ruangan tertentu, analytics, notifikasi kanal lain.

> Pembagian rilis adalah **rekomendasi manajemen pekerjaan**, bukan penjadwalan resmi dosen atau klaim bahwa ruangan sudah disepakati sebagai MVP awal SKPL.

## 6. Functional Requirements

ID **SL-FR** adalah ID draf PRD ini, **bukan** pengganti nomor FR resmi SKPL.

| ID | Requirement target | Prioritas | Basis | Status implementasi (audit, perlu cek ulang) |
|---|---|---|---|---|
| SL-FR-001 | Autentikasi pengguna dan pengendalian akses berbasis peran | Must | Week 4/6 | Login UI aktif masih simulasi; demo backend Week 6 berada pada paket berbeda |
| SL-FR-002 | Menampilkan daftar dan detail barang portabel yang tersedia untuk dipinjam | Must | Week 4/5/7 | UI katalog mock tersedia |
| SL-FR-003 | Menampilkan ketersediaan/jumlah barang sesuai interval peminjaman | Must | Week 5/7 | Belum terbukti terintegrasi pada frontend aktif |
| SL-FR-004 | Mahasiswa mengajukan peminjaman barang: ID dari sesi, barang, jumlah, mulai/selesai, keperluan | Must | SKPL FR-04 dirujuk Week 7 | Form mock; demo transaksi terpisah |
| SL-FR-005 | Pengajuan disimpan atomik sebagai header + detail dengan status `menunggu` dan notifikasi untuk admin | Must | Week 7 | Implementasi demo lokal; belum end-to-end pada UI aktif |
| SL-FR-006 | Admin meninjau, menyetujui, atau menolak pengajuan beserta alasan | Must | Dok. workflow; konsep | UI berbasis state; validasi stok saat approval belum memadai |
| SL-FR-007 | Sistem melakukan pemeriksaan ulang alokasi stok/jadwal pada titik persetujuan secara atomik | Must | Aturan konsistensi dari Tugas 5/7 | Belum terbukti diimplementasikan |
| SL-FR-008 | Pemohon melihat riwayat dan status permohonan miliknya | Must | Week 4; dok. workflow | Ada UI, tetapi fixture dan status belum persisten |
| SL-FR-009 | Petugas mengonfirmasi penyerahan barang disetujui; status menjadi `dipinjam` | Must | Dok. workflow | UI simulasi; barcode scanner kamera belum nyata |
| SL-FR-010 | Petugas memproses pengembalian, mencatat kondisi `baik/rusak/hilang`, dan stok sesuai kondisi | Must | Tugas 5; dok. pengembalian | Status `returning` dan pengembalian stok masih tidak konsisten |
| SL-FR-011 | Notifikasi status pengajuan/keputusan dan event relevan tampil kepada aktor sesuai haknya | Should | Week 7 | Notifikasi UI contoh statis |
| SL-FR-012 | Menampilkan katalog dan detail ruangan termasuk kapasitas, lokasi, kondisi operasional, fasilitas tetap | Should / Rilis B | Tugas 5 | Ada desain database, belum terbukti UI/API terintegrasi |
| SL-FR-013 | Pengajuan ruangan memvalidasi konflik interval dan status ruangan | Should / Rilis B | Tugas 5 | Belum terbukti terintegrasi |
| SL-FR-014 | Menambahkan barang portabel ke peminjaman ruangan tanpa menghitung dua kali fasilitas tetap | Should / Rilis B | Tugas 5 | Rancangan data |
| SL-FR-015 | Admin mengelola data inventaris sesuai role, beserta status operasional | Should | Week 5; audit UI | Ada CRUD lokal React state; belum database |
| SL-FR-016 | Audit event penting (permohonan, approval, serah-terima, pengembalian) | Should | Kebutuhan akuntabilitas yang direkomendasikan | Belum diverifikasi |

## 7. Business Rules

| ID | Aturan |
|---|---|
| SL-BR-001 | Peminjaman internal kampus gratis; tidak ada pembayaran pada Rilis A/B. |
| SL-BR-002 | Pengajuan baru berstatus `menunggu`; approval hanya dilakukan oleh admin berwenang. |
| SL-BR-003 | Jumlah barang harus bilangan bulat positif dan tidak boleh melebihi stok layak yang masih bebas pada rentang waktu tersebut. |
| SL-BR-004 | Rentang waktu valid: waktu selesai setelah mulai; penentuan aturan hari/jam operasional perlu diputuskan. |
| SL-BR-005 | Barang tetap yang menjadi fasilitas ruangan tidak diajukan sebagai barang portabel mandiri. |
| SL-BR-006 | Ruangan hanya dapat disetujui jika operasional aktif dan interval tidak bertabrakan dengan alokasi yang sudah sah. |
| SL-BR-007 | Approval melakukan recheck ketersediaan dalam transaksi database, karena stok/jadwal dapat berubah sesudah form dibuka. |
| SL-BR-008 | Pengajuan yang gagal tidak boleh menghasilkan data parsial; perubahan status tidak boleh diproses dua kali. |
| SL-BR-009 | Barang rusak atau hilang tidak otomatis kembali menjadi stok yang bisa dipinjam. |
| SL-BR-010 | Mahasiswa hanya melihat transaksi miliknya; admin dan petugas melihat sesuai ruang lingkup kewenangan. |
| SL-BR-011 | Notifikasi mencerminkan kejadian yang berhasil dicatat pada database; bukan status semu. |
| SL-BR-012 | Status bisnis target: `menunggu`, `disetujui`, `ditolak`, `dipinjam`, `selesai`, `dibatalkan`. State `returning` pada UI perlu diputuskan apakah menjadi status resmi atau tahap antarmuka saja. |

**Keputusan terbuka:** masa peminjaman maksimum, persyaratan NIM/email kampus, pembatalan setelah disetujui, keterlambatan, approval ruangan, kewajiban catatan kerusakan, pelaporan barang hilang, dan status `returning`. Jangan menciptakan angka atau penalti tanpa keputusan tim.

## 8. Alur pengguna dan kondisi gagal

### 8.1 Peminjaman barang — alur utama
1. Mahasiswa masuk dan membuka katalog barang portabel.
2. Pengguna memilih barang, rentang waktu, jumlah, dan mengisi keperluan.
3. UI menampilkan hasil cek ketersediaan dari backend.
4. Sistem memvalidasi sesi, role, input, dan stok sesuai interval.
5. Dalam satu transaksi, sistem membuat peminjaman, detail, dan notifikasi admin.
6. Mahasiswa melihat tanda bukti dan status `menunggu`.
7. Admin memeriksa kemudian menerima/menolak; ketersediaan dicek ulang saat approval.
8. Pada peminjaman yang disetujui, petugas memvalidasi dan menyerahkan barang.
9. Setelah digunakan, petugas mencatat pengembalian dan kondisi fisik; status dan stok diperbarui konsisten.

**Jalur gagal:** barang kurang, rentang waktu invalid, sesi tidak sah, pengajuan duplikat, gagal penyimpanan, notifikasi gagal, approval konflik, barang tidak sesuai saat pengambilan, rusak/hilang saat kembali. Pengguna memperoleh pesan yang spesifik tanpa pemrosesan parsial.

### 8.2 Reservasi ruangan — rilis B
Cari ruangan → lihat kapasitas/lokasi/fasilitas → pilih tanggal dan waktu → cek konflik → ajukan dengan keperluan dan (opsional) barang portabel tambahan → persetujuan admin → penggunaan → penyelesaian. Ketersediaan diturunkan dari transaksi waktu, bukan flag statis `available` pada master ruangan.

## 9. Model data (rancangan Tugas 5)

Sembilan entitas utama: `pengguna`, `ruangan`, `barang`, `fasilitas_ruangan`, `peminjaman`, `detail_barang`, `detail_ruangan`, `pengembalian`, `rekomendasi_ai`.

- `peminjaman`: header tunggal untuk peminjaman barang atau ruangan dan actor/waktu/status.
- `detail_barang`: item portabel dan kuantitas.
- `detail_ruangan`: ruangan dan interval terkait.
- `fasilitas_ruangan`: hubungan ruangan dengan barang tetap.
- `pengembalian`: waktu/kondisi.
- `rekomendasi_ai`: rancangan/kemungkinan perluasan; **bukan** bukti rekomendasi AI aktif.

**Catatan implementasi:** rancangan Week 6 memakai skema demo lebih luas (termasuk sesi/notifikasi); Week 7 memakai skema lokal terpisah. Jangan memaksakan langsung penggabungan sembilan tabel Week 5, skema Week 6, dan contoh Week 7 tanpa desain migrasi/normalisasi yang disetujui.

## 10. Nonfunctional Requirements (target/usulan agar dapat diuji)

| ID | Target | Kriteria pemeriksaan |
|---|---|---|
| SL-NFR-001 | Keamanan sesi dan role | Akses endpoint terlindung, password tidak plaintext di produksi, kredensial tidak masuk repo |
| SL-NFR-002 | Integritas transaksi | Insert, approval, perubahan stok, dan return rollback bila ada langkah gagal |
| SL-NFR-003 | Ketepatan ketersediaan | Konflik jadwal dan kapasitas diuji pada batas waktu yang bersebelahan dan permintaan simultan |
| SL-NFR-004 | Aksesibilitas | Navigasi keyboard, label form, pesan error jelas, kontras terbaca, reduced-motion |
| SL-NFR-005 | Responsivitas | Alur katalog → detail → pengajuan dapat digunakan di mobile dan desktop |
| SL-NFR-006 | Observabilitas | Error bisnis dapat ditelusuri tanpa mengekspos data pribadi atau token |

> Angka performa, uptime, ukuran tampilan minimum, dan kebijakan privasi spesifik belum disepakati; catat sebagai open question, bukan janji.

## 11. Acceptance Criteria awal (Given / When / Then)

**AC-01 — Pengajuan berhasil:** Given mahasiswa login dan jumlah barang masih tersedia pada interval yang dipilih, when formulir valid dikirim, then satu peminjaman dan detail tersimpan, status `menunggu`, notifikasi admin tercatat, dan mahasiswa mendapat bukti pengajuan.

**AC-02 — Stok tidak cukup:** Given kuantitas atau interval melebihi barang tersedia, when pengguna mengajukan, then sistem menolak dengan alasan spesifik dan tidak membuat header/detail/notifikasi parsial.

**AC-03 — Gangguan transaksi:** Given operasi penyimpanan mengalami kegagalan, when transaksi dijalankan, then semua perubahan dibatalkan.

**AC-04 — Approval bersaing:** Given dua pengajuan membutuhkan unit yang sama pada interval tumpang tindih, when admin menyetujui hampir bersamaan, then jumlah unit teralokasi tidak pernah melampaui stok layak.

**AC-05 — Otorisasi:** Given mahasiswa mencoba melakukan approval melalui endpoint admin, when permintaan dikirim, then server menolak dan status tetap.

**AC-06 — Persistensi:** Given pengajuan sudah tersimpan, when pengguna logout lalu login kembali, then riwayat/status berasal dari penyimpanan dan tidak kembali ke fixture awal.

**AC-07 — Return rusak/hilang:** Given barang dikembalikan dengan kondisi rusak atau hilang, when petugas menyelesaikan pencatatan, then stok layak tidak bertambah secara keliru dan riwayat kondisi tersimpan.

**AC-08 — Konflik ruangan (rilis B):** Given ruangan sudah dialokasikan pada interval tertentu, when pengajuan lain dengan interval tumpang tindih disetujui, then approval kedua ditolak atau dialihkan sesuai kebijakan yang disetujui.

**AC-09 — Notifikasi:** Given status transaksi berubah berhasil, when peminjam/admin melihat notifikasi sesuai peran, then informasi cocok dengan status persisten, bukan fixture statis.

**AC-10 — Aksesibilitas:** Given pengguna keyboard-only atau prefers-reduced-motion, when menjalani alur penting, then form, fokus, error, modal, dan navigasi tetap dapat digunakan.

## 12. Ketergantungan dan urutan pelaksanaan

1. Finalisasi requirement dan konsistensi istilah/status dari SKPL, DPPL, Tugas 5, dan dokumen `docs/` terbaru.
2. Satukan strategi autentikasi frontend aktif dengan backend dan skema yang akan dipakai.
3. Implementasikan data barang/ruangan dan perhitungan ketersediaan authoritative di server.
4. Implementasikan pengajuan barang atomik (berdasarkan Use Case Tugas 7), approval, riwayat, lalu serah-terima dan pengembalian.
5. Tambahkan ruangan dan cek bentrok sesuai Rilis B.
6. Gunakan Design System/Page Specs baru untuk implementasi UI, bukan mengubah requirement berdasarkan tampilan.
7. Setelah semua kebutuhan inti berjalan, evaluasi fitur AI atau pembayaran sebagai perubahan scope formal.

## 13. Risiko dan keputusan terbuka

| ID | Risiko / pertanyaan | Tindakan sebelum status Approved |
|---|---|---|
| OQ-01 | Apakah SKPL/DPPL resmi hanya barang, sementara Tugas 5 mengusulkan ruangan? | Lacak baseline dan putuskan ruang lingkup akademik vs produk |
| OQ-02 | Apa backend dan DB tunggal yang akan dipakai pada aplikasi React aktif? | Pilih strategi integrasi; jangan mengklaim demo Week 6 terpasang |
| OQ-03 | Apakah peminjam yang valid hanya mahasiswa? | Konfirmasi perluasan dosen/staf sebagai role |
| OQ-04 | Definisi state `returning` dan state akhir rusak/hilang? | Finalisasi state machine dan tabel transisi |
| OQ-05 | Bagaimana stok dialokasikan ketika ada beberapa pengajuan menunggu? | Tentukan kebijakan recheck saat approval |
| OQ-06 | Siapa boleh mengubah status/kuantitas inventaris dan mencatat kehilangan? | Kunci permission matrix |
| OQ-07 | Apakah ada ketentuan keterlambatan, penalti, atau maksimal lama peminjaman dalam dokumen resmi? | Verifikasi dokumen; jangan mengarang biaya |
| OQ-08 | UI screenshot, panduan lama, dan state kode aktif saling bertentangan | Uji browser terbaru; tandai dokumen historis |
| OQ-09 | File `opencode.json` memuat credential plaintext menurut audit | Rotasi jika aktif dan amankan sebelum push; tidak terkait implementasi PRD |
| OQ-10 | Target waktu, indikator kinerja, dan definisi release belum disetujui | Putuskan bersama tim |

## 14. Matriks keterlacakan ringkas

| Kebutuhan | Sumber utama | Implementasi/target |
|---|---|---|
| Login/katalog/form | Week 4 | UI mock; autentikasi terpisah Week 6 |
| Pengajuan barang atomik | Tugas 7, SKPL FR-04 yang dirujuk | Draf Rilis A |
| Admin approval | Alur SKPL/DPPL dan dokumen workflow | Draf Rilis A |
| Pengambilan/pengembalian | Dokumen workflow, Tugas 5 | Draf Rilis A |
| Ruangan/fasilitas | Tugas 5 | Rilis B; sumber SKPL perlu konfirmasi |
| AI rekomendasi | Tabel rancangan Tugas 5 | Belum aktif; tidak di MVP |
| Pembayaran eksternal | Ide pengembangan tim | Di luar scope akademik |

## 15. Kriteria persetujuan PRD

PRD baru dapat berubah dari `Draft` menjadi `Approved` jika:
- Dokumen SKPL/DPPL akademik tersedia dan perbedaan scope sudah diputuskan.
- `docs/USER_FLOWS.md` dan `docs/ROLE_RESPONSIBILITIES.md` terbaru telah direkonsiliasi.
- Setiap requirement diberi pemilik, prioritas, sumber, dan acceptance criteria final.
- Status implementasi diverifikasi pada working tree saat itu, bukan berdasarkan screenshot atau laporan lama saja.
- Tidak ada fitur berbayar/AI yang diam-diam masuk MVP.
- Tim sepakat mengenai state machine dan aturan bentrok stok/jadwal.

**PENTING:** dokumen ini adalah draf product requirement. Tidak menyatakan pekerjaan implementasi telah dilakukan, dan tidak mengotorisasi OpenCode mengubah source code atau database.
