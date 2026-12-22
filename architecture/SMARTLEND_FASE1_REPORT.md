# Laporan SmartLend Fase 1

**Status dokumentasi: PASS.** Pemeriksaan struktur diagram lulus. Render PlantUML dan Mermaid belum diuji karena renderer lokal tidak tersedia. Fase 1 menghasilkan spesifikasi dan rancangan untuk implementasi berikutnya.

## A–C. Hasil, PRD, dan daftar file

[PRD kanonis v1.1](PRD.md) berlaku sebagai target produk sejak 4 Desember 2026. PRD disusun dari [draf v0.5](../PRD_DRAFT%202.md) yang ditemukan di akar proyek, Audit Fase 0 dan keputusan Fase 1. README dan [PRD v1.0 historis](../PRD.md) menunjuk ke lokasi kanonis. Draf v0.5 dan [draf awal](../PRD_DRAFT.md) dipertahankan tanpa perubahan isi. Persetujuan akademik dan SOP produksi dicatat sebagai keputusan terbuka.

| Perubahan | File |
|---|---|
| Baru | [PRD v1.1](PRD.md), [sequence WhatsApp](diagrams/SMARTLEND_V2_SEQUENCE_WHATSAPP.puml), laporan ini |
| Diperbarui | [Aturan bisnis](SMARTLEND_V2_BUSINESS_RULES.md), [System Overview](SMARTLEND_V2_SYSTEM_OVERVIEW.md), [User Flows](SMARTLEND_V2_USER_FLOWS.md), [Use Case](SMARTLEND_V2_USE_CASE_SPECIFICATIONS.md), [Indeks Diagram](SMARTLEND_V2_ACTIVITY_AND_SEQUENCE.md), [ERD](SMARTLEND_V2_ERD.md), [Desain Fisik SQLite](SMARTLEND_V2_PHYSICAL_DB_DESIGN.md), [Migration Plan](SMARTLEND_V2_MIGRATION_PLAN.md), [Traceability](SMARTLEND_V2_TRACEABILITY.md) |
| Diagram diperbarui | Sepuluh sumber existing untuk use case, activity, sequence, state dan ERD. Semua nama sumber ada di [indeks diagram](SMARTLEND_V2_ACTIVITY_AND_SEQUENCE.md). |
| Penunjuk dokumen | [README](../README.md) dan [PRD v1.0](../PRD.md). Isi PRD lama tetap disimpan dengan penanda sejarah. |

## D–H. Requirement, role dan alur

| Keputusan produk | ID utama dan bukti penerimaan |
|---|---|
| Peminjam anonim, dua kategori dan lima subjenis. Satu set identitas, kegiatan, consent, referensi dan kode rahasia. | SL-FR-001, 005–022, 045–049. AC-02–19, AC-COMB-01–05, AC-F1-11. |
| Admin memiliki master/jadwal, keputusan tunggal, pemantauan dan WhatsApp. | SL-FR-023–026, 042, 050, 053, 058–060. AC-R11A-02/03, AC-COMB-06/07/09, AC-F1-07/09. |
| Petugas Inventaris & Fasilitas memiliki dua menu. Barang melewati pemeriksaan, siap diambil, serah terima aktual, return parsial/lengkap dan tindak lanjut insiden. | SL-FR-027–029, 051, 056. AC-23/24/36, AC-F1-04, AC-COMB-14. |
| Ruangan melewati reservasi, inspeksi awal, kesiapan, penggunaan aktual, inspeksi akhir dan penyelesaian. | SL-FR-036–039, 051, 054–056. AC-F1-01–03/10, AC-COMB-02. |
| Paket gabungan diputuskan satu kali. Induk selesai sesudah semua kewajiban komponen dan blocker tuntas. | SL-BR-019–023, SL-FR-049–053. AC-COMB-03/06–09/14, AC-F1-02/10. |

[Traceability](SMARTLEND_V2_TRACEABILITY.md) memetakan 60 kebutuhan fungsional, 30 aturan bisnis, 36 use case dan 77 kriteria penerimaan ke diagram, entitas, API/layar dan fase. Status 24 skenario master mencatat hasil historis Audit Fase 0. Hasil uji baseline berlaku hanya untuk fitur demo yang diuji saat itu.

## I. Notifikasi WhatsApp

Admin menangani enam pemicu: Disetujui, Ditolak, Barang Siap Diambil, Ruangan Siap Digunakan, satu jam sebelum tenggat barang, dan barang lewat tenggat. Dua pengingat waktu memakai jam server dan jumlah fisik yang masih di luar. Aksi Buka WhatsApp membawa nomor peminjam dan teks. Admin menekan Kirim di WhatsApp, kemudian mengonfirmasi secara manual di SmartLend. Konfirmasi mempunyai audit aktor/waktu dan deduplikasi per induk, jenis dan revisi tenggat terkait. [PRD §11.5](PRD.md) · [Sequence](diagrams/SMARTLEND_V2_SEQUENCE_WHATSAPP.puml)

## J–N. Data, verifikasi, konflik dan pekerjaan lanjutan

| Area | Keputusan dan bukti |
|---|---|
| Desain data | SQLite dipakai untuk target bertahap. Detail barang unik per jenis, detail ruang ≤1, pengajuan tidak kosong, satu keputusan per induk. Alokasi dan reservasi atomik. Pemeriksaan/event terpisah, satu verifier aktif dan notifikasi unik. ERD memiliki 25 entitas dan 34 relasi. [ERD](SMARTLEND_V2_ERD.md) · [Desain fisik](SMARTLEND_V2_PHYSICAL_DB_DESIGN.md) |
| Konflik PRD lama | Login mahasiswa, cakupan barang saja dan pengesampingan kanal eksternal dicatat sebagai sejarah. Target adalah akses publik anonim, ruang/gabungan dan WhatsApp manual. [PRD §2–5](PRD.md) |
| Konflik arsitektur | Role Petugas tunggal mencakup dua menu. Penutupan dengan pemeriksaan semua komponen menggantikan asumsi penutupan barang saja. Jatuh tempo menjadi indikator waktu dan tidak menghapus histori. [System Overview](SMARTLEND_V2_SYSTEM_OVERVIEW.md) |
| Konflik skema | SQLite aktif, desain MySQL/MariaDB historis. Rujukan file migrasi lama dikoreksi dengan migrasi 001 dan 003 yang ada. [Migration Plan](SMARTLEND_V2_MIGRATION_PLAN.md) |
| Keputusan terbuka | Kelayakan Umum, NIP/dokumen kondisional, kapasitas dan jam layanan, kunci dan akses ruang, pickup/wakil/tenggat, pembatalan/no-show, insiden/sengketa di lapangan, retensi/pemulihan status, serta cakupan akademik. [PRD §15.2](PRD.md) |
| Risiko Fase 2 | Reader lama memakai FK akun teknis, return agregat bisa dihitung dua kali, status barang dapat menutup induk terlalu dini, dan reservasi butuh transaksi konflik yang sah. Mulai dengan latihan migrasi aditif di salinan dan bandingkan ID, FK, histori serta kapasitas sebelum aktivasi. [Migration Plan](SMARTLEND_V2_MIGRATION_PLAN.md) |

## O. Pemeriksaan penyelesaian

| Pemeriksaan | Hasil |
|---|---|
| Satu PRD aktif dan tautan lokal dokumen | PASS. Tujuan tautan ada dan dokumen arsitektur merujuk PRD kanonis. |
| ID, pemetaan dan isi | PASS. ID v0.5 dipertahankan. 54 AC v0.5, 9 AC R1.1A dan 14 AC Fase 1 tercakup dalam matriks. Dua role internal, approval paket atomik, dua alur operasional, kondisi, keterlambatan, ruang tidak layak, penutupan induk dan pencatatan WhatsApp manual konsisten di dokumen target. |
| UML dan ERD | PASS pemeriksaan struktur 10 PlantUML dan satu Mermaid, termasuk blok, ID use case dan referensi entitas. Render dengan engine resmi: NOT TESTED. [Indeks diagram](SMARTLEND_V2_ACTIVITY_AND_SEQUENCE.md) |
| Integritas workspace | PASS. Hash 282 file sumber, database, pengujian, alat/config dan draf yang diperiksa sama dengan baseline; HEAD tetap pada commit dasar. Tidak ada SQL migration, perubahan port 4181, restart, commit/push atau pengiriman pesan. |
| Uji fitur target | NOT TESTED di Fase 1. [Bukti Fase 0 dan rencana uji](SMARTLEND_V2_TRACEABILITY.md) tetap dapat ditelusuri. |

Fase 2 telah direncanakan. Pengerjaan pada tahap ini berhenti setelah penyelarasan spesifikasi dan arsitektur.
