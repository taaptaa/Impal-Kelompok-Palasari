# ERD konseptual SmartLend Fase 1

[PRD kanonis v1.1](PRD.md) · [Diagram Mermaid](diagrams/SMARTLEND_V2_ERD.mmd) · [Desain fisik SQLite](SMARTLEND_V2_PHYSICAL_DB_DESIGN.md)

## Entitas dan relasi

Nama dan constraint di sini adalah target. Tabel yang sedang berjalan dicatat terpisah di desain fisik.

| Entitas | Identitas, relasi, dan fungsi | Sensitivitas |
|---|---|---|
| `AKUN_INTERNAL` | PK aktor. Role Admin atau Petugas. Satu aktor dapat memiliki banyak keputusan/kejadian/audit sesuai izin. | Kredensial dan sesi privat |
| `PEMINJAMAN` | PK ID lama dipertahankan, referensi publik unik, interval kegiatan dan fase pemenuhan. 1 snapshot dan 1 consent per paket target yang siap. | Referensi bukan bukti akses |
| `SNAPSHOT_PEMOHON` | PK/FK induk. Kategori/subjenis, nama, WhatsApp internasional, email dan field kondisional. Identitas per kegiatan, tanpa FK login peminjam baru. | Privat |
| `CONSENT`, `DOKUMEN` | Consent PK/FK induk, versi syarat dan notice. Dokumen FK induk, satu identitas wajib, satu proposal opsional, objek privat. | Terbatas, diaudit |
| `BARANG`, `UNIT_BARANG` | Jenis portabel, kondisi master, stok. Unit opsional untuk inventaris yang memang teridentifikasi. Satu barang dapat memiliki banyak unit. | Ringkasan umum publik |
| `RUANGAN`, `FASILITAS_RUANGAN`, `BLOKIR_RUANGAN` | Ruangan memiliki fasilitas terpasang 0..n dan periode blokir 0..n. Fasilitas tidak menjadi detail barang portabel. Blokir menyimpan periode+alasan internal. | Ringkasan umum dan interval agregat publik |
| `DETAIL_BARANG`, `DETAIL_RUANGAN` | Induk memiliki 0..n detail barang (unik pasangan induk/jenis) dan 0..1 detail ruang (induk unik). Minimal satu detail, interval komponen tersendiri. | Dalam lingkup permohonan |
| `KEPUTUSAN` | PK/FK induk 0..1 hingga Admin memutuskan. FK Admin, keputusan, waktu, alasan wajib saat tolak. | Beralasan internal dan proyeksi layak disampaikan |
| `ALOKASI_BARANG`, `RESERVASI_RUANGAN` | Detail → 0..1 alokasi/reservasi inti; riwayat pelepasan atau revisi disimpan dalam audit. Hubungkan ke sumber daya via FK detail. Semua baris paket lahir pada approval atomik. | Agregat publik |
| `EVENT_BARANG`, `RINCIAN_EVENT_BARANG` | Header aksi persiapan, serah terima, return, laporan kehilangan atau disposisi. Banyak baris per event, FK detail barang induk yang sama dan unit bila diketahui. | Hasil ringkas untuk peminjam terkait |
| `EVENT_RUANGAN`, `ITEM_INSPEKSI_RUANGAN` | Banyak event per detail ruang (awal, siap, mulai, berakhir, akhir, selesai). Item inspeksi boleh mengacu fasilitas ruang itu atau komponen generik. | Hasil ringkas untuk peminjam terkait |
| `INSIDEN`, `TINDAK_LANJUT_INSIDEN` | Induk memiliki 0..n insiden. Masing-masing merujuk tepat satu detail barang/ruang pada induk yang sama. Banyak catatan tindak lanjut per insiden, aktor/waktu/disposisi dan bukti privat jika tersedia. | Internal dan proyeksi minimum |
| `AUDIT_EVENT` | Append-only. Mengaitkan induk untuk aksi atas pengajuan, nullable bagi aksi master/sistem. Aktor internal bila ada, jenis aksi dan waktu. | Tanpa data yang tidak dibutuhkan atau rahasia pelacakan |
| `AKSES_STATUS` | 0..n versi verifier per induk untuk histori rotasi, maksimum satu aktif. Hash server dan waktu terbit/status pencabutan. | Kode mentah hanya saat penerbitan melalui kanal privat |
| `NOTIFIKASI_WHATSAPP` | 0..n per induk, unik (induk, jenis, revisi pengingat). Aktor konfirmasi Admin dan waktu optional sebelum konfirmasi. | Internal Admin, tidak menyimpan kode/berkas |
| `REQUEST_IDEMPOTENSI` | Unik lingkup, kunci, fingerprint dan hasil yang terikat ke satu pengajuan/event saat commit. | Internal, tidak menjadi hak Cek Status sendiri |

## Invariant lintas entitas

1. Pembuatan induk yang dapat dilayani, snapshot, consent dan seluruh detail adalah satu transaksi data. Berkas identitas wajib harus siap privat sebelum publik menerima tanda terima.
2. Approval menghitung kapasitas benar untuk seluruh interval dan detail. Keputusan, alokasi/reservasi dan audit commit sebagai paket. Menunggu atau Ditolak tidak menghadirkan alokasi. Persaingan pada ruang, stok dan keputusan ulang diserialisasi.
3. Rincian operasi harus merujuk detail induk yang sama. Unit hanya dapat dicatat terhadap jenis dan detail yang sesuai. Jumlah fisik, temuan kehilangan, disposisi tanpa penerimaan, dan kondisi layak dicatat terpisah.
4. Kuantitas serah terima kumulatif ≤ yang dipersiapkan serta yang disetujui. Pengembalian fisik dan penyelesaian sah tanpa fisik secara kumulatif ≤ jumlah yang diserahkan. Jangan menghitung laporan kehilangan dan penerimaan dalam kapasitas dua kali.
5. Periode/kondisi dan status operasional ruang/jenis barang terpisah. Kondisi ruang, event penggunaan dan periode reservasi merupakan fakta berbeda. Induk selesai hanya setelah komponen selesai dan insiden pemblokir tuntas.
6. Akses status memakai verifier hash dan proyeksi minimal. Kode, consent mentah, nama berkas dan bukti pribadi tidak disalin ke audit atau notifikasi eksternal.

## Legacy dan fakta yang belum diketahui

- `pengguna` aktif masih memuat role teknis mahasiswa dan dipakai sebagai FK peminjaman. `peminjaman.id_peminjam` dipertahankan selama reader lama masih memerlukannya. Akun teknis bersama hanya baseline demo dan bukan identitas bisnis.
- `pengajuan_publik` dan `informasi_pengajuan` dapat menjadi sumber sebagian snapshot. Rekam provenance. Field kategori atau nomor internasional yang belum terbukti tetap kosong untuk baris lama, dengan status perlu review sesuai kontrak transisi.
- `pengembalian` lama adalah agregat satu induk. `operasi_barang` dan `rincian_operasi_barang` memuat kejadian demo yang lebih rinci. Kaitkan kedua representasi bila menggambarkan kejadian sama. Jangan gandakan penerimaan atau isi ID unit/hasil inspeksi yang tak pernah dicatat.
- `fasilitas_ruangan` lama merujuk `barang`, termasuk barang tetap. Pertahankan kunci asal untuk pemetaan saat fasilitas dipisah. `detail_ruangan` simulasi tidak membuktikan reservasi, penggunaan aktual atau inspeksi.
- Token hash demo dan Cek Status target mempunyai kontrak berbeda. Lakukan transisi yang terkontrol sebelum menghentikan akses lama. Lihat [Migration Plan](SMARTLEND_V2_MIGRATION_PLAN.md).
