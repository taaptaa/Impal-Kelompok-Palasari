# Traceability SmartLend Fase 1

[PRD kanonis v1.1](PRD.md) · [Aturan bisnis](SMARTLEND_V2_BUSINESS_RULES.md) · [Use case](SMARTLEND_V2_USE_CASE_SPECIFICATIONS.md) · [ID diagram](SMARTLEND_V2_ACTIVITY_AND_SEQUENCE.md) · [ERD](SMARTLEND_V2_ERD.md) · [Peta API/lokus](SMARTLEND_V2_SYSTEM_OVERVIEW.md)

Nomor pendek pada tabel dibaca dengan prefiks kolomnya. Rentang inklusif. Keputusan target dan penerimaan di tabel tidak merupakan hasil uji. F2 = data/API, F3 = publik, F4 = Admin, F5 = Petugas, F6 = QA.

## Matriks kebutuhan target

| Kelompok dan sumber | SL-FR | SL-BR | UC | Diagram dan entitas | API / layar / fase | Penerimaan |
|---|---|---|---|---|---|---|
| Katalog, kondisi dan kalender agregat, v0.5 dan Fase 1 | 001–004,036,037,039,054 | 001,009,010,014,025,026 | 01–03,07,20 | A1, B2, ER: BARANG, RUANGAN, FASILITAS_RUANGAN, BLOKIR_RUANGAN, ALOKASI_BARANG, RESERVASI_RUANGAN | Katalog dan query ketersediaan publik, F2–3 | AC-01, AC-22, AC-27, AC-37, AC-38, AC-COMB-02/06, AC-F1-03/12 |
| Identitas, kegiatan, kategori, dokumen, consent, v0.5 dan Fase 1 | 005–011,013–019,033–035,038 | 001–005,007,014,017,030 | 08–13,18 | A1, A2, ER: SNAPSHOT_PEMOHON, DOKUMEN, CONSENT, AKSES_STATUS | Submit/staging, formulir, audit berkas privat, F2–4 | AC-02–12, AC-14–19, AC-25, AC-34/35, AC-COMB-12/15/16, AC-F1-11 |
| Rencana, tiga varian, submit idempoten dan tanda terima, v0.5 | 012,020,021,045–049 | 007,008,017,019,020,021,023 | 04–07,13 | A1, A2, ER: PEMINJAMAN, DETAIL_BARANG, DETAIL_RUANGAN, REQUEST_IDEMPOTENSI | Submit paket dan ringkasan, F2–3 | AC-13, AC-18/19/26, AC-COMB-01–05/11/13/16, AC-R11A-07 |
| Kelayakan kategori dan klarifikasi, v0.5 | 024,040,041 | 006,014,015,021 | 18–20 | B1, B2, ER: SNAPSHOT_PEMOHON, DOKUMEN, BARANG, RUANGAN | Pengajuan Admin dan eligibility di katalog, F2–4; aktivasi SOP | AC-21, AC-30/31, AC-COMB-07/12 |
| Otorisasi, keputusan dan alokasi atomik, v0.5 dan Fase 1 | 023,025–027,032,050,053 | 006,009–012,018,021,023,024 | 16–24 | B1, B2, S, ER: AKUN_INTERNAL, KEPUTUSAN, ALOKASI_BARANG, RESERVASI_RUANGAN, AUDIT_EVENT | Keputusan/Admin, login staff, F2/4/5 | AC-20–23, AC-28/29/32/37, AC-COMB-06/07/09, AC-R11A-01–03/08, AC-F1-03/09 |
| Persiapan, serah terima, return dan insiden barang, v0.5 dan Fase 1 | 028,029,051,056 | 012,013,022,024,026,027 | 25–28,30,34 | C1, C2, S, ER: EVENT_BARANG, RINCIAN_EVENT_BARANG, UNIT_BARANG, INSIDEN | Persiapan/handover/return, menu Barang, F2/5 | AC-23/24/33/36, AC-COMB-14, AC-R11A-04/09, AC-F1-04 |
| Ruang, inspeksi dan penyelesaian gabungan, Fase 1 | 051,052,055,056 | 010,012,022,025–027 | 25,29,32–34 | C1, C2, S, ER: EVENT_RUANGAN, ITEM_INSPEKSI_RUANGAN, INSIDEN | Operasi ruang/insiden; menu Ruangan dan status induk, F2/3/5 | AC-COMB-02/08/14, AC-R11A-05, AC-F1-01–04/10 |
| Cek Status privat dan waktu, v0.5 dan Fase 1 | 021,022,031,035,057 | 007,014,022,028,030 | 14 | D, S, ER: AKSES_STATUS, PEMINJAMAN, DETAIL_BARANG, DETAIL_RUANGAN | Verifikasi dan status publik, F2–3 | AC-16/25/34, AC-COMB-10, AC-R11A-06, AC-F1-05/06 |
| Pengelolaan master dan pemantauan, Fase 1 | 042,054,060 | 006,024–028 | 31,34 | B2, C2, ER: BARANG, RUANGAN, BLOKIR_RUANGAN, INSIDEN, AUDIT_EVENT | Master, jadwal, pengajuan, insiden Admin, F2/4 | AC-20/21, AC-F1-03/09/12 |
| WhatsApp manual, enam pemicu dan dua pengingat, Fase 1 | 008,031,058,059 | 028–030 | 35,36 | E, ER: SNAPSHOT_PEMOHON, NOTIFIKASI_WHATSAPP, AUDIT_EVENT | Queue/open/confirm Admin, F2/4 | AC-F1-01/05/07/08/11 |
| Pembatalan, v0.5 | 030 | 011,022 | 15 | S, ER: PEMINJAMAN, ALOKASI_BARANG, RESERVASI_RUANGAN | [TERTUNDA] sampai SOP; API/tombol belum direncanakan aktif | AC-F1-13 |
| Batas pembayaran/SSO, v0.5 dan Fase 1 | 043,044 | 001,016,029 | 04,13,35 | A1, E, ER: CONSENT, NOTIFIKASI_WHATSAPP | Alur anonim, tanpa pembayaran/denda/auto-send, F3/4 | AC-01, AC-F1-07/14 |

Kebutuhan nonfungsional SL-NFR-001–016 mengikuti [PRD §14.1](PRD.md). Aksesibilitas/responsivitas diuji pada F3–6, integritas/konkurensi saat latihan F2, privasi/otorisasi pada F2–6, dan metrik performa setelah baseline yang disepakati. Uji anti-kebocoran artefak dan Git pada F6 harus mencakup perubahan, artefak dan cakupan riwayat yang diotorisasi, tanpa menampilkan nilai rahasia.

## AC R1.1A yang dipertahankan

| ID | Acceptance criteria | Jalur target |
|---|---|---|
| AC-R11A-01 | Dua jenis barang, satu kurang pada approval: tidak ada approval atau alokasi jenis lainnya; tetap menunggu sampai keputusan Admin. | BR-019/020/021/023; UC-05/20/21; Activity B, Sequence B; ERD detail/alokasi |
| AC-R11A-02 | Admin menolak tanpa alasan: ditolak oleh server; dengan alasan: satu keputusan ditolak dan audit aktor/waktu tersimpan. | BR-018/023; UC-22; Activity B, Sequence B; ERD keputusan/audit |
| AC-R11A-03 | Dua Admin menyetujui bersamaan dan stok berubah sesudah submit: hanya transaksi pemenang yang mengalokasikan seluruh paket; pihak kalah tetap menunggu atau membaca keputusan sah, tidak ada double allocation. | BR-009/021/023; UC-20/21; Sequence B; ERD alokasi |
| AC-R11A-04 | Return parsial lintas kunjungan atau rusak/hilang: jumlah tersisa tepat, insiden bukan return fiktif, stok tak layak tidak pulih, induk belum selesai. | BR-013/022; UC-28/30; Activity C, Sequence C; ERD return/insiden |
| AC-R11A-05 | Room-only serta gabungan barang/ruang: tepat satu ruang maksimum, minimal satu detail, tidak ada reservasi sebelum approval; induk selesai hanya setelah seluruh kewajiban. | BR-019/020/022/023; UC-03/04/06/13/29; Activity A/B/C; ERD detail ruang |
| AC-R11A-06 | Referensi tanpa kode akses rahasia ditolak seragam; referensi + kode sah hanya mengembalikan status minimum; rate limit berlaku. | BR-014; UC-14; Sequence D; ERD akses status |
| AC-R11A-07 | Gagal sebelum commit, commit ambigu, retry key sama, dan finalisasi dokumen privat sesudah commit gagal: tidak ada sukses palsu, duplikasi induk, dokumen publik, atau rollback fiktif. | BR-017; UC-13; Activity A, Sequence A; ERD induk/dokumen |
| AC-R11A-08 | Header publik hanya menuju layar/aksi yang ada; login pengelola terpisah; Petugas tidak melihat atau menjalankan approval. Rencana Peminjaman tidak diklaim aktif pada showcase lama. | BR-006/012; UC-04/16/24; UI publik dan legacy |
| AC-R11A-09 | Petugas menyiapkan, mengecek fisik dan menandai Siap Diambil sebelum pickup; aksi itu bukan keputusan Admin kedua dan tidak mengalokasikan ulang. | BR-012/023; UC-26/27; Activity C, Sequence C; ERD persiapan/serah |

## Audit Fase 0 dan skenario master

Baseline lokal `codex/smartlend-demo`, commit dasar `69e9528` dengan modifikasi lokal, pada demo 4181. Audit sebelumnya mencatat 98 tes backend, 7 tes baca/kalender, 16 tes aktivasi terisolasi dan tiga suite browser berhasil, serta uji dua Admin pada stok barang yang memberi satu HTTP 200 dan satu HTTP 409. Hasil di bawah hanya tentang cakupan audit itu. Rancangan Fase 1 belum menjalankan tes fitur target.

| No. | Skenario master | Kriteria target | Bukti Fase 0 |
|---|---|---|---|
| 1 | Submit anonim | AC-01/13, AC-COMB-01 | PASS barang demo |
| 2 | Paket kosong ditolak | AC-COMB-04 | PASS batas jalur demo |
| 3 | Beberapa jenis barang | AC-COMB-01/11 | PASS barang demo |
| 4 | Satu ruang tanpa barang | AC-COMB-02 | PASS submit simulasi. Reservasi belum tersedia |
| 5 | Paket gabungan | AC-COMB-03 | FAIL, belum tersedia |
| 6 | Admin setuju/tolak benar | AC-21/29, AC-R11A-02 | PASS barang, FAIL approval ruang (jalur terblokir) |
| 7 | Alasan wajib | AC-R11A-02 | PASS barang |
| 8 | Stok kurang | AC-22/37, AC-COMB-07 | PASS barang |
| 9 | Konflik jadwal ruang | AC-COMB-06/09 | NOT TESTED, reservasi belum aktif |
| 10 | Dua Admin bersaing | AC-32/37, AC-COMB-09 | PASS barang. Ruang dan paket gabungan belum diuji |
| 11 | Petugas dilarang approval | AC-28, AC-F1-09 | PASS otorisasi barang demo |
| 12 | Periksa dan serah barang | AC-23/36, AC-R11A-09 | PASS alur kesiapan/serah terima demo; inspeksi unit target belum ada |
| 13 | Return parsial | AC-24/33, AC-F1-04 | PASS jumlah agregat per jenis |
| 14 | Rusak tidak menambah stok layak | AC-COMB-14, AC-F1-04 | PASS barang demo |
| 15 | Pemeriksaan awal/akhir ruang | AC-F1-01/02 | FAIL, belum tersedia |
| 16 | Ruang tidak layak tidak dipesan | AC-F1-03 | NOT TESTED, reservasi belum aktif |
| 17 | Dipinjam setelah handover | AC-23, AC-F1-06 | PASS label Dipinjam di demo |
| 18 | Keterlambatan waktu server | AC-F1-05/06 | PASS alokasi menahan unit di luar; FAIL tampilan late/parsial target |
| 19 | Pengingat satu jam | AC-F1-05/08 | NOT TESTED, belum tersedia |
| 20 | Nomor/pesan WA dari pengajuan | AC-F1-07/11 | NOT TESTED, belum tersedia |
| 21 | Buka chat tanpa status terkirim | AC-F1-07/08 | NOT TESTED, belum tersedia |
| 22 | Isolasi pengajuan | AC-16/25/34, AC-COMB-10 | PASS pada token hash barang dan berkas privat. Form referensi + kode serta throttle belum diuji |
| 23 | Penutupan gabungan | AC-COMB-08/14, AC-F1-02/10 | NOT TESTED, operasi gabungan belum ada |
| 24 | Rahasia tidak masuk Git | SL-NFR-003/014, QA artefak dan histori | NOT TESTED untuk histori penuh. Artefak dump/akun demo perlu klasifikasi sebelum commit |

Bukti source yang relevan: [runner demo](../tools/run-demo.mjs), [submit publik](../backend/public-loans.mjs), [decision dan tracking barang](../backend/item-loan-workflow.mjs), [operasi barang](../backend/warehouse-item-operations.mjs), dan [route/gate](../backend/server.mjs). Kondisi berbeda dari status target harus dievaluasi ulang setelah tiap aktivasi.
