# Aturan bisnis SmartLend Fase 1

[PRD kanonis v1.1](PRD.md) · [Lifecycle](SMARTLEND_V2_SYSTEM_OVERVIEW.md) · [Traceability](SMARTLEND_V2_TRACEABILITY.md)

| ID | Status | Aturan dan akibat yang dapat diuji |
|---|---|---|
| SL-BR-001–005 | [DISEPAKATI] | Peminjam tanpa akun, persis dua kategori dengan lima subjenis. NIM mahasiswa dan nama instansi untuk wakil. Nama/deskripsi kegiatan, consent versioned dan identitas JPG/JPEG/PNG/WEBP ≤10 MB wajib. PDF proposal ≤10 MB opsional. |
| SL-BR-006, 012, 018, 024 | [DISEPAKATI] | Hanya Admin memeriksa dokumen privat dan memutuskan paket, dengan alasan jika menolak. Admin mengelola master/jadwal, memantau dan mengelola WhatsApp. Petugas Inventaris & Fasilitas mencatat operasi fisik terbatas pada paket disetujui melalui menu Barang dan Ruangan. |
| SL-BR-007–008, 017, 019–020 | [DISEPAKATI] | Satu kegiatan, snapshot, consent dan referensi, 0..n barang unik dengan jumlah bulat positif dan 0..1 ruang, total detail >0. Persistensi idempoten; bukti sukses dan rahasia muncul setelah komit dikonfirmasi dan identitas siap privat. Pengajuan valid mulai Menunggu. |
| SL-BR-009–010, 021, 023 | [DISEPAKATI] | Keranjang dan Menunggu tanpa hold. Approval memeriksa kelayakan kategori, kondisi, stok layak sepanjang interval dan ruang. Satu transaksi untuk keputusan, semua alokasi dan audit. Konflik tidak menghasilkan persetujuan sebagian atau status Ditolak. |
| SL-BR-011, 016 | [DISEPAKATI] | Penolakan tidak menahan stok. Pelepasan sah hanya sekali. MVP tanpa pembayaran, deposit, Gmail/SMTP otomatis, WhatsApp otomatis/berbayar dan denda otomatis. |
| SL-BR-013, 026–027 | [DISEPAKATI] | Kondisi umum, kapasitas dan timeline kepemilikan terpisah. Siap Diambil setelah persiapan/inspeksi, serah terima setelah verifikasi. Return aktual per kunjungan termasuk parsial. Barang rusak, dalam perbaikan, tidak layak, hilang atau perlu pemeriksaan tetap ditahan sampai penilaian/disposisi sah. Catatan kondisi tidak otomatis membuktikan tanggung jawab. |
| SL-BR-014, 030 | [DISEPAKATI] | Cek Status memverifikasi hash kode acak dengan referensi dan rate limit di server. Respons gagal seragam, hasil bersifat minimal. Dokumen tetap privat, nomor WA dari snapshot, kode tidak memasuki URL/log/pesan. |
| SL-BR-015; BRD-01–02 | [USULAN]; [KEPUTUSAN TERBUKA] | Kandidat isian eligibility per sumber daya dan kategori. Daftar nyata bagi Umum, tipe dokumen dan data NIP/unit menunggu keputusan. |
| SL-BR-022, 025 | [DISEPAKATI] | Ruang tidak layak pada periode terdampak tidak dapat dialokasikan. Inspeksi awal mendahului siap, penggunaan aktual dan inspeksi akhir mendahului penyelesaian. Semua komponen wajib tuntas dan blocker terselesaikan sebelum induk selesai. |
| SL-BR-028 | [DISEPAKATI] | Waktu server untuk keputusan waktu dan WIB untuk tampilan. Jumlah fisik di luar sesudah serah terima menjadi basis. Satu jam bila 0 < sisa ≤ 60 menit. Terlambat bila sekarang > tenggat. Pengembalian parsial menyisakan jumlah aktif. |
| SL-BR-029–030 | [DISEPAKATI] | Enam pemicu Click-to-Chat di [PRD §11.5](PRD.md). Admin membuka tautan dan menekan Kirim di WhatsApp. Konfirmasi manual terpisah, unik per induk/jenis/revisi tenggat yang relevan, dicatat bersama aktor dan waktu. |
| SL-FR-030, OQ-10/17 | [TERTUNDA]; [KEPUTUSAN TERBUKA] | Pembatalan/no-show, jam/akses/kunci, pickup/wakil dan resolusi insiden memerlukan SOP. Jangan lepas alokasi atau tetapkan kewajiban sepihak. |
| Fase 0 | [EXISTING] | Approval atomik dan proyeksi stok barang demo, return parsial agregat, ruang simulasi, pelacakan token hash. Bukti dan gap di [Traceability](SMARTLEND_V2_TRACEABILITY.md). |

## Konsistensi teknis

- **[USULAN]** Interval setengah terbuka `[mulai, akhir)`. Bandingkan puncak jumlah tumpang tindih per segmen, bukan akumulasi jumlah semua reservasi yang pernah menyentuh interval. Barang masih di luar melewati tenggat tetap menahan kapasitas tanpa perhitungan ganda. Cek kondisi ruang pada periode sekaligus reservasi.
- **[DISEPAKATI]** Submit dan operasi idempoten dengan kunci serta payload terkanonisasi. Keputusan kondisional pada Menunggu, alokasi unik tiap detail, cek konflik dan tulis audit di dalam transaksi approval yang sama. Perlakukan retry identik berbeda dari dua permohonan bersaing.
- **[USULAN]** Staging objek privat dan status pemulihan internal menjembatani transaksi SQL dan objek. Jika hasil commit ambigu, baca ulang kunci sebelum retry. Komit yang telah berhasil membutuhkan pemulihan/kompensasi terkontrol bila finalisasi objek gagal. Admin dan peminjam melihat tanda siap setelah dokumen wajib konsisten.
- **[DISEPAKATI]** Kalender publik menggunakan proyeksi agregat dengan kondisi umum terpisah. Berikan proyeksi minimal khusus satu pengajuan hanya setelah verifikasi.
- **[USULAN]** Jika Admin memilih Buka WhatsApp, Backend memeriksa kembali kelayakan pengingat. Riwayat konfirmasi tersimpan walau pemicu kedaluwarsa atau tenggat berubah. Satu jam/terlambat dapat menghasilkan masing-masing satu notifikasi pada revisi tenggat yang sama.
