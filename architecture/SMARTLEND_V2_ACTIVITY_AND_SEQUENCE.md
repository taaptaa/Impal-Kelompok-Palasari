# Indeks diagram SmartLend Fase 1

[PRD kanonis v1.1](PRD.md) · [Lifecycle dan otorisasi](SMARTLEND_V2_SYSTEM_OVERVIEW.md) · [Traceability](SMARTLEND_V2_TRACEABILITY.md)

| ID | Sumber diagram | Jalur dan pengecualian |
|---|---|---|
| UC | [Use case](diagrams/SMARTLEND_V2_USE_CASE.puml) | Peminjam anonim, Admin, Petugas dengan dua kelompok operasi |
| A1 | [Activity submission](diagrams/SMARTLEND_V2_ACTIVITY_SUBMISSION.puml) | Ketiga varian paket, staging privat, retry dan kegagalan finalisasi |
| A2 | [Sequence submission](diagrams/SMARTLEND_V2_SEQUENCE_SUBMISSION.puml) | Peminjam, frontend, API, DB, penyimpanan privat |
| B1 | [Activity approval](diagrams/SMARTLEND_V2_ACTIVITY_APPROVAL.puml) | Hanya Admin, alasan tolak, all-or-nothing dan konflik |
| B2 | [Sequence approval](diagrams/SMARTLEND_V2_SEQUENCE_APPROVAL.puml) | Transaksi DB, recheck per detail, alokasi dan audit |
| C1 | [Activity fulfillment](diagrams/SMARTLEND_V2_ACTIVITY_FULFILLMENT.puml) | Barang, return parsial, dua inspeksi ruang, insiden dan penutupan |
| C2 | [Sequence fulfillment](diagrams/SMARTLEND_V2_SEQUENCE_FULFILLMENT.puml) | Operasi independen dan pemeriksaan induk setelah event sah |
| D | [Sequence tracking](diagrams/SMARTLEND_V2_SEQUENCE_TRACKING.puml) | Verifikasi referensi/kode, rate limit, tampilan aman dan waktu server |
| E | [Sequence WhatsApp](diagrams/SMARTLEND_V2_SEQUENCE_WHATSAPP.puml) | Antrean enam pemicu dan pengingat. Buka tautan, Kirim manual, lalu konfirmasi |
| S | [State dan proyeksi waktu](diagrams/SMARTLEND_V2_PARENT_STATE.puml) | Keputusan, induk, barang, ruang, insiden, waktu sebagai indikator |
| ER | [ERD target](diagrams/SMARTLEND_V2_ERD.mmd) | Relasi, kardinalitas dan kejadian fisik terpisah |

Diagram menggambarkan target pengembangan. Pada kegagalan submit atau konflik approval, hasil bisnis hanya tampak setelah komit yang sah. Retry merekonsiliasi intent yang sama. Pada operasi gabungan, masing-masing komponen berubah mengikuti peristiwa aktual. Pada notifikasi, WhatsApp menerima aksi Admin secara manual. Tanda Sudah Dikirim merekam pernyataan Admin.
