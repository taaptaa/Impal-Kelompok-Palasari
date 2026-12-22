# Use case SmartLend Fase 1

[PRD kanonis v1.1](PRD.md) · [Diagram use case](diagrams/SMARTLEND_V2_USE_CASE.puml). Tiga aktor target: Peminjam tanpa login, Admin, dan Petugas Inventaris & Fasilitas. UC-15 tetap tertunda sampai SOP pembatalan disahkan. ID UC-01–30 dipertahankan.

## Indeks dan keterlacakan tiap use case

| ID | Nama (aktor) | FR; AC utama |
|---|---|---|
| UC-01 | Jelajahi katalog (Peminjam) | 001,003,036; AC-01,27,38 |
| UC-02 | Lihat detail barang (Peminjam) | 002,004; AC-38 |
| UC-03 | Lihat detail ruangan (Peminjam) | 036,037; AC-COMB-02 |
| UC-04 | Kelola rencana (Peminjam) | 045,048; AC-COMB-01..05 |
| UC-05 | Tambah/hapus/perbarui barang (Peminjam) | 012,046; AC-COMB-01,11 |
| UC-06 | Pilih/ganti ruangan (Peminjam) | 037,047; AC-COMB-05 |
| UC-07 | Atur jadwal (Peminjam) | 012,037,045; AC-COMB-03,06 |
| UC-08 | Pilih kategori/subjenis (Peminjam) | 005..007; AC-02..06 |
| UC-09 | Isi identitas (Peminjam) | 008..011; AC-03..06,35 |
| UC-10 | Isi kegiatan (Peminjam) | 013,014; AC-11 |
| UC-11 | Unggah dokumen (Peminjam) | 015,016,033; AC-07..10,14 |
| UC-12 | Tinjau dan setuju (Peminjam) | 017,018,034; AC-12 |
| UC-13 | Kirim pengajuan (Peminjam) | 019..021,048,049; AC-13,18,19,AC-COMB-01..04,13 |
| UC-14 | Cek status (Peminjam) | 021,022,035; AC-16,25,34,AC-COMB-10 |
| UC-15 | Minta pembatalan (Peminjam) [TERTUNDA] | 030; AC baru setelah SOP |
| UC-16 | Autentikasi Admin (Admin) | 023; AC-20 |
| UC-17 | Lihat antrean (Admin) | 024; AC-21 |
| UC-18 | Periksa dokumen (Admin) | 024,033; AC-15,21 |
| UC-19 | Verifikasi kelayakan (Admin) | 024,040,050; AC-31,AC-COMB-07 |
| UC-20 | Periksa ketersediaan (Admin) | 004,026,037,053; AC-22,37,AC-COMB-06,09 |
| UC-21 | Setujui (Admin) | 025,026,050,053; AC-29,32,AC-COMB-06,07,09 |
| UC-22 | Tolak dengan alasan (Admin) | 025; AC-21 |
| UC-23 | Lihat audit/riwayat (Admin) | 032; AC-21,32 |
| UC-24 | Autentikasi Petugas (Petugas) | 027; AC-28 |
| UC-25 | Lihat kewajiban disetujui (Petugas) | 027,051; AC-23,AC-COMB-08 |
| UC-26 | Siapkan barang (Petugas) | 028,051; AC-36 |
| UC-27 | Konfirmasi serah-terima (Petugas) | 028,051; AC-23,36 |
| UC-28 | Catat return/kondisi (Petugas) | 029,051,052; AC-24,33,AC-COMB-08,14 |
| UC-29 | Catat penyelesaian ruang (Petugas) | 051,052; AC-COMB-02,08 |
| UC-30 | Laporkan rusak/hilang dan kondisi (Petugas) | 029,051; AC-24,AC-COMB-14 |
| UC-31 | Kelola katalog/jadwal dan pantau pemenuhan (Admin) | 042,054,060; AC-F1-09/12 |
| UC-32 | Periksa awal dan tandai ruang siap (Petugas) | 055; AC-F1-01/03 |
| UC-33 | Catat penggunaan dan pemeriksaan akhir (Petugas) | 055,056; AC-F1-02/10 |
| UC-34 | Tindak lanjuti insiden (Petugas; pemantauan Admin) | 056,060; AC-F1-02/04 |
| UC-35 | Tinjau antrean dan buka WhatsApp (Admin) | 008,058,059; AC-F1-05/07/11 |
| UC-36 | Konfirmasi kirim manual (Admin) | 058,059; AC-F1-07/08 |

## Spesifikasi utama

**UC-04/05/06/07 Kelola rencana.** Tujuan: menyiapkan bundle satu kegiatan. Prasyarat: katalog dapat dibaca; pemohon tidak perlu akun. Pemicu: pilih barang/ruang. Sukses: setiap item unik dengan jumlah positif; 0..1 ruang, jadwal kegiatan dan interval anak relevan; rencana belum memesan. Alternatif: pilih item sama memperbarui jumlah; ruang kedua diganti setelah konfirmasi; perubahan jadwal membatalkan hasil indikatif. Gagal: kosong/jumlah nol/interval terbalik diblokir. Pascakondisi: state sementara, bukan pengajuan. Aturan SL-BR-019..021; keamanan: ID/kuantitas tidak dipercaya server; AC-COMB-04/05/11.

**UC-08..12 Form bersama.** Tujuan: satu identitas, kegiatan, dokumen dan consent untuk bundle. Prasyarat: rencana tidak kosong. Pemicu: lanjut ke form. Sukses: pilih dua kategori dan salah satu lima subjenis, isi nama, nomor WhatsApp ternormalisasi, email serta NIM bila mahasiswa/nama instansi bila wakil, nama dan deskripsi kegiatan, unggah identitas gambar <=10 MB, proposal PDF <=10 MB bila ada, tinjau ringkasan dan centang consent tidak terpilih default. Alternatif: ganti subjenis membersihkan field yang tak relevan; proposal absen diterima. Gagal: file invalid, deskripsi kosong, consent tak dicentang. Pascakondisi: data belum persisten. Aturan SL-BR-001..005; keamanan: dokumen privat dan tidak di browser storage persisten; AC-02..12,17,35,AC-COMB-12/15.

**UC-13 Kirim.** Aktor utama Peminjam; pendukung SmartLend backend dan penyimpanan privat yang **diusulkan**, bukan existing. Prasyarat: rencana nonkosong, semua field/dokumen/consent valid. Pemicu: klik Kirim. Sukses: server memvalidasi input anonim dan membatasi abuse (bukan login), mengecek ulang setiap detail dan jadwal, staging dokumen privat, transaksi satu snapshot, satu induk, 0..n barang, 0..1 ruang, metadata/consent, audit; commit; finalisasi berkas; keluarkan satu referensi dan satu kode rahasia acak melalui konfirmasi privat setelah berhasil. Alternatif: room-only nol barang; barang-only nol ruang; jenis barang sama digabung; retry memakai idempotency key. Gagal sebelum commit: rollback DB aktif dan kompensasi staging. Hasil commit ambigu: rekonsiliasi dengan idempotency key. Gagal finalisasi sesudah commit: tidak boleh rollback transaksi yang sudah komit; tahan keterlihatan/hasil sukses dan pulihkan atau kompensasikan lewat strategi yang belum difinalkan; retry tidak membuat induk baru. Tidak mengeluarkan referensi sukses sebelum dokumen wajib siap. Pascakondisi sukses `menunggu`, tanpa jaminan alokasi saat pending. Aturan SL-BR-017,019,020, BRD-03; keamanan: validasi server, idempotency, storage privat, anti-spam; AC-13,18,19,AC-COMB-01..04,13,16.

**UC-14 Cek status.** Aktor Peminjam. Prasyarat: transaksi sukses, referensi dan kode akses rahasia acak diterima. Pemicu: permintaan cek status. Sukses: server memverifikasi hash kode, membatasi percobaan dan mengembalikan keputusan, progres per komponen, kondisi yang layak dipublikasikan, tenggat WIB dan jumlah sisa tanpa PII. Alternatif: rahasia hilang memerlukan SOP pemulihan melalui bukti terverifikasi, bukan referensi saja. Gagal: kombinasi invalid atau rate limit memberikan respons seragam tanpa konfirmasi keberadaan, PII atau dokumen. Pascakondisi: audit akses tanpa mencatat rahasia, tidak ubah pengajuan. Retensi/pemulihan masih terbuka. SL-BR-014; AC-16,25,34,AC-COMB-10.

**UC-21/22 Keputusan Admin.** Aktor Admin terautentikasi. Prasyarat: `menunggu`, dokumen dapat diperiksa privat, hak server valid. Pemicu: Admin memilih setujui/tolak. Sukses: tinjau seluruh identitas/kegiatan/detail, kelayakan, kondisi layak, kapasitas/kalender; satu keputusan dicatat, alasan wajib saat tolak. **[DISEPAKATI R0.5]** setuju all-or-nothing dengan cek ulang dan alokasi semua sumber daya pada approval dalam transaksi atomik. Alternatif: dokumen belum terverifikasi memerlukan SOP klarifikasi; satu item/ruang tak tersedia memblokir approval dan tetap `menunggu`, Admin dapat memutuskan penolakan beralasan atau tindak lanjut sesuai SOP. Gagal: dua Admin bersaing atau izin gagal, status tetap dan tidak ada alokasi parsial. Pascakondisi: `disetujui` atau `ditolak`, audit aktor/waktu/alasan. Petugas/Super Admin tidak dapat memutuskan. SL-BR-006,010,018,023; AC-21,22,28,29,32,AC-COMB-06/07/09.

**UC-26/27 Persiapan dan serah-terima.** Aktor Petugas terautentikasi. Prasyarat: induk disetujui. Petugas menyiapkan tiap barang, mengecek fisik/kondisi dan menandai `Siap Diambil` secara operasional, bukan menyetujui lagi. Setelah peminjam datang dan penanggung jawab diverifikasi sesuai SOP, catat waktu, Petugas dan jumlah per detail; induk berlangsung [istilah USULAN]. Alternatif: room-only melewati proses pickup barang. Gagal: barang/identitas tak cocok, ditahan tanpa perubahan alokasi atau status serah-terima; pickup ulang ditolak/idempoten. Pascakondisi: kewajiban pengembalian terbuka; alokasi tidak dihitung kedua kali. Lokasi/jam/wakil pengambil menunggu SOP. SL-BR-012, FR-028/051; AC-23/36.

**UC-28/30 Return dan insiden.** Aktor Petugas. Prasyarat: anak barang pernah diserahkan. Pemicu UC-28: pengembalian fisik; pemicu UC-30: laporan rusak/hilang, yang juga mungkin terjadi **tanpa** return fisik. Sukses: per jenis hitung jumlah yang sungguh kembali dan kondisi (baik, rusak, atau perlu pemeriksaan); catat peristiwa idempoten, hanya unit baik yang sah masuk stok layak; catat insiden terpisah untuk unit hilang tanpa menciptakan return fiktif; tutup induk hanya jika semua kewajiban anak beres [DISEPAKATI]. Alternatif: parsial/rusak/hilang tetap terbuka atau diresolusikan menurut SOP, room-only tidak melewati return barang. Gagal: return melebihi diserahkan/return ulang ditolak, tanpa double release. Pascakondisi: audit petugas/waktu/kondisi/insiden. SL-BR-013,022, SL-FR-029/052; AC-24,33,AC-COMB-08/14.



**UC-15 Pembatalan [TERTUNDA].** Hak pemohon, jendela waktu, verifikasi kepemilikan, apakah sudah aktif dapat dibatalkan, dan pelepasan sumber daya harus disahkan; diagram menunjukkan opsi, bukan tombol aktif. FR-030; acceptance test baru setelah keputusan.

**UC-29 Penyelesaian ruangan.** Aktor Petugas Inventaris & Fasilitas. Prasyarat: penggunaan aktual dan pemeriksaan akhir sudah dicatat. Pemicu: catat penyelesaian. Alur utama: verifikasi catatan dan blocker, catat penyelesaian ruang, proyeksikan induk. Alternatif: barang masih di luar atau insiden barang terbuka, ruang selesai dan induk tetap terbuka. Gagal: inspeksi akhir atau penyelesaian insiden ruang belum sah. Pascakondisi: audit ruang dan status yang terpisah. SL-BR-022,025; SL-FR-051,052,055; AC-COMB-02/08, AC-F1-02.

**UC-31 Kelola katalog dan pemantauan.** Aktor Admin. Prasyarat: autentikasi dan hak server. Pemicu: buka master atau pantau induk. Alur utama: pantau dua komponen, insiden, jadwal dan tenggat; perubahan master memeriksa dampak terhadap alokasi lalu dicatat. Alternatif: sumber daya sedang teralokasi mencegah mutasi yang membatalkan hak existing secara diam-diam. Gagal: versi/izin salah menolak perubahan. Pascakondisi: perubahan sah dan audit tersimpan. SL-BR-009,010,024,026; SL-FR-042,054,060; AC-F1-09/12.

**UC-32 Pemeriksaan awal dan kesiapan ruang.** Aktor Petugas. Prasyarat: reservasi disetujui. Pemicu: cek kesiapan lokasi. Alur utama: catat kondisi tiap fasilitas terpasang atau komponen ruang, aktor/waktu, lalu tandai siap jika hasil layak. Alternatif: temuan tidak layak dicatat sebagai blocker dan dilaporkan. Gagal: siap tanpa inspeksi ditolak. Pascakondisi: kesiapan sah membentuk tugas WhatsApp Admin. SL-BR-025/026/029; SL-FR-055; AC-F1-01/03.

**UC-33 Penggunaan dan pemeriksaan akhir ruang.** Aktor Petugas. Prasyarat: ruang siap untuk mulai, penggunaan aktual tercatat untuk inspeksi akhir. Pemicu: penggunaan dimulai atau berakhir secara fisik. Alur utama: catat mulai/akhir aktual dan kondisi akhir, eskalasi insiden bila ada. Alternatif: no-show/akses terhalang menunggu SOP. Gagal: waktu jadwal lewat tidak membuat bukti penggunaan. Pascakondisi: hasil akhir tersedia untuk UC-29. SL-BR-022/025/027; SL-FR-055/056; AC-F1-02/10.

**UC-34 Tindak lanjut insiden.** Aktor Petugas untuk temuan dan catatan fisik, Admin untuk pemantauan. Prasyarat: insiden tertaut ke detail. Pemicu: hasil pemeriksaan/laporan. Alur utama: catat kondisi/kuantitas/bukti privat, amankan kapasitas dan simpan riwayat tindak lanjut. Alternatif: resolusi oleh pihak berwenang sesuai SOP, kehilangan diselesaikan tanpa penerimaan fiktif. Gagal: bukti yang tidak sah atau tindakan di luar wewenang tidak mengubah kondisi. Pascakondisi: blocker hanya dilepas setelah disposisi, audit memuat aktor/waktu. SL-BR-013/022/026/027; SL-FR-056/060; AC-F1-02/04.

**UC-35 Antrean dan Click-to-Chat.** Aktor Admin. Prasyarat: trigger sah dan kontak WhatsApp ternormalisasi. Pemicu: buka pusat notifikasi atau pilih pengingat. Alur utama: server hitung enam pemicu dan validasi cakupan, Admin memilih, melihat pratinjau, membuka chat dan menekan Kirim di WhatsApp. Alternatif: kontak tidak valid atau pengingat sudah lewat/tuntas, sistem menahan tautan. Gagal: Petugas atau request di luar izin ditolak. Pascakondisi: pembukaan boleh diaudit, belum menandai pengiriman. SL-BR-028–030; SL-FR-058/059; AC-F1-05/07/11.

**UC-36 Konfirmasi WhatsApp.** Aktor Admin. Prasyarat: identitas notifikasi dan akses sah, Admin telah melakukan pengiriman manual. Pemicu: Sudah Dikirim. Alur utama: simpan konfirmasi manual dengan waktu dan aktor. Alternatif: klik ulang memberi hasil yang sama, riwayat tersedia meski jadwal berubah. Gagal: tidak ada trigger atau hak yang valid. Pascakondisi: konfirmasi terdeduplikasi, tanpa tanda terima provider. SL-BR-029; SL-FR-058/059; AC-F1-07/08.

## Spesifikasi pelengkap

| UC | Prasyarat dan pemicu | Jalur utama / alternatif | Pascakondisi dan aturan |
|---|---|---|---|
| UC-01–03 | Publik membuka katalog/detail | Sistem menyajikan item atau ruang, kondisi dan indikasi jadwal. Data tidak tersedia ditandai jelas. | Data agregat, tanpa PII. SL-BR-001,009,010,014; AC-F1-12 |
| UC-16/24 | Pengelola memilih login | Server verifikasi kredensial dan role, buat sesi scoped. Kesalahan kredensial/role ditolak. | Hak internal sesuai peran; SL-BR-006,012,024 |
| UC-17–20/23 | Admin sah membuka antrean, dokumen, pengecekan atau audit | Tampilkan paket, akses dokumen privat tercatat, evaluasi per detail dan audit. Dokumen invalid atau kondisi konflik ditunjukkan. | Tidak ada keputusan sampai UC-21/22 dan tanpa akses publik; SL-BR-006,014,018,021 |
| UC-25 | Petugas sah memilih menu tugas | Backend mengembalikan pekerjaan barang atau ruang yang sudah disetujui. Tampilkan kosong jika tidak ada. | Hanya data sesuai kebutuhan operasional; SL-BR-012,024 |

