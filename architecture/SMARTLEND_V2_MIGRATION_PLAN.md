# Rencana migrasi SmartLend Fase 1

[PRD kanonis v1.1](PRD.md) · [Desain fisik](SMARTLEND_V2_PHYSICAL_DB_DESIGN.md) · [Traceability](SMARTLEND_V2_TRACEABILITY.md)

Rancangan aditif untuk latihan Fase 2 pada salinan SQLite. Demo Fase 0 memakai SQLite dalam memori. Dump MySQL/MariaDB historis dan proposal SQL bukan skema runtime. File `001_user_accounts.sql` yang pernah dirujuk tidak ditemukan. Migrasi yang ada ialah [001-loan-submission.sql](../database/migrations/001-loan-submission.sql) dan [003-loan-form.sql](../database/migrations/003-loan-form.sql).

## Pemetaan kompatibilitas

| Kelompok sumber | Target dan perlindungan |
|---|---|
| `pengguna`, `sesi`, `percobaan_login` | Pertahankan ID dan role lama bagi pembaca yang masih bergantung. Terapkan otorisasi Admin/Petugas untuk operasi target. Login mahasiswa dan pseudo-owner demo diaudit sebelum penghentian, tidak dipakai untuk identitas bisnis baru. |
| `peminjaman`, `detail_barang`, `detail_ruangan` | Pertahankan ID, referensi, FK, baris dan status lama. Tambah snapshot dan periode komponen hanya bila ada asal data. Jangan menafsirkan satu interval lama sebagai semua waktu aktual; jangan menafsirkan simulasi ruang sebagai reservasi sah. |
| `pengajuan_publik`, `informasi_pengajuan`, dokumen BLOB demo | Migrasikan hanya field yang benar-benar tersimpan dengan provenance. Simpan kesenjangan kategori/nama organisasi/kontak internasional/versi consent sebagai data historis belum diketahui. Jika ada perpindahan dokumen, verifikasi checksum, kontrol akses dan kesiapan privat sebelum mengganti referensi; data pribadi tidak disalin ke lingkungan uji biasa. |
| `barang`, `ruangan`, `fasilitas_ruangan` | Jaga kode/ID. Pertahankan relasi fasilitas tetap dengan kunci asal. Buat blokir ruang hanya atas dasar informasi sah. Jangan memasukkan barang tetap ke stok portabel atau mengarang identitas unit. |
| `pengembalian`, `detail_pengembalian`, `operasi_barang`, riwayat lama | Bedakan catatan agregat dari event bertanggal. Rekonsiliasi apakah dua sumber merekam penerimaan yang sama. Pemetaan ambigu ditahan untuk review dan tidak dihitung dua kali. Jangan mengarang hasil inspeksi, waktu atau unit. |
| Keputusan, stok/slot dan status historis | Keputusan dan alokasi berfakta dari status+detail existing dapat masuk proyeksi kompatibilitas dengan provenance. Alokasi eksplisit hanya jadi sumber baca setelah rekonsiliasi. Tidak boleh menggabung proyeksi lama dan ledger baru untuk satu unit/periode. Induk gabungan harus didukung sebelum jalurnya dibuka. |
| `alur_peminjaman_barang` dan pelacakan lama | Simpan histori hash. Tautan lama dan secret baru punya kontrak berbeda. Peralihan memerlukan jendela sesuai kebijakan, jalur pemulihan sah, dan uji bahwa akses lama tidak memperluas data. |
| `notifikasi`, `feedback`, `rekomendasi_ai` | Simpan relasi historis. Pusat WhatsApp adalah tabel baru tanpa impor klaim pengiriman historis dari event web. |

## Urutan dan kriteria gerbang

| Tahap Fase 2 yang direncanakan | Pekerjaan | Syarat sebelum maju |
|---|---|---|
| 0. Baseline dan restore | Tentukan sumber/version, buat snapshot aman, inventarisasi tabel/index/FK dan pola join, lakukan uji restore pada salinan. Jangan gunakan dump historis sebagai seed aktif. | Integritas SQLite/FK dan restore berhasil, hitungan per kelompok dan sample anonymized bisa dibandingkan. |
| 1. Perluas skema | Tambah skema ter-version untuk snapshot, detail/interval, consent, dokumen, keputusan, ledger, operasi, inspeksi, insiden, tracking dan WhatsApp. Jaga pembaca lama dan kolom yang masih wajib. | Migrasi idempoten, FK/index valid, uji gagal sebagian tidak mengubah baseline. |
| 2. Backfill terukur | Rekonsiliasi fakta lama per sumber, tandai asal dan kategori belum diketahui. Ulang batch aman. Periksa sisa tanpa handover fiktif, kapasitas layak, dan riwayat. | Jumlah baris, ID, checksum yang sesuai, FK dan saldo layak terverifikasi. Anomali memiliki daftar dan keputusan. |
| 3. Submit dan otorisasi | Validasi paket, objek privat, idempotensi per scope, kontrol Admin/Petugas, tracking referensi + kode. Simpan kontrak lama secara terbatas saat transisi. | Uji barang-only, ruang-only, gabungan, kosong, format dokumen, retry ambigu, kegagalan pascakomit dan isolasi data. |
| 4. Keputusan dan cutover stok | Jalankan proyeksi target dalam mode banding di salinan. Transaksi tulis mengikat keputusan dan semua sumber daya. Pilih satu sumber stok per cohort. | Perbandingan periode berdampingan/overlap, stok, dua Admin/koneksi, ruang tak layak dan rollback seluruh paket lulus. |
| 5. Operasi dan monitoring | Aktifkan event pemenuhan, pemeriksaan ruang, resolusi insiden dan penutupan atomik. Queue WhatsApp membaca status server yang sah setelah sumber operasional stabil. | Uji dua urutan penyelesaian gabungan, return parsial/idempoten, ruang tanpa inspeksi, kehilangan, batas satu jam, rate limit dan konfirmasi manual. |
| 6. Rekonsiliasi final | Audit reader lama, semua referensi, counts dan event, lalu pertimbangkan penghentian kontrak lama dan constraint tambahan dalam perubahan tersendiri. | SOP terkait disetujui sesuai aktivasi, kompatibilitas dan pemulihan teruji. |

## Kegagalan, rollback, dan laporan latihan

- Sebelum cutover: hentikan percobaan, pertahankan baseline dan gunakan restore salinan yang diuji. Rerun data staging hanya dengan kunci yang sama. Laporkan anomali asal data, bukan interpolasi.
- Setelah ada transaksi target: jangan restore mundur sehingga menghapus keputusan/pengembalian sah. Hentikan writer yang bermasalah, pertahankan jejak dan rekonsiliasi sebelum rollback reader atau perbaikan maju. Jika perlu menonaktifkan fitur, pertahankan jalan akses aman transaksi yang sudah ada.
- Catat checksum salinan, hitungan, FK check, uji reapply/rollback, selisih kapasitas dan pemeriksaan transaksi konkurensi. Pastikan tidak ada promosi environment tanpa gerbang yang berlaku. Manfaat perpindahan engine baru dipertimbangkan setelah kebutuhan konkurensi/ops yang terukur.

## Risiko implementasi pertama

FK `id_peminjam` wajib dan join lama dapat membuat peminjam anonim hilang dari reader. Return agregat kombinasi dengan event dapat membuat stok pulih dua kali. Proyeksi penutupan barang demo dapat menutup induk sebelum urusan ruang beres. Uji konflik dan penutupan dua komponen sebelum jalur gabungan dipakai. Pembentukan reserve ruang, status fisik dan proyeksi reminder harus bertumpu pada data yang sah.
