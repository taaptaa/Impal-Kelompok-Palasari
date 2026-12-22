# Alur pengguna SmartLend Fase 1

[PRD kanonis v1.1](PRD.md) · [Use case](SMARTLEND_V2_USE_CASE_SPECIFICATIONS.md) · [Diagram](SMARTLEND_V2_ACTIVITY_AND_SEQUENCE.md)

## Peminjam, tanpa login

1. Buka katalog. Lihat kondisi umum, detail fasilitas tetap, kapasitas atau ketersediaan per periode dengan keterangan yang sesuai data. Katalog hanya menampilkan agregat.
2. Susun Rencana Peminjaman: beberapa jenis barang, satu ruang, atau keduanya. Jumlah barang diperbarui pada baris yang sama. Pilihan ruang kedua perlu konfirmasi penggantian. Rencana kosong tidak dapat dikirim.
3. Isi jadwal kegiatan dan interval komponen yang dipilih. Tentukan waktu pengambilan/tenggat barang jika ada dan periode penggunaan ruangan jika ada. Tampilan WIB. Rencana dan pengajuan Menunggu tidak menahan kapasitas.
4. Pilih Civitas (Mahasiswa, Dosen, Staf/Tenaga Kependidikan) atau Umum (Perorangan, Perwakilan Instansi/Organisasi Luar). Isi identitas sekali, nomor WhatsApp dan kontak, NIM bagi mahasiswa atau nama instansi bagi wakil. Kewajiban NIP/unit dan eligibility sumber daya mengikuti register SOP.
5. Isi kegiatan dan deskripsi. Unggah identitas JPG/JPEG/PNG/WEBP ≤10 MB dan proposal PDF opsional ≤10 MB. Baca syarat, periksa ringkasan dan centang persetujuan.
6. Server memvalidasi, menyiapkan dokumen privat, menyimpan satu paket secara idempoten, dan memberikan referensi dan kode rahasia setelah komit serta finalisasi wajib. Pengajuan menjadi Menunggu.
7. Buka Cek Status. Masukkan referensi dan kode yang berbeda. Setelah verifikasi, lihat keputusan/alasan layak disampaikan, progres masing-masing komponen, jadwal, kondisi ringkas dan untuk barang tenggat, sisa serta keterlambatan. Kode/referensi salah mendapat respons umum; percobaan dibatasi.

## Admin

1. Masuk, buka Pengajuan dan tinjau snapshot, kegiatan, identitas privat dan setiap detail. Periksa eligibility, kondisi, stok dan slot.
2. Pilih Setujui atau Tolak (alasan wajib). Server mengecek ulang dan mencatat seluruh paket dan audit dalam satu transaksi. Konflik memberi rincian operasional kepada Admin dan menyisakan Menunggu tanpa alokasi parsial.
3. Pantau target dan kejadian aktual di kedua menu/log, kelola master jadwal/katalog, periksa kendala, tenggat dan insiden. Perubahan master diaudit dan tidak boleh melepas alokasi diam-diam.
4. Buka Pusat Notifikasi. Pilih tindakan yang dipicu oleh approval, penolakan, barang/ruang siap, satu jam sebelum tenggat atau sudah lewat tenggat. Tinjau nomor/pesan, klik Buka WhatsApp, tekan Kirim di WhatsApp, lalu konfirmasi Sudah Dikirim di SmartLend. Pelacakan di website tetap tersedia bila pesan belum dikirim.

## Petugas Inventaris & Fasilitas

| Alur | Urutan dan akhir |
|---|---|
| Barang | Buka tugas disetujui → siapkan dan periksa kondisi → tandai Siap Diambil → cocokkan identitas minimum/referensi saat datang → catat serah terima aktual → periksa dan catat tiap kunjungan return → tindak lanjuti rusak/hilang/perlu inspeksi, sampai jumlah dan blocker tuntas |
| Ruangan | Buka reservasi → inspeksi awal fasilitas terpasang → tandai Siap Digunakan → catat penggunaan aktual → inspeksi akhir → catat temuan dan selesaikan setelah seluruh kewajiban ruang tuntas |
| Gabungan | Referensi sama pada dua menu. Serah terima dan penggunaan masing-masing independen. Bila ruang selesai dahulu, induk tetap terbuka sampai barang dan insiden selesai. Berlaku juga sebaliknya |

## Alur pengecualian

| Pemicu | Tindakan dan hasil |
|---|---|
| Validasi form gagal atau subjenis diganti | Fokus field bermasalah. Hapus data kategori yang tidak berlaku, pertahankan isian umum. Tidak ada transaksi atau alokasi. |
| Submit timeout, gagal sebagian, atau dokumen pascakomit bermasalah | Retry kunci sama. Jika transaksi aktif gagal, rollback. Bila komit ambigu, rekonsiliasi. Setelah komit, tahan tanda sukses sampai pemulihan berkas tanpa induk kedua. |
| Dua Admin bersaing, barang kurang, ruang overlap atau tidak layak | Pemeriksaan atomik menentukan hasil. Tidak mengalokasikan paket sebagian atau otomatis menolak pengajuan yang kalah. |
| Barang/identitas tidak cocok saat pickup | Petugas menahan serah terima dan mengeskalasi. Riwayat audit dipertahankan. |
| Return sebagian, rusak, hilang, atau perlu inspeksi | Simpan riwayat per kunjungan. Hanya barang yang diterima dan layak dilepas untuk dipinjam. Jumlah masih di luar tetap dipantau. |
| Ruang belum siap, no-show, atau inspeksi akhir belum dilakukan | Catat dan eskalasi. Berakhirnya jadwal tidak menyelesaikan ruang. Pembatalan dan akses/kunci mengikuti SOP terbuka. |
| Sisa unit lewat tenggat | Status menampilkan keterlambatan sebagai indikator, bukan mutasi status. Antrean WhatsApp menggunakan jam server dan mengecualikan induk tanpa unit di luar. |
| Admin membuka chat lalu menutup WhatsApp | Tindakan tetap belum dikonfirmasi. Konfirmasi manual berulang menghasilkan satu catatan. |
| Kode akses hilang atau dokumen diminta tanpa hak | Kode yang tidak valid tidak mengungkap keberadaan pengajuan. Pemulihan sah perlu SOP. Akses dokumen ditolak dan diaudit sesuai kebijakan. |
