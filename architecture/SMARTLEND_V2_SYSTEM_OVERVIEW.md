# SmartLend Fase 1 — Batas sistem dan lifecycle

[PRD kanonis v1.1](PRD.md) · [Aturan bisnis](SMARTLEND_V2_BUSINESS_RULES.md) · [Diagram](SMARTLEND_V2_ACTIVITY_AND_SEQUENCE.md)

## Modul dan otoritas

| Batas sistem | Tanggung jawab target |
|---|---|
| Frontend publik | Katalog barang/ruang, kondisi umum, indikasi ketersediaan, rencana dan form bersama, tanda terima privat, Cek Status anonim |
| Dashboard Admin | Kelola master barang, ruang, fasilitas dan jadwal. Periksa identitas secara privat, putuskan paket sekali, pantau pemenuhan/insiden/tenggat dan kelola antrean WhatsApp |
| Dashboard Petugas Inventaris & Fasilitas | Satu autentikasi, menu Barang dan Ruangan terpisah. Lihat pekerjaan yang telah disetujui, catat tindakan fisik dan gunakan data minimum untuk pencocokan identitas |
| Backend API | Otorisasi per aksi, validasi, waktu server, transaksi submit/keputusan/operasi, perhitungan ketersediaan, proyeksi status, audit dan antrean notifikasi |
| SQLite dan penyimpanan privat | Transaksi dan fakta bisnis di SQLite. Objek dokumen/bukti melalui penyimpanan privat dengan staging, kontrol per kasus, dan pemulihan |
| WhatsApp | Browser membuka Click-to-Chat. Admin meninjau dan meneruskan pesan secara manual |

**[EXISTING] Fase 0.** Katalog dan checkout barang anonim menggunakan backend SQLite demo di port 4181. Pengajuan ruangan berdiri sebagai simulasi dan tidak memberi reservasi. Persetujuan barang, return parsial, dan pelacakan lewat token hash adalah baseline terbatas. Menu, API, dan status di bawah adalah rancangan target. Batas bukti ada di [Traceability](SMARTLEND_V2_TRACEABILITY.md).

## Keputusan, lifecycle dan proyeksi waktu

| Dimensi | Transisi yang sah | Pemicu dan prasyarat |
|---|---|---|
| Keputusan | Menunggu → Disetujui | Admin. Dalam transaksi yang sama, baca ulang versi, kelayakan tiap detail dan benturan periode. Commit keputusan, stok teralokasi, reservasi ruang dan audit. Konflik/rollback tetap Menunggu |
| Keputusan | Menunggu → Ditolak | Admin dengan alasan wajib dan versi masih sah. Audit dan keputusan commit tanpa alokasi |
| Induk | Menunggu → Disetujui → Berlangsung → Selesai | Submit sukses mencipta Menunggu. Approval memulai pemenuhan. Serah terima aktual barang atau mulai penggunaan aktual ruang memulai Berlangsung. Semua anak tuntas dan seluruh blocker selesai memungkinkan penutupan |
| Induk | Menunggu → Ditolak | Keputusan Admin bersifat terminal. Pembatalan sebelum pemenuhan [TERTUNDA] sampai SOP dan pelepasan idempoten tersedia |
| Barang | Menunggu Persiapan → Dalam Persiapan → Siap Diambil → Sedang Dipinjam → Kembali Sebagian/Pengembalian Lengkap | Hasil persiapan layak, identitas dan referensi cocok saat serah terima, waktu/jumlah aktual diketahui. Return per kunjungan. Penyelesaian kehilangan yang sah dapat menutup kewajiban tanpa return atau pemulihan stok |
| Ruangan | Direservasi → Pemeriksaan Awal → Siap Digunakan → Sedang Digunakan → Pemeriksaan Akhir → Penggunaan Selesai | Petugas mencatat inspeksi awal layak, penggunaan aktual, hasil akhir dan penyelesaian. Jika tidak siap, catat blocker dan tangani sebelum lanjut. Waktu jadwal habis tidak mengubah langkah |
| Insiden | Terbuka → Ditindaklanjuti → Terselesaikan | Catatan kondisi/insiden berada pada komponen terkait. Disposisi sah dan audit diperlukan. SOP penanggung jawab dan sengketa masih terbuka |
| Waktu barang | Indikator mendekati tenggat atau Terlambat Dikembalikan | Barang telah diserahkan dan jumlah fisik masih di luar > 0. Tepat tenggat bukan kategori satu jam atau terlambat. Kondisi waktu dapat tampil bersama Pengembalian Sebagian dan tidak mengubah status tersimpan |

Satu induk memiliki ≥1 detail, dari 0..n jenis barang unik dan 0..1 ruang. Aktivitas cabang berjalan independen. Induk Selesai hanya jika komponen yang ada selesai sesuai kewajibannya dan insiden pemblokir telah tuntas. Proyeksi itu dihitung ulang dalam transaksi operasi atau resolusi yang relevan. Barang rusak/kembali tertahan dapat berhenti dihitung sebagai masih di luar tetapi belum masuk stok layak. Kehilangan tercatat belum menutup kewajiban fisik sampai disposisi sah.

Kompatibilitas: `menunggu/disetujui/ditolak` mendukung pemetaan keputusan jika faktanya ada. `dipinjam` atau `active` hanya mendukung pembacaan barang jika bukti handover terverifikasi. `selesai/completed/returned/returning` lama perlu rekonsiliasi per baris. Jangan menyimpulkan inspeksi, status ruang atau kondisi unit dari enum saja.

## Kontrak konseptual dan layar Fase 2–5

| API/lokus yang direncanakan | Layar dan otorisasi | Batas data dan efek |
|---|---|---|
| `GET /api/catalog/{items,rooms}` dan query ketersediaan | Katalog publik | Master dan kapasitas/jadwal agregat menurut periode, tanpa data pengajuan lain |
| `POST /api/requests/{id}/documents`, `POST /api/requests` | Rencana dan form anonim | Token staging sempit, validasi bytes/tipe/consent, kunci retry, satu paket, tanpa hold |
| `POST /api/request-status/verify`, `GET /api/request-status/{ref}` | Cek Status publik | Kode dalam body. Verifikasi rate-limited menerbitkan bukti serba terbatas atau langsung mengembalikan proyeksi. GET opsional memerlukan bukti server yang terikat pengajuan |
| `GET /api/internal/requests`, `POST /api/internal/requests/{id}/decision`, akses dokumen privat | Pengajuan Admin | Akses dan audit dokumen; approval atomik atau penolakan beralasan |
| `/api/internal/catalog`, `/api/internal/schedules` | Katalog, sumber daya dan jadwal Admin | Tinjau dampak perubahan pada alokasi yang telah sah. Jaga audit dan validasi versi |
| `/api/internal/requests/{id}/prepare`, `/handover`, `/return` | Operasional Barang Petugas | Urutan status, data minimum, waktu aktual dan catatan per jumlah/kunjungan |
| `/api/internal/requests/{id}/room-operation`, `/incidents` | Operasional Ruangan dan Insiden Petugas, monitor Admin | Inspeksi awal/akhir dan insiden per komponen. Penyelesaian memerlukan disposisi sah |
| `GET /api/internal/whatsapp/queue`, `POST /api/internal/whatsapp/{id}/open`, `POST /api/internal/whatsapp/{id}/confirm` | Notifikasi Admin | Hitung pemicu dari data sah, susun preview/tautan, audit pembukaan opsional dan konfirmasi terpisah |

Nama rute dan mekanisme sesi adalah [USULAN]. Kontrak aktif dibuktikan oleh source dan hasil audit. Satu permission matrix di backend berlaku untuk tiap fitur internal. Lihat [desain SQLite](SMARTLEND_V2_PHYSICAL_DB_DESIGN.md).
