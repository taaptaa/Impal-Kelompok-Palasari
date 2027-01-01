# Change Request: Gerbang Jenis Peminjam Barang

## Tujuan

Menyelaraskan alur peminjaman barang SmartLend dengan kebijakan bahwa barang hanya dapat diajukan oleh mahasiswa atau dosen/pegawai Telkom University. Pengguna umum tetap dapat membuka Katalog Ruangan dan memilih Sewa Umum.

## Cakupan yang disetujui

- Pengguna umum tidak perlu login. Login hanya untuk Admin dan Petugas/Pengelola.
- Keranjang barang hanya menampilkan dan mengubah ringkasan. Dialog pilihan peminjam dibuka setelah tombol **Isi Form Peminjaman** ditekan saat keranjang berisi barang.
- Peminjam barang hanya `student` atau `staff`. Kategori umum tidak membuat draft ataupun request barang.
- Mahasiswa wajib mengisi NIM dan program studi serta mengunggah KTM. Dosen/pegawai wajib mengisi NIP/ID pegawai dan unit kerja/fakultas serta mengunggah Kartu Pegawai/ID Card Telkom.
- Bukti identitas menerima JPG, PNG, atau WEBP hingga 10 MB. Proposal tetap mengikuti aturan formulir aktif.
- Perubahan jenis peminjam mempertahankan kontak, data kegiatan, dan proposal; nilai ID, afiliasi, serta file identitas sebelumnya dikosongkan.
- Admin dapat meninjau jenis peminjam, ID, afiliasi, dan dokumen lewat endpoint terlindungi. Server memeriksa ulang jenis, ID, afiliasi, dan file yang diwajibkan sebelum persetujuan.
- Pengajuan sewa umum ruangan tetap berada pada alur Katalog Ruangan dan tidak digabungkan dengan pengajuan barang.

## Dampak spesifikasi

Aturan NIP/ID pegawai dan unit kerja/fakultas berubah dari keputusan yang sebelumnya terbuka atau bersifat opsional menjadi **wajib**. Persyaratan yang sama berlaku pada NIM dan program studi mahasiswa. Alur aplikasi, validasi API, data pengajuan, tampilan Admin, dan kasus uji harus memakai aturan tersebut.

## Penyesuaian dokumen

Lampiran SKPL dan DUPL versi Word tidak tersedia di direktori proyek ini. CR ini menjadi catatan perubahan untuk diterapkan pada revisi SKPL dan DUPL berikutnya; CR ini tidak menyatakan bahwa file Word eksternal telah diedit.

Pada revisi SKPL, perbarui kebutuhan fungsional pemilihan jenis peminjam, validasi field identitas dan afiliasi yang wajib, dokumen KTM/Kartu Pegawai, penolakan peminjam umum, dan hak akses dokumen Admin.

Pada revisi DUPL, tambahkan skenario positif mahasiswa dan dosen/pegawai, skenario penolakan input kosong/spasi, file salah format atau lebih dari 10 MB, kegagalan akses dokumen tanpa sesi Admin, serta penolakan persetujuan ketika data atau berkas wajib tidak lengkap.

## Kriteria penerimaan

1. Membuka Keranjang tidak langsung menampilkan form atau dialog peminjam.
2. Tombol Isi Form Peminjaman membuka pemilihan tanpa pilihan otomatis.
3. Mahasiswa dan dosen/pegawai masuk ke tahap Informasi pada wizard empat tahap.
4. Umum hanya melihat penjelasan dan dapat menuju Sewa Umum di Katalog Ruangan.
5. Perubahan jenis membersihkan ID, afiliasi, dan file identitas lama tanpa menghapus data umum.
6. API menolak kategori umum, identitas kosong, afiliasi kosong, serta berkas wajib yang tidak valid.
7. Dokumen identitas hanya dapat diambil oleh Admin; persetujuan memeriksa ulang kelengkapan data.
