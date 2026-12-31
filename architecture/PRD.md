# SMARTLEND — PRODUCT REQUIREMENTS DOCUMENT (PRD)
## Sistem Peminjaman Barang dan Pengajuan Reservasi Ruangan Kampus

**Versi:** 1.1 — Fase 1  
**Tanggal:** 4 Desember 2026  
**Proyek:** SmartLend — Kelompok Palasari, IF-48-01, Telkom University  
**Pemilik keputusan produk:** Kelompok pengembang; keputusan akhir cakupan akademik dikonfirmasi bersama dosen  
**Status:** **Kanonis aktif untuk target pengembangan**. Keputusan produk yang berlaku ditandai [DISEPAKATI]. Persetujuan akademik, SOP kampus, dan pelepasan produksi memerlukan keputusan tersendiri.  
**Basis revisi:** [PRD v0.5](../PRD_DRAFT%202.md), Audit Fase 0 pada `69e9528` dengan perubahan lokal, dan keputusan produk Fase 1. [PRD v1.0 di akar proyek](../PRD.md) dan [draf awal](../PRD_DRAFT.md) disimpan sebagai riwayat.  
**Sifat dokumen:** Spesifikasi perilaku produk. Status implementasi, peta pengujian, dan batas bukti ada di [Traceability](SMARTLEND_V2_TRACEABILITY.md). Rancangan sistem ada di [System Overview](SMARTLEND_V2_SYSTEM_OVERVIEW.md), [ERD](SMARTLEND_V2_ERD.md), dan [Migration Plan](SMARTLEND_V2_MIGRATION_PLAN.md).

> **Keputusan inti yang telah disampaikan tim:** peminjam **tidak diwajibkan registrasi, login, atau SSO** untuk melihat layanan atau mengirim permohonan. Pilihan kategori utama pada formulir hanya **(1) Civitas Akademika Telkom University** dan **(2) Umum**. Civitas mencakup mahasiswa, dosen, dan staf/tenaga kependidikan. Umum mencakup masyarakat perorangan dan wakil instansi/organisasi luar. Kategori peminjam bukan role autentikasi. Dalam MVP hanya **Admin** dan **Petugas Inventaris & Fasilitas** yang login sebagai pengelola; **Admin saja** memutuskan persetujuan administratif, sedangkan Petugas menangani operasional barang dan ruangan. Super Admin bukan role wajib atau pemberi persetujuan dalam MVP. Surat Proposal Kegiatan **opsional**, unggahan gambar identitas **wajib**, Deskripsi Kegiatan **wajib**, dan persetujuan syarat serta pemrosesan data **wajib**. **[DISEPAKATI]** Satu pengajuan untuk satu kegiatan dapat memuat beberapa jenis barang dan maksimal satu ruangan, dengan satu identitas/kegiatan dan satu referensi.

> **Cara membaca:** **[DISEPAKATI]** berarti keputusan eksplisit pengguna/tim; **[USULAN]** adalah rekomendasi yang belum disahkan; **[KEPUTUSAN TERBUKA]** memerlukan keputusan pemilik produk/pengelola/dosen; **[TERTUNDA]** bukan kewajiban MVP saat ini; **[EXISTING]** hanya perilaku yang telah diperiksa pada kode, bukan requirement baru. Penanda `[TERBUKA]` pada daftar lama dibaca sebagai `[KEPUTUSAN TERBUKA]`. Istilah *wajib* pada tabel adalah persyaratan produk, bukan bukti kode sudah tersedia.

---

# 1. Kontrol Dokumen dan Ringkasan Eksekutif

## 1.1 Tujuan PRD

PRD ini menjelaskan **apa yang harus dilakukan SmartLend, untuk siapa, batasan perilakunya, alasan setiap kebutuhan, dan cara membuktikan bahwa kebutuhan itu telah terpenuhi**. Dokumen dipakai sebagai acuan diskusi kelompok, penyelarasan SKPL/DPPL, desain UI/UX, perancangan database/backend, serta pengujian implementasi. PRD tidak menggantikan SKPL resmi jika terdapat ketentuan dosen yang lebih mengikat.

## 1.2 Ringkasan produk

SmartLend adalah aplikasi web peminjaman inventaris yang menghubungkan **peminjam**, **Admin**, dan **Petugas Inventaris & Fasilitas**. Peminjam dapat menelusuri katalog dan menyusun **Rencana Peminjaman** untuk satu kegiatan: barang saja (satu atau beberapa jenis), satu ruangan saja, atau barang dan satu ruangan sekaligus. Satu formulir identitas/kegiatan menghasilkan satu induk pengajuan dan satu referensi, **tanpa registrasi akun, login, maupun SSO**. Rencana belum merupakan reservasi atau persetujuan. Setelah permohonan sungguh tercatat, Admin memeriksa seluruh rincian dan menjadi satu-satunya pengambil keputusan administratif; Petugas menangani kewajiban operasional sesuai SOP. Peminjam memperoleh referensi dan jalur aman untuk memantau hasil tanpa melihat data orang lain. Fase 1 menetapkan ruangan dan paket gabungan sebagai target produk. Penilaian cakupan MVP akademik tetap berada pada tim dan dosen.

## 1.3 Keputusan produk dan konsekuensi

| Keputusan | Dampak sistem | Status |
|---|---|---|
| Tidak ada login wajib untuk peminjam | Form mengambil identitas dari input dan dokumen; verifikasi oleh pengelola diperlukan | [DISEPAKATI] |
| Dua kategori utama peminjam | Tidak menampilkan tiga kategori MSU sebagai opsi utama; instansi luar masuk **Umum** | [DISEPAKATI] |
| Dua role internal MVP: Admin dan Petugas Inventaris & Fasilitas | Keduanya login dengan otorisasi sesuai kewenangan; bukan pilihan kategori peminjam | [DISEPAKATI] |
| Persetujuan administratif satu tingkat oleh Admin | Admin saja menyetujui atau menolak dengan alasan penolakan; Petugas baru menangani permohonan disetujui | [DISEPAKATI] |
| Super Admin di luar MVP | Bukan syarat persetujuan atau bagian dari alur aktif; dapat dipertimbangkan pada pengembangan mendatang | [DISEPAKATI] |
| Proposal PDF maksimal 10 MB | Opsional, tidak boleh menghalangi submit saat tidak diunggah | [DISEPAKATI] |
| Identitas KTM/KTP/SIM gambar maksimal 10 MB | Satu berkas identitas diwajibkan; akses harus privat | [DISEPAKATI] |
| Deskripsi kegiatan & persetujuan | Keduanya harus valid sebelum submit | [DISEPAKATI] |
| Barang sebagai prioritas MVP akademik sebelumnya | R0.3 menempatkan ruangan pada Rilis B; tidak dihapus dari riwayat keputusan | [EXISTING] posisi draf R0.3 |
| Satu pengajuan barang saja, ruangan saja, atau gabungan | Banyak detail barang, paling banyak satu detail ruangan, satu snapshot pemohon/kegiatan/referensi | [DISEPAKATI] target Fase 1; cakupan akademik [KEPUTUSAN TERBUKA] |
| Operasional barang dan ruangan | Satu Petugas Inventaris & Fasilitas dengan dua menu dan tanggung jawab fisik terpisah | [DISEPAKATI]; SOP fisik terbuka |
| Notifikasi eksternal | Pusat WhatsApp manual khusus Admin dengan enam pemicu | [DISEPAKATI] |
| Approval seluruh paket dan alokasi pada approval | Tidak ada hold saat rencana/menunggu; satu kegagalan memblokir approval; keputusan, semua alokasi dan audit atomik | [DISEPAKATI]; demo baru mencakup approval barang |
| Cek status tanpa akun | Referensi ditambah kode akses rahasia acak yang diverifikasi server dan dibatasi percobaannya | [DISEPAKATI]; pemulihan dan retensi perlu SOP |
| Tanpa pembayaran otomatis | Tidak ada checkout, donasi, atau denda yang ditambahkan karena mencontoh MSU | [DISEPAKATI] untuk MVP; kebijakan pihak luar [KEPUTUSAN TERBUKA] |

## 1.4 Aturan pengelolaan perubahan

Setiap keputusan baru harus mencatat tanggal, pemilik keputusan, alasan, dampak terhadap use case/SQL/UI, dan pengujian yang perlu diulang. Jangan menyamakan 'PRD sudah diperbarui' dengan 'website sudah berubah'. Jika keputusan membatalkan asumsi lama, kode lama **diinventarisasi dulu**, bukan langsung dihapus.

---

# 2. Konteks Masalah, Pemangku Kepentingan, dan Landasan

## 2.1 Masalah yang ingin diselesaikan

Proses peminjaman inventaris berpotensi melibatkan informasi barang yang tersebar, pengajuan yang tidak lengkap, verifikasi identitas manual, komunikasi status yang tidak jelas, serta kesalahan alokasi stok/jadwal. Bila setiap calon peminjam—termasuk masyarakat luar—harus memiliki akun kampus, proses menjadi tidak relevan dan berpotensi memaksa pengguna melalui login yang tidak dapat mereka gunakan.

SmartLend ditujukan untuk mengurangi hambatan **pada tahap pengajuan**, tanpa menghilangkan kontrol **pada tahap verifikasi dan persetujuan**.

## 2.2 Pemangku kepentingan

| Pihak | Kepentingan | Kebutuhan informasi |
|---|---|---|
| Mahasiswa | Meminjam barang untuk kegiatan akademik/organisasi | Syarat identitas, stok, waktu, status, pengambilan |
| Dosen dan staf Tel-U | Mengajukan barang untuk kegiatan unit/pekerjaan | Form yang tidak memaksa NIM mahasiswa |
| Masyarakat umum | Mengajukan fasilitas yang dibuka untuk publik | Syarat akses dan kelayakan yang jelas tanpa akun kampus |
| Instansi/organisasi luar | Mengajukan atas nama lembaga | Identitas penanggung jawab dan nama instansi |
| Admin | Memeriksa permohonan dan memutuskan persetujuan administratif | Data permohonan, identitas/dokumen, deskripsi dan tujuan kegiatan, kelayakan, stok/jadwal, status dan riwayat sesuai kewenangan |
| Petugas Inventaris & Fasilitas | Menangani persiapan/serah terima/return barang dan inspeksi/penggunaan ruang, mencatat insiden | Tugas disetujui, kondisi, waktu, rincian yang diperlukan untuk verifikasi dan riwayat operasional |
| Pengelola sistem | Menjaga akses, privasi, integritas | Audit dan kebijakan data |
| Tim/dosen | Menilai kesesuaian tugas | Requirement, kriteria uji, konsistensi SKPL/DPPL |

## 2.3 Landasan dan konflik dokumen

- **PRD v0.1** berasumsi login mahasiswa dan identitas peminjam dari sesi; asumsi ini **diganti untuk alur peminjam**.
- **Tugas 5** mendesain barang, ruangan, dan sembilan tabel SQL; berguna sebagai dasar, tetapi belum otomatis mendukung pemohon tanpa akun.
- **Tugas 7 / SKPL FR-04 yang dirujuk** mendeskripsikan pengajuan oleh mahasiswa dengan identitas sesi. Perubahan ke pengajuan publik harus ditulis sebagai *change request* dan diselaraskan dengan penilaian dosen.
- **R0.4:** permintaan pengguna memperluas arah produk dan showcase menjadi barang saja, ruangan saja, dan gabungan. Dokumen SKPL/DPPL asli tidak tersedia untuk dibaca pada checkpoint ini; berkas DPPL berstatus tracked-deleted dan tidak dipulihkan. Perbandingan akademik final belum dapat dinyatakan lengkap.
- **Checkpoint A–G** sebelumnya menghasilkan demo login empat role di frontend. Itu adalah status historis implementasi konsep lama; tidak boleh dianggap sebagai requirement baru.
- **Referensi MSU** hanya inspirasi pemisahan kategori dan detail form. Merek, aturan biaya, proses donasi, dan kebijakan privasinya **tidak disalin**.

## 2.4 Batas klaim implementasi

**[EXISTING] Audit Fase 0:** stack demo React, TypeScript, Vite, Node.js dan SQLite dalam memori di port 4181. Pengajuan barang anonim dan multi-item, dokumen melalui alur barang, keputusan Admin dan operasi awal barang termasuk return parsial sudah tersedia dalam demo. Login teknis mahasiswa dan FK pemohon bersama masih digunakan jalur lama. Pengajuan TUCH/TULT berdiri sebagai simulasi baca Admin/Petugas dengan keputusan ruangan belum aktif. Tracking barang memakai token hash, sedangkan form referensi + kode dan pusat WhatsApp merupakan target. Lihat [pemetaan implementasi dan hasil audit](SMARTLEND_V2_TRACEABILITY.md).

---

# 3. Visi Produk, Tujuan, dan Pengukuran Hasil

## 3.1 Visi

**“Meminjam inventaris kampus dengan mudah, mengajukan dengan identitas yang jelas, dan memprosesnya secara tertib serta dapat ditelusuri.”**

## 3.2 Tujuan pengguna

1. Menemukan layanan tanpa hambatan login.
2. Mengetahui kelayakan awal, jumlah, serta jadwal sebelum mengisi formulir panjang.
3. Mengajukan dengan kategori yang sesuai sehingga masyarakat tidak diminta NIM/NIP dan dosen/staf tidak diperlakukan sebagai mahasiswa.
4. Menjelaskan **apa kegiatan dan mengapa perlu meminjam**, dengan berkas pendukung yang diperlukan.
5. Menerima nomor permohonan dan mengetahui tahapan proses tanpa mengungkap identitas orang lain.
6. Merencanakan beberapa jenis barang dan paling banyak satu ruangan untuk satu kegiatan tanpa mengulang identitas.

## 3.3 Tujuan operasional

1. Mengurangi pengajuan tanpa identitas atau tujuan yang memadai.
2. Memastikan keputusan admin didasarkan pada data, dokumen, kebijakan, dan stok/jadwal terbaru.
3. Menghindari stok negatif, persetujuan ganda, bentrok ruangan, dan transaksi parsial melalui pemeriksaan ulang saat keputusan Admin.
4. Menyediakan catatan penyerahan dan pengembalian yang bisa diaudit.
5. Melindungi berkas pribadi dari akses publik serta pengumpulan data berlebihan.

## 3.4 Indikator yang dapat diuji (target, bukan hasil)

| Indikator | Target penerimaan | Cara mengukur |
|---|---|---|
| Hambatan akses | Pengunjung dapat mencapai katalog dan form tanpa login | Uji browser tanpa sesi |
| Kategori peminjam | Tepat dua pilihan utama pada form | Inspeksi UI + automated assertions |
| Form adaptif | Field wajib sesuai subjenis, tanpa NIM/NIP untuk Umum | Matriks skenario 5 subjenis |
| Berkas | PDF proposal opsional dan gambar identitas wajib, masing-masing ≤10 MB | Uji batas ukuran/format/tipe konten |
| Persetujuan | Pengajuan diblokir jika checkbox tidak dicentang | Uji positif-negatif |
| Integritas | Tidak ada permohonan tersimpan parsial saat upload/DB gagal | Uji transaksi dan rollback |
| Ketersediaan | Tidak ada approval melebihi stok atau double booking | Uji konflik dan persetujuan simultan |
| Isolasi data | Pemohon tidak dapat membaca identitas/dokumen pemohon lain | Uji endpoint/akses berkas |
| Operasional | Hanya Admin memberi approval administratif; Petugas hanya mengurus inventaris setelah disetujui | Uji otorisasi server untuk kedua role |

Target durasi penyelesaian form, SLA approval, jam operasional, dan kapasitas sistem **belum disepakati**; jangan mengarang angka dalam demo atau laporan.

---

# 4. Cakupan, Prioritas, dan Strategi Rilis

## 4.1 Baseline akademik sebelumnya — Peminjaman Barang Tanpa Login

**Must:** beranda publik; katalog dan detail barang; aturan ketersediaan dasar; pilih kategori civitas/umum; form adaptif; informasi kontak dan penanggung jawab; deskripsi kegiatan; unggah identitas wajib; proposal opsional; persetujuan; validasi; pengajuan dan detail persisten; nomor pengajuan aman; daftar pengajuan internal; keputusan persetujuan/penolakan satu tingkat oleh Admin; proses serah-terima/pengembalian oleh Petugas untuk permohonan disetujui; audit perubahan; akses aman untuk berkas.

## 4.2 Target produk — Ruangan dan pengajuan gabungan

**[DISEPAKATI]** Target produk mencakup katalog dan ketersediaan barang/ruangan, satu pengajuan barang saja, ruangan saja atau gabungan, keputusan atomik Admin, dua alur operasional Petugas, Cek Status privat, dan WhatsApp manual. Fasilitas terpasang ditampilkan pada detail ruangan. Barang portabel yang diminta ditambahkan sebagai detail tersendiri. Demo ruangan tetap ditandai simulasi sampai backend dan kalender reservasi aktif. Penetapan cakupan akademik, jadwal aktivasi dan SOP mengikuti §15 dan [rencana migrasi](SMARTLEND_V2_MIGRATION_PLAN.md).

## 4.3 Di luar cakupan MVP ini

Microsoft SSO nyata bagi peminjam, registrasi akun peminjam, role Super Admin, approval tingkat kedua, pembayaran/deposit otomatis, denda otomatis, e-KYC biometrik, pemindaian dokumen otomatis/OCR, donasi QRIS ala MSU, chatbot AI, penyewaan komersial, Gmail otomatis, email SMTP, WhatsApp Business API berbayar, pengiriman WhatsApp otomatis, dan integrasi server kampus tanpa izin. Super Admin boleh dipertimbangkan untuk pengembangan mendatang, tetapi bukan syarat approval MVP. Fitur di luar cakupan hanya dapat ditambahkan melalui perubahan kebutuhan yang disepakati.

## 4.4 Keterkaitan dengan kode lama

| Artefak lama | Sikap perubahan | Alasan |
|---|---|---|
| Katalog/inventaris, admin dashboard, warehouse dashboard | Pertahankan dan audit | Mendukung kebutuhan inti |
| Login mahasiswa/public dan registrasi demo | Jangan jadikan gerbang peminjam; simpan sementara selama transisi | Tidak sesuai flow baru, tetapi ada dependensi yang perlu dicek |
| Login Admin/Petugas Inventaris & Fasilitas | Pertahankan dengan pintu internal terpisah | Dua role internal MVP memerlukan autentikasi dan otorisasi sesuai kewenangan |
| History/profile yang mensyaratkan sesi mahasiswa | Audit dan rancang ulang status tanpa login | Tidak cocok dengan anonimus berbasis permohonan |
| SQL migration/seed lama | Arsipkan sebagai artefak belum dieksekusi | Model akun ≠ model pemohon |
| Data mock dan transaksi React | Boleh untuk demo, tetapi beri label simulasi | Tidak menjamin persistensi atau alokasi bersama |

---

# 5. Aktor, Kategori, dan Matriks Hak Akses

## 5.1 Kategori utama [DISEPAKATI]

**Civitas Akademika Telkom University** mencakup **Mahasiswa**, **Dosen**, dan **Staf/Tenaga Kependidikan**. Pilihan subjenis muncul *setelah* pengguna memilih kategori utama untuk menentukan NIM/NIP/unit yang relevan.

**Umum** mencakup **Perorangan/Masyarakat Umum** dan **Perwakilan Instansi/Organisasi Luar**. Instansi luar bukan kategori ketiga. Istilah “Wajihah” pada referensi MSU tidak digunakan dalam menu utama SmartLend.

Kedua kategori ini hanya mengelompokkan peminjam dan subjenis formulir, **bukan role autentikasi**. Seluruh subjenis dapat mengajukan tanpa registrasi, login, atau SSO.

## 5.2 Matriks akses yang direncanakan

| Kemampuan | Civitas | Umum | Admin | Petugas |
|---|:---:|:---:|:---:|:---:|
| Melihat beranda/katalog publik | Ya | Ya | Ya | Ya |
| Mengisi pengajuan tanpa akun | Ya | Ya | Jika bertindak sebagai peminjam | Jika bertindak sebagai peminjam |
| Mengunggah identitas/proposal | Pada pengajuan sendiri | Pada pengajuan sendiri | Hanya jika mengajukan | Hanya jika mengajukan |
| Melihat status/riwayat pengajuan | Hanya miliknya, lewat verifikasi tanpa akun | Hanya miliknya, lewat verifikasi tanpa akun | Status/riwayat sesuai kewenangan | Permohonan yang telah disetujui dan status operasional sesuai kewenangan |
| Melihat dokumen identitas pemohon lain | Tidak | Tidak | Terbatas untuk pemeriksaan, diaudit | Data pencocokan minimal saat serah-terima bila berwenang |
| Menyetujui/menolak permohonan secara administratif | Tidak | Tidak | Ya, satu-satunya role | Tidak |
| Mengelola master barang, ruangan dan jadwal | Tidak | Tidak | Ya, administratif | Catatan kondisi fisik dalam lingkup tugas |
| Operasional ruangan dan pemeriksaan awal/akhir | Tidak | Tidak | Pantau | Ya, setelah approval |
| Melihat antrean dan mengonfirmasi WhatsApp manual | Tidak | Tidak | Ya, pemilik tindakan | Tidak |
| Menyiapkan/memeriksa barang dan mencatat penyerahan/pengembalian | Tidak | Tidak | Tidak | Ya, hanya setelah disetujui |
| Mencatat kerusakan/kehilangan dan status operasional | Tidak | Tidak | Melihat sesuai kewenangan | Ya, sesuai SOP |
| Mengakses panel internal | Tidak | Tidak | Setelah autentikasi | Setelah autentikasi |

Hanya dua role internal yang login pada MVP: **Admin** dan **Petugas Inventaris & Fasilitas**. Super Admin di luar MVP dan tidak menjadi tahap persetujuan. Peran internal bukan pengganti kategori peminjam. Akses internal memerlukan pemeriksaan backend saat sistem dipakai sungguhan; menyembunyikan tombol saja tidak cukup.

## 5.3 Kelayakan pengajuan sumber daya [USULAN]

**Boleh mengajukan tidak berarti pasti disetujui.** Alternatif bagi Umum: A semua barang terbuka (sederhana, tetapi membuka inventaris internal); B hanya barang yang secara eksplisit ditandai boleh untuk Umum (kendali lebih baik, tetapi perlu metadata); C tunda pengajuan Umum (lebih sederhana, tetapi tidak memenuhi arah layanan dua kategori). **Rekomendasi B [USULAN], keputusan daftar barang dan kebijakan Umum [KEPUTUSAN TERBUKA].** Sampai ada daftar yang disahkan, browsing publik boleh berjalan, tetapi jangan menampilkan tombol submit Umum yang seolah dapat menyelesaikan transaksi. Civitas juga hanya boleh mengajukan barang aktif dan layak menurut aturan layanan, bukan otomatis disetujui.

| Kategori | Subjenis | Jenis sumber daya | Boleh mengajukan? | Persyaratan khusus | Pemeriksa | Persetujuan yang diperlukan | Status keputusan | Alasan |
|---|---|---|---|---|---|---|---|---|
| Civitas | Mahasiswa | Barang portabel yang ditandai layak bagi Civitas | [USULAN] Ya, jika item memenuhi kebijakan | NIM dan identitas; kegiatan yang diperbolehkan | Admin | Keputusan Admin satu tingkat | [KEPUTUSAN TERBUKA] daftar item | Afiliasi yang diklaim dan tujuan perlu diperiksa |
| Civitas | Dosen | Barang portabel yang ditandai layak bagi Civitas | [USULAN] Ya, jika item memenuhi kebijakan | Unit/afiliasi dan identitas; NIP hanya bila diputuskan | Admin | Keputusan Admin satu tingkat | [KEPUTUSAN TERBUKA] daftar item/NIP | Tidak menyamakan email atau NIP dengan verifikasi |
| Civitas | Staf/tenaga kependidikan | Barang portabel yang ditandai layak bagi Civitas | [USULAN] Ya, jika item memenuhi kebijakan | Unit/pekerjaan dan identitas; NIP hanya bila diputuskan | Admin | Keputusan Admin satu tingkat | [KEPUTUSAN TERBUKA] daftar item/NIP | Kebutuhan unit tidak menggantikan pemeriksaan |
| Umum | Perorangan | Hanya barang portabel yang ditandai boleh untuk Umum | [USULAN] Ya, khusus item berizin | Identitas penanggung jawab, kontak, tujuan | Admin | Keputusan Admin satu tingkat | [KEPUTUSAN TERBUKA] Opsi B/daftar item | Tidak membuka seluruh stok kampus |
| Umum | Perwakilan instansi/organisasi luar | Hanya barang portabel yang ditandai boleh untuk Umum | [USULAN] Ya, khusus item berizin | Identitas orang, nama instansi, tujuan; dokumen tambahan belum diputuskan | Admin | Keputusan Admin satu tingkat | [KEPUTUSAN TERBUKA] Opsi B/daftar item | Klaim instansi tidak memberi hak otomatis |
| Kedua kategori | Semua subjenis | Ruangan dan fasilitas tetap ruangan | [DISEPAKATI] opsi pengajuan produk/showcase; hak spesifik belum disahkan | Aturan jadwal, kapasitas, dan kelayakan ruangan | Admin | Satu keputusan Admin untuk seluruh pengajuan | [KEPUTUSAN TERBUKA] hak per ruangan dan MVP akademik | Fasilitas tetap bukan stok portabel |

**Metadata item [USULAN]:** aktif/tidak aktif, status operasional, stok fisik dan stok layak, izin pengajuan Civitas, izin pengajuan Umum, penanda perlu pemeriksaan tambahan, batas jumlah dan persyaratan penggunaan jika diputuskan. Tampilkan kelayakan sebelum form, tetapi validasi ulang di server pada submit dan approval. Nilai awal setiap item tidak boleh ditebak dari `jenis` atau penampilan katalog; pemetaan resmi item dan kewenangan edit master inventaris masih [KEPUTUSAN TERBUKA]. Rancangan metadata dapat ditambahkan secara aditif dalam migrasi terpisah setelah audit skema; PRD ini tidak mengubah SQL.

## 5.4 Prinsip verifikasi identitas

Pilihan kategori, alamat email berdomain kampus, NIM/NIP yang diisi, serta gambar identitas **adalah klaim yang diajukan**, bukan bukti autentikasi kampus otomatis. Admin harus memeriksa identitas dan kelayakan serta boleh meminta klarifikasi sebelum approval; Petugas mencocokkan penanggung jawab saat penyerahan tanpa mengambil keputusan administratif. Pemohon tidak memperoleh hak Admin, Petugas, atau hak istimewa apa pun melalui form.

---

# 6. Arsitektur Informasi dan Alur Pengguna End-to-End

## 6.1 Struktur navigasi publik [USULAN]

- **Beranda:** ringkasan layanan, manfaat, syarat umum, dan tombol *Pinjam Barang* / *Pinjam Ruangan* bila sudah aktif.
- **Katalog Barang:** pencarian/filter, stok/kondisi, detail, kuantitas dan jadwal yang mungkin.
- **Katalog Ruangan (bila aktif):** kapasitas, lokasi, fasilitas, jadwal, durasi.
- **Form Pengajuan:** item/jadwal → kategori → identitas → kegiatan → dokumen → persetujuan → tinjau → kirim.
- **Cek Status:** nomor referensi dan faktor verifikasi tambahan yang aman; tanpa akun, tanpa membocorkan dokumen.
- **Syarat & Ketentuan/Kebijakan Privasi:** halaman nyata yang dapat dibaca sebelum setuju.
- **Akses Pengelola:** rute terpisah untuk admin dan petugas, bukan menu role pada gerbang publik.

## 6.2 Alur peminjam barang, ruangan, dan gabungan — target sukses

1. Peminjam membuka halaman publik tanpa login.
2. Peminjam mencari barang menurut nama/kategori dan ruangan menurut informasi lokasi, kapasitas, fasilitas; melihat detail serta stok indikatif, bukan jaminan ketersediaan.
3. Peminjam menyusun **Rencana Peminjaman** sementara: satu atau beberapa jenis barang dengan jumlah bilangan bulat positif, dan/atau satu ruangan. Menambah jenis barang yang sama memperbarui baris yang ada, bukan membuat duplikat. Memilih ruangan kedua menawarkan **ganti**, bukan menambah baris. Hapus/ubah pilihan diperbolehkan; rencana kosong tidak dapat dilanjutkan.
4. Isi jadwal kegiatan, jadwal peminjaman/pengembalian barang bila ada, dan interval penggunaan ruangan bila ada. **[USULAN]** demo memulai dari jadwal bersama; rancangan data mempertahankan interval terpisah. Setiap perubahan jadwal membatalkan hasil cek ketersediaan sebelumnya.
5. Peminjam memilih **Civitas Akademika Telkom University** atau **Umum**.
6. Form memunculkan subjenis dan field yang sesuai.
7. Peminjam mengisi nama, kontak, identitas internal atau instansi jika relevan, serta nama/lokasi kegiatan.
8. Peminjam menulis **Deskripsi Kegiatan** berisi aktivitas, tujuan, dan alasan kebutuhan peminjaman.
9. Peminjam mengunggah satu gambar **Identitas Peminjam (KTM/KTP/SIM)**, dapat menambah **Surat Proposal Kegiatan (PDF)** tetapi tidak wajib.
10. Peminjam membaca Syarat & Ketentuan dan Kebijakan Privasi, lalu mencentang persetujuan sendiri.
11. UI menampilkan ringkasan; peminjam memeriksa identitas/kegiatan sekali, semua baris barang, ruangan bila ada, ketiga jenis interval yang relevan, dan metadata dokumen.
12. Saat klik **Kirim Pengajuan**, sistem memvalidasi ulang. Jika backend belum ada, tampilkan status **simulasi**, bukan pesan seolah permohonan telah tersimpan permanen.
13. Jika header, semua detail, dokumen dan consent konsisten tersimpan, server menerbitkan **satu referensi serta kode akses acak terpisah** melalui konfirmasi privat, dengan status awal `menunggu` (label UI: **Menunggu Peninjauan**). Referensi saja tidak memberi akses status.
14. Admin memeriksa identitas, dokumen, kegiatan, kelayakan **tiap barang dan ruangan**, stok/jadwal terbaru serta konflik kalender; satu keputusan administratif untuk seluruh paket mengubah status menjadi `disetujui` atau `ditolak`, dengan alasan wajib jika ditolak. **[DISEPAKATI R0.5]** Persetujuan all-or-nothing dan alokasi seluruh paket pada approval; kegagalan satu detail mencegah approval, bukan menolak otomatis.
15. Setelah disetujui, Petugas menangani kesiapan, penyerahan, pengembalian barang dan inspeksi serta penggunaan ruang sesuai komponen yang ada. Induk baru `selesai` setelah semua kewajiban tuntas dan blocker diselesaikan secara sah. Status ruang mengikuti pemeriksaan dan fakta penggunaan, sementara stok mengikuti hasil kondisi. Lihat §11.

## 6.3 Alur alternatif dan kegagalan

| Situasi | Perilaku wajib |
|---|---|
| Barang tidak tersedia pada interval | Informasikan benturan; jangan menerima kuantitas melebihi alokasi |
| Rencana kosong / jumlah nol / ruangan kedua | Blokir kirim; arahkan memperbaiki jumlah atau mengganti ruangan dengan konfirmasi |
| Jadwal diubah sesudah memilih sumber daya | Batalkan cek indikatif sebelumnya; validasi ulang tiap interval |
| Satu item tidak layak / ruangan bentrok pada approval | Blokir persetujuan seluruh paket; tetap menunggu, tidak auto-reject; Admin dapat menolak dengan alasan atau menindaklanjuti menurut SOP |
| Form kosong/tidak valid | Tandai input, pertahankan input lain, jangan kirim transaksi |
| Identitas gambar tidak diunggah | Blokir pengajuan dengan pesan pada field yang relevan |
| Proposal tidak diunggah | Tetap boleh lanjut |
| Proposal bukan PDF / lebih dari 10 MB | Tolak file, jelaskan format dan ukuran |
| Identitas bukan gambar yang diizinkan / >10 MB | Tolak file, jangan menyimpan berkas invalid |
| Persetujuan belum diberikan | Blokir submit; arahkan ke checkbox dan tautan syarat |
| Koneksi terputus | Berikan retry yang aman tanpa membuat duplikasi |
| Upload berhasil tetapi transaksi gagal | Bersihkan/rollback berkas sementara sesuai rancangan; jangan tampilkan sukses |
| Pengajuan dikirim dua kali | Terapkan idempotency/deduplication di backend jika aktif |
| Pengunjung membuka status orang lain | Tolak akses; jangan ungkap nama, NIM/NIP, atau dokumen |

## 6.4 Flow status tanpa login

Nomor pengajuan digunakan sebagai **referensi**, bukan bukti identitas yang cukup. **[DISEPAKATI R0.5]** Pemohon memakai referensi ditambah kode akses rahasia acak terpisah yang diterbitkan server; server menyimpan hash verifier, membatasi percobaan, dan menampilkan status minimum tanpa PII. Nomor saja dan nomor ditambah email/telepon yang hanya diketik tidak cukup. Kode sekali pakai melalui kanal terverifikasi bukan syarat MVP. Kode diberikan melalui konfirmasi privat. Masa berlaku, pemulihan dan retensi kode masih perlu kebijakan (OQ-08/14/23). Jangan gunakan NIM/KTP lengkap sebagai kata sandi.

Untuk backend produksi, bukti pengajuan hanya diberikan setelah transaksi berhasil; akses status mensyaratkan verifikasi rahasia/kanal, dibatasi per permohonan, tidak mengirim dokumen, NIM/NIP/KTP, kontak lengkap, atau riwayat orang lain. Kode salah/hilang tidak membuka detail atau mengungkap keberadaan permohonan; percobaan berulang dibatasi dan dicatat tanpa rahasia di log. Status `selesai` boleh tetap dilihat oleh pemilik selama retensi yang kelak diputuskan; kehilangan rahasia memerlukan prosedur pemulihan terverifikasi, bukan membuka akses dengan nomor saja. Proyeksi minimum ditetapkan pada §11.4. Masa berlaku rahasia, pemulihan dan retensi tetap **[KEPUTUSAN TERBUKA]**. Tanpa backend, hanya bukti **simulasi lokal** tanpa identitas asli; ID `LR` lokal bukan kredensial pelacakan aman.

---

# 7. Spesifikasi Formulir Peminjaman yang Mendalam

## 7.1 Prinsip UI formulir

Form **adaptif**, bukan form per item. Urutan: katalog → **Rencana Peminjaman** (beberapa jenis barang dan/atau satu ruangan) → jadwal relevan → kategori → identitas/kontak sekali → kegiatan sekali → berkas sekali → persetujuan → ringkasan konsolidasi. Rencana bukan reservasi dan tidak menjamin stok. Pengguna dapat kembali mengedit bagian sebelumnya tanpa kehilangan informasi yang masih relevan. Bila kategori berubah, field yang tak relevan dibersihkan dan tidak ikut terkirim.

## 7.2 Matriks field lengkap

| Kelompok / label UI | Mahasiswa | Dosen | Staf | Umum perorangan | Umum instansi luar | Aturan |
|---|:---:|:---:|:---:|:---:|:---:|---|
| Kategori peminjam dan subjenis | W | W | W | W | W | Dua kategori utama, lima subjenis |
| Nama lengkap peminjam/penanggung jawab | W | W | W | W | W | Nama orang, bukan hanya instansi |
| Nomor WhatsApp dan email kontak | W | W | W | W | W | Normalisasi WA server ke digit internasional; kepemilikan belum diverifikasi |
| NIM | W | — | — | — | — | Mahasiswa; bukan autentikasi |
| NIP/nomor pegawai atau alternatif | — | K | K | — | — | [KEPUTUSAN TERBUKA] kewajiban dan alternatif |
| Prodi/fakultas/unit kerja | K | K | K | — | — | [KEPUTUSAN TERBUKA] aturan pengumpulan |
| Nama instansi/organisasi luar | — | — | — | — | W | Nama penanggung jawab tetap wajib |
| Jabatan/posisi penanggung jawab | — | — | — | — | K | [KEPUTUSAN TERBUKA] bila diperlukan |
| Barang portabel yang dipilih dan jumlah | K | K | K | K | K | W jika ada barang; nol baris sah hanya untuk pengajuan ruangan saja |
| Ruangan yang dipilih | K | K | K | K | K | Paling banyak satu; nol baris sah hanya jika ada barang |
| Jadwal kegiatan | W | W | W | W | W | Akhir sesudah mulai; jadwal barang/ruang K menurut sumber daya |
| Nama kegiatan | W | W | W | W | W | Judul ringkas kegiatan |
| Lokasi kegiatan | K | K | K | K | K | W hanya bila kebijakan barang memerlukan |
| **Deskripsi Kegiatan \*** | W | W | W | W | W | Kegiatan, tujuan, alasan meminjam |
| **Surat Proposal Kegiatan** | O | O | O | O | O | PDF ≤10 MB; bukan pengganti deskripsi |
| **Jenis identitas (KTM/KTP/SIM)** | W | W | W | W | W | Pilihan dokumen per subjenis belum disahkan |
| **Identitas Peminjam (KTM/KTP/SIM) \*** | W | W | W | W | W | JPG/JPEG/PNG/WEBP ≤10 MB; milik penanggung jawab |
| **Setuju Syarat & Ketentuan dan pemberitahuan privasi \*** | W | W | W | W | W | Kosong secara default; halaman dapat dibaca |
| Tinjau data sebelum kirim | W | W | W | W | W | Jangan tampilkan dokumen pada status publik |

Keterangan: **W** wajib; **K** kondisional/menunggu aturan; **O** opsional; **—** tidak diminta. Aturan wajib sebenarnya diputuskan per kebutuhan produk dan divalidasi ulang oleh server; contoh rekomendasi NIP tidak otomatis mengharuskan dosen/staf membagikan nomor kepegawaian pribadi jika belum ada persetujuan dasar pengumpulan.

Saat kategori/subjenis berganti, pertahankan hanya data umum yang tetap relevan (misalnya kontak dan kegiatan), bersihkan NIM/NIP/unit/instansi yang tidak sesuai, sesuaikan validasi dan hapus pesan kesalahan lama. Jangan menyimpan file identitas asli di localStorage, sessionStorage, atau cache persisten untuk mempertahankan isian.

## 7.3 Jenis identitas yang diterima

**[DISEPAKATI]** label utama: **`Identitas Peminjam (KTM/KTP/SIM) *`**. Di form, tampilkan pilihan tipe dokumen KTM/KTP/SIM untuk memudahkan pemeriksaan. **[USULAN]** KTM lebih lazim bagi mahasiswa, sedangkan KTP/SIM dapat menjadi pilihan untuk dosen/staf dan umum; **jangan memaksa setiap subjenis membawa dokumen tertentu tanpa keputusan SOP**. Jangan mengisi atau menebak nomor KTP dari foto; jangan lakukan OCR otomatis.

## 7.4 Deskripsi kegiatan

**Label:** `Deskripsi Kegiatan *`  
**Placeholder:** `Jelaskan kegiatan yang akan dilaksanakan, tujuan kegiatan, alasan membutuhkan barang atau ruangan, lokasi, dan penanggung jawabnya.`  
**Kriteria isi:** tidak boleh kosong/semata-mata spasi; input teks biasa dan paragraf; panjang minimum/maksimum **[USULAN]** ditentukan setelah uji UX (misalnya rentang yang mencegah satu karakter tanpa membatasi proposal sungguhan). Proposal tidak menggantikan deskripsi karena dokumen opsional.

## 7.5 Detail item dan tanggal

- Barang dipilih dari katalog, tidak diketik bebas untuk memanipulasi harga/stok/ID.
- Satu pengajuan memuat `detail_barang` sebanyak 0..n dan `detail_ruangan` sebanyak 0..1, dengan syarat jumlah detail keseluruhan minimal satu. Jenis barang yang sama tidak boleh menghasilkan baris ganda; perbarui kuantitas terkontrol.
- Kuantitas untuk barang portabel bilangan bulat ≥1 dan tidak melebihi batas yang diizinkan.
- Pilih tanggal/jam mulai dan akhir, dengan akhir sesudah mulai; jam operasional serta maksimum durasi **belum ditentukan**.
- **[DISEPAKATI]** acuan perhitungan adalah waktu server dan tampilan `Asia/Jakarta`. Penyimpanan instan UTC dalam milidetik adalah rancangan teknis SQLite.
- **[USULAN]** tolak tanggal lampau dan interval kosong/terbalik di klien dan server; hari yang sama boleh jika jam akhir sesudah jam mulai dan jam layanan kelak mengizinkan. Periksa overlap untuk item dan kuantitas terhadap interval, bukan hanya jumlah hari; perubahan jadwal sesudah approval perlu cek ulang dan kebijakan perubahan alokasi. Batas durasi, jam layanan, pembatalan, terlambat ambil/kembali tetap **[KEPUTUSAN TERBUKA]**.
- UI boleh menampilkan ketersediaan awal, tetapi **approval harus mengulang pemeriksaan** karena stok/jadwal bisa berubah.
- Jadwal kegiatan tidak otomatis sama dengan waktu ambil/kembali barang maupun interval pemakaian ruangan; interval anak harus dapat dipisahkan secara konseptual. Jika hanya barang yang sungguh aktif pada demo, jangan tampilkan pilihan ruangan yang terlihat berfungsi padahal belum tersedia.

## 7.6 Ringkasan permohonan

Sebelum kirim, tampilkan: kategori/subjenis, nama penanggung jawab, nama dan deskripsi kegiatan, **setiap** barang/jumlah, satu ruangan bila dipilih, interval kegiatan/barang/ruang, label nama file proposal jika ada, label nama file identitas, dan status persetujuan. Jangan tampilkan NIM/KTP secara penuh pada halaman bersama, dan jangan membuat tautan publik ke dokumen identitas.

## 7.7 Validasi UX

- Pesan kesalahan spesifik ditempatkan di bawah field dan dirangkum pada awal form bila banyak error.
- Kesalahan dibersihkan ketika data diperbaiki; fokus diarahkan ke kesalahan pertama pada submit gagal.
- Tombol submit mempunyai keadaan `idle`, `validating`, `submitting`, `success`, `error`; cegah submit dua kali tanpa indikator.
- Input sensitif yang diunggah tidak disimpan permanen di browser; bila refresh terjadi, jelaskan bahwa form sementara bisa hilang.
- File input menerima berkas melalui pemilih standar; drag-and-drop opsional, tidak menghilangkan akses keyboard.
- Label benar-benar menjelaskan alasan kebutuhan data, bukan hanya tanda `*`.

---

# 8. Spesifikasi Dokumen, Upload, dan Penanganan Data Sensitif

## 8.1 Surat Proposal Kegiatan — opsional [DISEPAKATI]

**Label:** `Surat Proposal Kegiatan (Opsional)`  
**Teks bantuan:** `Unggah proposal yang menjelaskan tujuan kegiatan dan alasan peminjaman. Format PDF (maksimal 10 MB). Opsional.`

Aturan: nol atau satu berkas PDF **[USULAN: satu berkas]**; ukuran berkas maksimal 10 MB; proposal dapat dikosongkan; validasi menolak PDF rusak, palsu, kosong atau melampaui batas; nama berkas boleh ditampilkan kepada pemohon untuk konfirmasi. Proposal **tidak** diwajibkan oleh validasi, meskipun admin kelak boleh meminta klarifikasi sesuai kebijakan.

## 8.2 Identitas Peminjam — wajib [DISEPAKATI]

**Label:** `Identitas Peminjam (KTM/KTP/SIM) *`  
**Teks bantuan:** `Wajib unggah gambar identitas. Format JPG/JPEG, PNG, atau WEBP (maksimal 10 MB).`  
**Format diterima:** `.jpg`, `.jpeg`, `.png`, `.webp`; maksimal **10 MB per berkas**; wajib satu file yang dapat dibaca. Aturan jumlah satu foto dan perlakuan dokumen multi-halaman perlu disetujui secara khusus.

## 8.3 Matriks validasi file

| Uji | Proposal | Identitas | Hasil yang diwajibkan |
|---|---|---|---|
| Tidak ada berkas | Diterima | Ditolak | Field identitas diberi error |
| Format benar, ukuran <10 MB | Diterima | Diterima | Lanjut jika syarat lain valid |
| Ukuran tepat 10 MB | Diterima sesuai definisi byte yang disepakati | Sama | Gunakan satu definisi ukuran konsisten frontend/backend |
| Ukuran >10 MB | Ditolak | Ditolak | Pesan batas ukuran |
| Ekstensi benar, konten palsu | Ditolak oleh server | Ditolak oleh server | MIME/signature bukan sekadar ekstensi |
| PDF untuk identitas | — | Ditolak | Hanya gambar yang disetujui |
| JPG untuk proposal | Ditolak | — | Proposal hanya PDF |
| File kosong/rusak | Ditolak | Ditolak | Tidak menghasilkan sukses semu |
| Nama file berbahaya | Nama disanitasi | Nama disanitasi | Server membuat nama penyimpanan sendiri |

## 8.4 Keamanan teknis upload saat ada backend

1. Validasi **di klien** untuk UX dan **di server** untuk keamanan: batas ukuran, MIME, signature, izin, panjang nama, dan total payload.
2. Upload berkas melalui koneksi terenkripsi; jangan simpan di `public/`, `dist/`, atau folder aset Vite.
3. Server menghasilkan ID dokumen dan nama simpan acak, tidak memakai nama asli sebagai path.
4. File tidak disajikan lewat URL publik; akses unduh menggunakan pemeriksaan role dan kepemilikan permohonan.
5. Terapkan pembatasan request dan ukuran agar unggahan berulang tidak menguras ruang penyimpanan; pemeriksaan malware bila infrastruktur memungkinkan.
6. Hindari log isi file, URL tanda tangan jangka panjang, NIM/NIP/KTP lengkap, dan data rahasia lain.
7. Bila database/objek file gagal pada salah satu tahap, proses harus membersihkan artefak sementara serta tidak menerbitkan nomor sukses.
8. Rancangan retensi, penghapusan, backup terenkripsi, dan akses berkas harus disetujui pengelola sebelum menerima dokumen nyata.

**[USULAN] Prosedur pemeriksaan minimum Admin:** cocokkan nama dan tipe identitas pada form dengan gambar yang terbaca; periksa afiliasi Civitas atau identitas penanggung jawab Umum menurut SOP yang kelak disahkan; periksa klaim instansi luar yang mengaku sebagai unit Telkom; catat hasil pemeriksaan, aktor, dan waktu tanpa menyalin nomor identitas penuh. Data yang diketik, gambar, dan hasil pemeriksaan adalah tiga sumber berbeda; tidak satu pun otomatis membuktikan autentikasi kampus. Bila dokumen salah/tidak terbaca atau penanggung jawab berbeda, jangan menyetujui sebelum prosedur klarifikasi atau penolakan yang sah. KTM/KTP/SIM yang tepat bagi tiap subjenis dan bukti pemeriksaan tambahan masih **[KEPUTUSAN TERBUKA]**. Proposal yang tidak diunggah bukan alasan otomatis menolak.

## 8.5 Kebijakan privasi dan penyimpanan

KTM/KTP/SIM adalah **data pribadi berisiko tinggi jika bocor**. Terapkan minimisasi: hanya kumpulkan yang benar-benar dibutuhkan untuk verifikasi administrasi. **[USULAN]** saat pitching gunakan kartu identitas buatan/sintetis tanpa foto atau nomor identitas asli. Tidak merekam gambar identitas asli ke repositori, console, screenshot demo, localStorage, maupun analytics. Siapa pengendali data, periode penyimpanan, hak permintaan hapus, prosedur insiden, dan dasar hukum pemrosesan **harus diputuskan dan ditinjau** sebelum sistem nyata.

**[USULAN]** akses Admin ke dokumen dibatasi kebutuhan pemeriksaan dan diaudit; Petugas hanya memperoleh informasi minimum untuk mencocokkan penanggung jawab saat serah-terima, bukan akses umum ke arsip KTP. Unggahan gagal/tidak terbaca ditolak dengan pesan tanpa sukses semu; nama file disanitasi, konten palsu ditolak server, dan artefak sementara dibersihkan. Retensi, penghapusan, pengendali data, prosedur permintaan akses, serta teks Syarat & Ketentuan/Kebijakan Privasi yang benar-benar tersedia tetap **[KEPUTUSAN TERBUKA]** sebelum menerima identitas asli. Demo frontend tidak boleh mengklaim unggahan privat atau persetujuan yang persisten.

---

# 9. Syarat & Ketentuan, Persetujuan, dan Pemberitahuan Privasi

## 9.1 Konten persetujuan [DISEPAKATI secara konsep]

**Teks checkbox yang diusulkan untuk SmartLend:**

> Saya telah membaca dan menyetujui **Syarat & Ketentuan SmartLend** serta memberikan persetujuan kepada pengelola SmartLend untuk memproses data pribadi dan dokumen yang saya berikan guna verifikasi identitas, evaluasi pengajuan, administrasi peminjaman, dan pelacakan inventaris sesuai **Kebijakan Privasi SmartLend**.

Teks ini adalah **usulan produk**, bukan pernyataan bahwa dokumen hukum dan mekanisme perlindungannya telah tersedia. Hindari menyalin nama MSU atau tautan `https://syamsululum.site/booking-barang#`.

## 9.2 Perilaku checkbox

- Checkbox kosong ketika form pertama kali dibuka.
- Syarat & Ketentuan serta Kebijakan Privasi dapat dibuka melalui halaman SmartLend yang berfungsi, dengan tautan yang membedakannya secara jelas.
- Jika checkbox tidak dicentang, submit ditolak dengan pesan spesifik.
- **[USULAN]** versi teks syarat, timestamp persetujuan, dan referensi permohonan dicatat setelah server berhasil menyimpan data.
- Bila isi syarat berubah selama form dibuka, rancangan pembaruan versi harus diputuskan; jangan menyimpan persetujuan terhadap versi yang tidak ditampilkan.

## 9.3 Isi minimal Syarat & Ketentuan yang perlu ditulis terpisah

Kelayakan peminjam; jenis barang/ruangan yang boleh digunakan; persyaratan kegiatan; jadwal dan pengambilan; tanggung jawab penanggung jawab; prosedur pembatalan/penolakan; keterlambatan; kerusakan/kehilangan; pengembalian; larangan penyalahgunaan; kanal bantuan; serta perubahan kebijakan. **Nilai denda, deposit, dan masa maksimal tidak boleh diciptakan** sebelum keputusan resmi.

## 9.4 Isi minimal Kebijakan Privasi

Identitas pengelola; data yang dikumpulkan; tujuan, dasar, dan cara pemrosesan; pihak yang memiliki akses; penyimpanan/retensi; pengamanan; pembagian data; prosedur permintaan akses/perbaikan/penghapusan; kanal kontak; perubahan kebijakan. Harus ada review yang sesuai dengan ketentuan perlindungan data yang berlaku; PRD ini tidak menggantikan nasihat hukum.

---

# 10. Aturan Bisnis, Ketersediaan, dan Status Permohonan

## 10.1 Aturan bisnis inti

| ID | Aturan | Prioritas |
|---|---|---|
| SL-BR-001 | Peminjam boleh membuat permohonan tanpa login | Must |
| SL-BR-002 | Kategori utama hanya Civitas Akademika Telkom University dan Umum | Must |
| SL-BR-003 | Subjenis menentukan field kondisional, bukan role admin | Must |
| SL-BR-004 | Permohonan memerlukan identitas gambar valid, deskripsi, dan persetujuan | Must |
| SL-BR-005 | Proposal PDF opsional; ketiadaannya tidak otomatis menolak submit | Must |
| SL-BR-006 | Admin saja memeriksa identitas/dokumen, deskripsi dan tujuan kegiatan, kelayakan peminjam, serta stok/jadwal terbaru sebelum menyetujui atau menolak; tidak ada approval kedua | Must |
| SL-BR-007 | Referensi unik disiapkan server untuk transaksi; baru diterbitkan kepada pemohon setelah komit terkonfirmasi dan dokumen wajib siap | Must |
| SL-BR-008 | Status awal permohonan tersimpan adalah `menunggu` | Must |
| SL-BR-009 | Tidak ada alokasi barang melebihi stok layak untuk periode bersangkutan | Must |
| SL-BR-010 | Ruangan yang disetujui tidak boleh bentrok pada interval yang overlap | Must jika ruangan aktif |
| SL-BR-011 | Pengajuan ditolak/dibatalkan tidak mengurangi stok secara permanen | Must |
| SL-BR-012 | Petugas Inventaris & Fasilitas menjalankan operasi fisik barang dan ruangan yang disetujui dalam dua menu. Keputusan administratif khusus Admin | Must |
| SL-BR-013 | Barang rusak/hilang tidak otomatis masuk stok layak | Must |
| SL-BR-014 | Pemohon tidak boleh melihat identitas/dokumen permohonan lain | Must |
| SL-BR-015 | Kategori Umum tidak otomatis mendapat semua hak penggunaan fasilitas | Must |
| SL-BR-016 | Tidak menambahkan harga/sewa/deposit/donasi tanpa keputusan produk | Must |
| SL-BR-017 | Kegagalan penyimpanan salah satu komponen tidak boleh menghasilkan nomor pengajuan atau pesan sukses palsu | Must |
| SL-BR-018 | Keputusan administratif tunggal oleh Admin mencatat aktor, waktu, dan alasan wajib jika menolak | Must |
| SL-BR-019 | Satu kegiatan memiliki satu pengajuan, satu snapshot pemohon, nol atau banyak detail barang dan nol atau satu detail ruangan; detail gabungan tidak boleh kosong | Must target produk; cakupan akademik terbuka |
| SL-BR-020 | Setiap jenis barang unik per pengajuan dan jumlah bilangan bulat positif; pemilihan ruangan kedua mengganti ruangan lama secara eksplisit | Must target produk |
| SL-BR-021 | Perubahan interval memerlukan cek ulang; setiap jenis barang dan ruangan diverifikasi kelayakan serta ketersediaannya sebelum keputusan | Must jika layanan aktif |
| SL-BR-022 | Penyelesaian induk menunggu semua kewajiban barang/ruang selesai atau diselesaikan sah; waktu ruangan berakhir saja tidak cukup | [DISEPAKATI R0.5] invariant; resolusi insiden menurut SOP terbuka |
| SL-BR-023 | Admin memutuskan seluruh paket all-or-nothing; alokasi seluruh barang dan reservasi ruang dilakukan atomik saat approval berhasil, tanpa hold pada rencana/menunggu atau persetujuan parsial | [DISEPAKATI]; transaksi gabungan belum aktif |
| SL-BR-024 | Admin mengelola katalog, jadwal dan sumber daya. Petugas Inventaris & Fasilitas mempunyai dua alur fisik setelah approval. | [DISEPAKATI] |
| SL-BR-025 | Ruangan diperiksa sebelum kesiapan dan setelah penggunaan aktual. Ruangan tidak layak diblokir pada interval terdampak. | [DISEPAKATI]; SOP akses terbuka |
| SL-BR-026 | Kondisi sumber daya, kapasitas layak, pemeriksaan, dan insiden dicatat terpisah. Barang kembali layak setelah hasil sah menyatakan baik. | [DISEPAKATI] |
| SL-BR-027 | Riwayat serah terima dan return per kunjungan disimpan. Temuan kondisi tidak menetapkan pihak yang bertanggung jawab dengan sendirinya. | [DISEPAKATI]; disposisi insiden terbuka |
| SL-BR-028 | Perhitungan jatuh tempo memakai waktu server. Pengingat satu jam berlaku jika 0 < sisa waktu ≤ 60 menit dan barang masih di luar; terlambat jika sekarang > tenggat dengan barang masih di luar. | [DISEPAKATI] |
| SL-BR-029 | WhatsApp manual khusus Admin; link tidak menandai terkirim; konfirmasi manual diaudit dan idempoten. | [DISEPAKATI] |
| SL-BR-030 | Nomor WhatsApp berasal dari snapshot pengajuan dan dinormalisasi. Proyeksi status dan template pesan mengecualikan rahasia, dokumen, dan data yang tidak diperlukan. | [DISEPAKATI] |

## 10.2 Persyaratan ketersediaan barang

Stok yang ditampilkan untuk periode peminjaman harus mempertimbangkan jumlah fisik layak, unit yang sedang dipinjam, pemesanan yang sudah mendapat alokasi, dan kebijakan reservasi. **Stok fisik** adalah unit tercatat yang masih ada (termasuk yang sedang keluar bila belum hilang); **stok layak** adalah unit yang aman dipinjam; **stok teralokasi** adalah unit layak yang sudah dicadangkan untuk permohonan disetujui pada interval tertentu, termasuk unit yang sedang dipinjam; **stok tersedia** pada interval ialah nilai minimum kapasitas tersisa di setiap segmen dalam interval, setelah memperhitungkan unit terikat tanpa duplikasi, dengan nilai publik minimal nol. Barang rusak/hilang dikeluarkan dari perhitungan layak; definisi pencatatan fisik unit hilang harus diatur pada SOP inventaris.

**[DISEPAKATI R0.5]** Rencana Peminjaman dan pengajuan `menunggu` tidak mengalokasikan sumber daya. Alokasi barang serta reservasi ruang baru terjadi bersama satu keputusan Admin `disetujui` setelah recheck seluruh paket. Beberapa permohonan menunggu dapat bersaing; transaksi atomik dan perlindungan konkurensi wajib pada backend target. Ini rancangan, bukan kemampuan frontend atau SQL sekarang.

| Peristiwa | Dampak alokasi target [DISEPAKATI] | Pengaman |
|---|---|---|
| Submit `menunggu` | Tidak mengalokasikan | Ketersediaan saat form hanya indikatif |
| Admin menyetujui | Tambah alokasi setiap barang dan reservasi ruangan dalam keputusan satu paket | Transaksi atomik; cek semua item dan kalender; bila satu gagal rollback seluruh perubahan, tetap menunggu |
| Admin menolak | Tidak ada alokasi yang dilepas dari `menunggu` | Catat alasan dan aktor |
| Batal sebelum/setelah approval | Sebelum approval tidak ada alokasi; sesudahnya lepaskan tepat sekali hanya jika SOP mengizinkan | Transisi kondisional, kunci status dan audit; tidak boleh menghapus riwayat |
| Petugas menyerahkan | Alokasi disetujui menjadi unit yang sedang dipinjam, bukan dikurangi kedua kali | Cocokkan jumlah fisik, identitas, dan status |
| Petugas menerima pengembalian | Lepaskan alokasi bagian yang sah sekali; unit baik baru kembali ke stok layak | Kondisi dan kuantitas dicatat per kunjungan; disposisi insiden mengikuti SOP |
| Rusak/hilang | Unit terkait tidak kembali layak; hilang dicatat sebagai insiden | Tidak ada pemulihan stok otomatis |
| Dua approval bersamaan | Hanya jumlah yang masih layak pada interval overlap boleh disetujui | Kunci/version check dan transaksi atomik; satu pemenang jika stok tidak cukup |

Periksa benturan interval mulai/akhir secara konsisten (batas akhir eksklusif masih [USULAN]); alokasi untuk interval tidak boleh dihitung ganda pada pickup atau dilepas ganda pada return/pembatalan. Kuantitas tersedia untuk periode mendatang tidak sama dengan angka `availableStock` lokal. Seluruh perubahan nyata memerlukan backend atomik dan audit; pemeriksaan stok frontend demo **bukan** jaminan anti-overbooking.

## 10.3 Persyaratan jadwal ruangan

Rancangan interval **[USULAN]**: waktu mulai inklusif dan waktu selesai eksklusif, sehingga pemesanan bersebelahan tepat di batas waktu tidak dianggap bentrok; harus dikonfirmasi dalam desain teknis. Ruangan yang sama tidak dapat dialokasikan pada interval overlap oleh dua pengajuan disetujui. Untuk permohonan gabungan, cek ruangan dan seluruh jumlah barang dalam satu keputusan konsisten. Kapasitas, jam operasional, syarat kegiatan, ruangan privat, dan pihak yang boleh meminjam perlu disetujui terlebih dahulu. Jangan menyalin kalender MSU mentah sebagai bukti ketersediaan SmartLend.

## 10.4 State machine dan transisi yang ditargetkan

| Dimensi | Model target |
|---|---|
| Keputusan administratif | Menunggu → Disetujui atau Ditolak, oleh satu Admin. Konflik mempertahankan Menunggu. Keputusan tersimpan dan audit bersifat unik per induk. |
| Lifecycle induk | Menunggu → Disetujui → Berlangsung → Selesai. Berlangsung diproyeksikan setelah serah terima barang atau mulai penggunaan ruangan tercatat. Ditolak terminal. Pembatalan dan pelepasannya mengikuti keputusan terbuka. |
| Operasi barang | Menunggu Persiapan → Dalam Persiapan → Siap Diambil → Sedang Dipinjam → Kembali Sebagian atau Pengembalian Lengkap. Riwayat mencatat setiap kunjungan dan hasil pemeriksaan. |
| Operasi ruangan | Direservasi → Pemeriksaan Awal → Siap Digunakan → Sedang Digunakan → Pemeriksaan Akhir → Penggunaan Selesai. Riwayat mencatat waktu aktual dan temuan. |
| Insiden | Terbuka → Ditindaklanjuti → Terselesaikan apabila disposisi berwenang tercatat. Penyebab dan tanggung jawab perlu pembuktian sesuai SOP. |
| Waktu barang | Jatuh tempo dan terlambat adalah indikator dari waktu server, tenggat, dan jumlah barang masih di luar. Pengembalian Sebagian dapat tampil bersamaan dengan Terlambat Dikembalikan. |

Induk Selesai hanya bila komponen barang dan ruang yang ada telah dituntaskan serta semua insiden yang memblokir telah diselesaikan. Berlaku juga untuk room-only dan barang-only. Satu status barang/ruangan yang selesai tidak menimpa status komponen lain. Pemetaan enum lama dan transisi lengkap ada di [System Overview](SMARTLEND_V2_SYSTEM_OVERVIEW.md).

## 10.5 Ketentuan kelayakan Umum

Apakah Umum dapat mengajukan seluruh barang, hanya item yang ditandai, atau ditunda tetap **[KEPUTUSAN TERBUKA]**. Rekomendasi opsi B di §5.3 tidak mengubah hak menjadi disepakati. UI boleh memberi informasi tentang kategori dan browsing publik; submit nyata untuk Umum hanya boleh ditawarkan setelah daftar item eligible, SOP, serta backend aman siap. Hindari menjanjikan bahwa semua pengajuan pasti disetujui.

---

# 11. Proses Admin, Petugas, dan Penanganan Pengecualian

## 11.1 Workflow admin

**Masuk internal → daftar permohonan `menunggu` → buka induk dan seluruh detail → periksa nama/kontak, kategori/subjenis, gambar identitas dan proposal jika ada → baca kegiatan → periksa eligibility setiap barang serta ruangan, jumlah, kondisi layak, interval, kapasitas, stok dan benturan kalender terbaru → setujui seluruh paket atau tolak seluruh paket dengan alasan → catat keputusan, aktor dan waktu.** Admin dapat memfilter kategori Civitas/Umum dan status Menunggu/Disetujui/Ditolak pada rancangan UI target. Hanya Admin memberi approval administratif. Kegagalan salah satu detail memblokir approval tanpa keputusan penolakan otomatis. Pemeriksaan ulang, keputusan dan semua alokasi pada backend harus atomik serta idempoten.

Admin harus dapat membedakan: data pemohon yang **diklaim**, dokumen yang **diberikan**, identitas yang **sudah diperiksa Admin**, dan pencocokan penanggung jawab oleh Petugas saat penyerahan. Menampilkan gambar KTM/KTP/SIM bukan berarti proses verifikasi sudah terjadi. **[USULAN]** Admin diberi pilihan meminta perbaikan/klarifikasi tanpa otomatis menyetujui; jika status baru diperkenalkan, harus disahkan dalam state machine. Status `perlu_klarifikasi` belum menjadi status resmi.

## 11.2 Workflow Petugas Inventaris & Fasilitas

- **Barang.** Setelah approval Petugas menyiapkan dan mencatat hasil pemeriksaan per jenis dan per unit jika unit dikenal. Setelah siap, Petugas mencocokkan identitas minimum dan referensi saat peminjam datang, lalu mencatat jumlah, waktu serta kondisi penyerahan aktual. Setiap kunjungan pengembalian mencatat jumlah dan hasil baik, rusak, hilang yang dilaporkan, atau perlu pemeriksaan. Hanya barang diterima dengan hasil baik atau hasil pemeriksaan lanjutan yang mengesahkan kelayakan kembali menjadi layak pinjam. Barang hilang yang dilaporkan tetap dibedakan dari barang yang telah diterima. Disposisi kehilangan yang sah dapat menutup kewajiban tanpa menambah stok layak.
- **Ruangan.** Setelah reservasi, Petugas memeriksa kondisi awal dan mencatat kesiapan, mulai/selesai penggunaan aktual, pemeriksaan akhir serta kerusakan/insiden. Daftar pemeriksaan dapat mencakup meja/kursi terpasang, AC, lampu, kebersihan, pintu, dan perangkat terpasang. Penggunaan selesai sesudah pemeriksaan akhir dan kewajiban ruang tuntas. Akses fisik, kunci, jam pemeriksaan dan penanggung jawab lapangan masuk register SOP.
- **Gabungan.** Tugas barang dan ruangan muncul di menu masing-masing dengan referensi induk sama. Sistem menutup induk melalui invariant §10.4. Petugas memiliki akses minimum untuk melakukan tugas dan tidak mempunyai akses keputusan administratif atau dokumen identitas lengkap.

## 11.3 Kasus operasional khusus

| Kasus | Rancangan penanganan |
|---|---|
| Dokumen tidak terbaca | Admin meminta klarifikasi atau menolak sesuai SOP; jangan memalsukan verifikasi |
| Penanggung jawab berbeda saat pengambilan | Petugas menghentikan penyerahan sampai diverifikasi |
| Item tersedia saat form, habis saat approval | Server menjaga status Menunggu dan melaporkan konflik. Penolakan beralasan tetap aksi Admin terpisah |
| Permohonan dibatalkan setelah disetujui | Kebijakan pembatalan dan pelepasan alokasi harus jelas |
| Barang kembali rusak | Pisahkan stok rusak; audit kondisi dan penanggung jawab |
| Barang hilang | Catat insiden; jangan menambah stok layak |
| Dua admin memproses permohonan yang sama | Gunakan locking/version check; hanya satu transisi sah |
| Permohonan dari instansi luar | Verifikasi nama instansi dan penanggung jawab sesuai kebijakan layanan |
| Peminjam tidak datang mengambil | [KEPUTUSAN TERBUKA] batas tunggu, pemberitahuan dan siapa boleh membatalkan; jangan mengubah status/pelepasan alokasi otomatis |
| Barang tidak ada atau jumlah fisik kurang saat pickup | Tahan serah-terima; eskalasi ke Admin untuk penyelesaian sesuai SOP [KEPUTUSAN TERBUKA]; jangan tandai `dipinjam` atau alokasikan stok kedua kali |
| Pengambilan/pengembalian terlambat | Catat waktu nyata; tenggat, perpanjangan dan akibatnya [KEPUTUSAN TERBUKA]; tidak ada denda otomatis |
| Pengembalian sebagian | Catat jumlah per detail dan lepaskan hanya bagian yang sah sekali; induk belum `selesai` selama unit masih wajib kembali. Cara menyelesaikan sisa/insiden [KEPUTUSAN TERBUKA] |
| Dikembalikan oleh wakil | Tahan hingga identitas dan kuasa dapat diverifikasi menurut SOP [KEPUTUSAN TERBUKA]; akses dokumen peminjam tetap minimum |
| Pencatatan return berulang | Tolak transisi dari `selesai` dan jangan melepaskan alokasi atau menambah stok kedua kali |

## 11.4 Waktu dan Cek Status Peminjam

Tampilkan waktu pengajuan, keputusan yang berlaku, interval yang disetujui per komponen, tenggat barang, waktu serah terima aktual, jumlah kembali/sisa, waktu penggunaan ruang, dan ringkasan kondisi yang layak dipublikasikan. Server menyimpan instan waktu dan menghitung berdasarkan jam server. Layar menampilkan WIB (Asia/Jakarta). Setelah serah terima, barang yang masih di luar tampil sebagai Sedang Dipinjam atau Pengembalian Sebagian. Jika waktu server melampaui tenggat dan masih ada unit di luar, tambahkan Terlambat Dikembalikan dan durasi keterlambatan. Tepat saat tenggat belum terlambat dan pengingat satu jam telah berakhir. Berakhirnya jam ruangan tidak menutup pemeriksaan. Cek Status memakai referensi dan kode acak yang diverifikasi server, dengan respons gagal seragam, pembatasan percobaan dan proyeksi data minimum. Rahasia tidak masuk URL, log, pesan WhatsApp atau katalog.

## 11.5 Notifikasi WhatsApp manual Admin

Pusat notifikasi menampilkan referensi, peminjam, nomor WhatsApp tersimpan, jenis, pratinjau pesan, tombol **Buka WhatsApp** dan riwayat konfirmasi. Server menormalisasi nomor internasional ke digit kanonis; input lokal yang ambigu diminta diperbaiki. Sistem membuka tautan `https://wa.me/{nomor}?text={pesan-terenkode}`. Admin meninjau dan menekan Kirim di WhatsApp. Tombol terpisah **Sudah Dikirim** mencatat konfirmasi manual Admin dan waktu. Pembukaan tautan tidak menghasilkan tanda terkirim atau tanda terima.

| Jenis | Pemicu antrean |
|---|---|
| Pengajuan Disetujui | Keputusan seluruh paket sudah commit |
| Pengajuan Ditolak | Keputusan penolakan sudah commit; gunakan alasan layak disampaikan |
| Barang Siap Diambil | Kesiapan barang telah dicatat Petugas |
| Ruangan Siap Digunakan | Pemeriksaan awal dan kesiapan ruangan telah dicatat Petugas |
| Pengingat satu jam | Barang sudah diserahkan, ada unit masih di luar, dan `0 < tenggat − sekarang ≤ 60 menit` |
| Pengingat keterlambatan | Barang sudah diserahkan, ada unit masih di luar, dan `sekarang > tenggat` |

Gunakan satu identitas notifikasi per pengajuan dan jenis. Untuk pengingat waktu, tambahkan revisi tenggat. Perbarui kelayakan ketika antrean dibaca dan ketika Admin memilih tindakan pengingat. Konfirmasi ulang idempoten. Pesan hanya berisi data yang diperlukan seperti referensi, status, jadwal atau jumlah sisa. Email dapat tetap dicatat sebagai kontak. MVP memakai WhatsApp manual sebagai kanal eksternal dan Cek Status sebagai kanal web.

## 11.6 Skenario serah terima dan keterlambatan barang

Skenario ini membagi tanggung jawab Admin dan Petugas serta menjelaskan proyeksi waktu di backend. Status terlambat bukan keputusan administratif dan tidak perlu diubah manual oleh Admin.

1. **Mulai penyerahan.** Setelah pengajuan disetujui dan barang siap diambil, saat jadwal mulai Petugas membuka **Catat Serah Terima**. Petugas mencocokkan referensi dan identitas minimum peminjam, lalu mengisi jumlah aktual per jenis barang. Jumlah tidak boleh melampaui jumlah yang disetujui dan siap diserahkan. Jika pemeriksaan tidak cocok, Petugas menahan penyerahan dan mengeskalasi; backend tidak mencatat barang sebagai dipinjam.
2. **Commit serah terima.** Backend memvalidasi role Petugas, versi/status terkini, jumlah, kesiapan dan pencocokan peminjam. Dalam satu transaksi, backend menyimpan event, rincian jumlah aktual, waktu server, aktor, serta kunci idempotensi, lalu memperbarui proyeksi kewajiban barang. Hanya jumlah yang benar-benar diserahkan dihitung masih di luar. Pengajuan mulai Berlangsung setelah ada pemenuhan aktual yang sah. Retry dengan kunci dan payload sama tidak membuat serah terima ganda.
3. **Pantau tenggat.** Backend menghitung `sisa = tenggat - waktu_server` dari tenggat barang yang berlaku dan jumlah yang masih di luar. Jika sisa lebih dari 0 dan paling banyak 60 menit, pengingat satu jam tersedia. Jika waktu server melewati tenggat dan masih ada jumlah di luar, status waktu yang ditampilkan adalah **Terlambat Dikembalikan**. Pada waktu tepat tenggat, belum terlambat. Ini proyeksi saat baca/antrean notifikasi, bukan transisi status operasional tersimpan dan bukan tugas yang mengandalkan jam perangkat peminjam.
4. **Tindak lanjut Admin.** Admin melihat referensi, tenggat, jumlah sisa dan durasi keterlambatan pada pemantauan/antrean. Untuk pengingat, Admin meninjau pratinjau, membuka WhatsApp, mengirim secara manual, lalu menekan **Sudah Dikirim** agar aktor dan waktu konfirmasi tercatat. Backend mengunci ulang kelayakan sebelum konfirmasi; jika barang sudah kembali lengkap atau tenggat berubah, notifikasi lama tidak boleh dianggap masih berlaku. Sistem tidak mengirim pesan otomatis.
5. **Terima pengembalian.** Peminjam membawa barang ke Petugas. Petugas mencatat per kunjungan waktu aktual dan jumlah yang diterima, dipisahkan menurut hasil baik/rusak serta catatan insiden bila diperlukan. Backend menolak jumlah di atas sisa kewajiban, menyimpan event dan rincian secara atomik/idempoten, dan melepas alokasi hanya untuk jumlah yang sah. Barang rusak tidak otomatis kembali ke stok layak. Jika pengembalian parsial, sisa tetap dipantau dan indikator terlambat tetap berlaku setelah tenggat; jika sisa nol, pengingat keterlambatan keluar dari antrean aktif. Induk baru dapat selesai setelah seluruh kewajiban dan blocker diselesaikan.

**Batas kewenangan:** Admin memantau dan menghubungi peminjam serta menangani eskalasi administratif sesuai SOP; Petugas melakukan serah terima fisik, menerima barang, dan mencatat kondisi. Siapa yang menetapkan batas eskalasi, perpanjangan tenggat, dan konsekuensi keterlambatan masih **[KEPUTUSAN TERBUKA]**. MVP tidak mengenakan denda otomatis atau membuat nominal denda tanpa keputusan resmi.

---

# 12. Model Data, Arsitektur, dan Integrasi yang Diusulkan

## 12.1 Prinsip pemisahan data

PRD lama menggunakan `pengguna` dan identitas dari sesi login. Dalam model baru, **pemohon** berbeda dari **akun internal**; kategori Civitas/Umum dan subjenisnya bukan role autentikasi. Akun internal MVP hanya memiliki role Admin atau Petugas Inventaris & Fasilitas. Super Admin bukan prasyarat model MVP atau approval. Jangan menjadikan alamat email dari form sebagai akun admin, jangan mengharuskan `id_pengguna` peminjam ada terlebih dahulu, dan jangan mengganti foreign key lama secara langsung tanpa rencana migrasi.

## 12.2 Entitas konseptual yang diperlukan [USULAN, bukan SQL final]

| Entitas | Data inti | Hubungan / tujuan |
|---|---|---|
| `snapshot_pemohon` | kategori, subjenis, nama, email, nomor WhatsApp, NIM/NIP jika relevan, instansi | Tepat satu identitas untuk satu induk, bukan akun login atau master lintas pengajuan |
| `akun_internal` atau pengguna ber-role internal | nama, role Admin atau Petugas Inventaris, status, metode autentikasi | Login dua role pengelola MVP; otorisasi keputusan Admin dipisahkan dari tindakan operasional Petugas |
| `barang` | kode, nama, jenis, stok, kondisi, aturan kelayakan | Master inventaris |
| `ruangan` | kode, kapasitas, lokasi, fasilitas, status | Master ruangan |
| `peminjaman` | satu referensi, snapshot pemohon, nama/deskripsi kegiatan, interval kegiatan, status | Header satu kegiatan; tidak menyimpan daftar item sebagai teks |
| `detail_barang` | peminjaman, barang, kuantitas, interval barang, status kewajiban | Nol atau banyak baris jenis barang unik per induk |
| `detail_ruangan` | peminjaman unik, ruangan, interval penggunaan, status kewajiban | Nol atau satu baris per induk; tidak mewakili fasilitas tetap sebagai barang portabel |
| `fasilitas_ruangan` [USULAN pemisahan konseptual] | ruangan, nama/jenis fasilitas terpasang, jumlah | Tidak dialokasikan sebagai barang portabel; SQL lama justru memakai FK ke `barang` berjenis `tetap`, perlu pemetaan histori |
| `alokasi_barang` / `reservasi_ruangan` [USULAN] | detail, interval, kuantitas/ruang, status pelepasan | Cegah alokasi ganda, konflik, dan pelepasan berulang |
| `dokumen` | peminjaman, tipe identitas/proposal, lokasi privat, mime, byte, hash, status | Bukti administrasi tanpa URL publik |
| `consent` | peminjaman, versi syarat, waktu, bukti persetujuan | Audit persetujuan |
| `keputusan` | peminjaman, Admin, aksi, alasan penolakan, waktu | Satu keputusan administratif oleh Admin; bukan keputusan Petugas atau Super Admin |
| `event_barang` / `rincian_event_barang` | detail barang, Petugas, waktu, kuantitas, kondisi dan unit bila dikenal | Persiapan, serah terima, return parsial, pemeriksaan dan kehilangan |
| `event_ruangan` / `item_inspeksi_ruangan` | detail ruangan, Petugas, waktu, hasil fasilitas | Inspeksi awal/akhir, kesiapan, penggunaan aktual dan penyelesaian |
| `unit_barang`, `blokir_ruangan` | Unit teridentifikasi atau periode terdampak | Kelayakan fisik dan jadwal tanpa menyimpulkan histori |
| `insiden` / `tindak_lanjut_insiden` | komponen, temuan, status, disposisi, audit dan bukti privat jika ada | Tahan penyelesaian sampai blocker tuntas |
| `notifikasi_whatsapp` | induk, pemicu, revisi tenggat dan konfirmasi Admin | Identitas unik per notifikasi. Pengiriman tetap manual |
| `request_idempotensi` | lingkup, kunci, fingerprint dan hasil | Retry aman tanpa duplikasi |
| `audit_event` | aktor, aksi, waktu, referensi | Jejak perubahan |
| `akses_status` | hash verifier, penerbitan, kadaluarsa/pencabutan, penggunaan | Cek status aman tanpa akun; 0..n penerbitan untuk rotasi dengan maksimum satu aktif per induk [USULAN], atau satu record diganti + histori audit; OTP/kanal terverifikasi tetap opsi [KEPUTUSAN TERBUKA] |

Nama tabel adalah **rancangan konseptual**, bukan skema yang berjalan. Invariant lintas tabel: `count(detail_barang) + count(detail_ruangan) >= 1`, satu baris barang per `(id_peminjaman,id_barang)`, dan `detail_ruangan.id_peminjaman` unik. PK SQL lama pada kedua detail sudah mendukung keunikan itu, tetapi belum memuat interval terpisah. Persyaratan nonkosong memerlukan validasi transaksi atau constraint lintas tabel yang dirancang kemudian. Snapshot per pengajuan dipilih [USULAN] daripada master pemohon yang mengaitkan pengajuan anonim lintas waktu; data tidak diulang pada setiap detail. Lihat `SMARTLEND_V2_ERD.md`.

## 12.3 Siklus transaksi dan konsistensi

1. Input tervalidasi secara server-side.
2. Berkas ditempatkan sebagai objek sementara yang tidak dapat diakses publik.
3. Dalam transaksi DB, buat satu snapshot pemohon dan satu header, semua detail barang (0..n), satu detail ruangan bila ada (0..1), metadata dokumen, serta persetujuan; tolak pengajuan kosong.
4. Siapkan referensi unik di dalam transaksi bila diperlukan; **ungkap/terbitkan ke pemohon hanya sesudah komit terkonfirmasi dan dokumen wajib tersedia privat**. Jangan tampilkan referensi sukses jika hasil commit masih ambigu.
5. Jika insert gagal **sebelum** commit, rollback DB dan bersihkan staging. Jika hasil commit tidak pasti, periksa idempotency key sebelum retry. Jika finalisasi berkas gagal **setelah** commit, DB tidak bisa di-rollback biasa: tahan keterlihatan bisnis dan sukses publik, catat untuk pemulihan/kompensasi terkontrol, serta pastikan retry tidak membuat induk kedua. Strategi finalisasi dan pemulihan ini masih [USULAN], bukan jaminan implementasi.
6. Saat Admin memutuskan approval satu tingkat, periksa ulang setiap detail dan konflik kalender; **[DISEPAKATI R0.5]** alokasikan seluruh paket secara atomik saat disetujui, tanpa alokasi parsial. Operasi barang/ruangan dicatat terpisah; induk baru selesai setelah seluruh kewajiban beres. Demo Fase 0 membuktikan subset barang saja.

Storage file dan transaksi SQL sering tidak berbagi satu transaksi fisik; implementasi harus mempunyai **strategi kompensasi**, bukan sekadar menganggap `BEGIN/COMMIT` SQL otomatis mengembalikan file yang sudah terunggah.

**[EXISTING] Artefak historis MySQL/MariaDB `smartlend_tubes.sql`:** `pengguna` adalah entitas akun; `peminjaman.id_peminjam` wajib dan ber-FK ke `pengguna`, `id_admin` juga ber-FK ke `pengguna`; `kode_peminjaman` unik tetapi belum otomatis merupakan rahasia akses; `status` hanya `varchar(15)` tanpa state machine yang ditegakkan skema; `barang` memuat `stok_total`, `jenis` tanpa stok layak/eligibility; `detail_barang` memuat `jumlah`; `ruangan` memuat `status_operasional`, `detail_ruangan` dan `fasilitas_ruangan` terpisah; `pengembalian` merujuk `id_petugas` ke `pengguna` dan menyimpan kondisi/catatan. Tidak terlihat entitas dokumen, consent, snapshot pemohon tanpa akun, alokasi berbasis interval, atau token tracking pada dump tersebut. Ini identifikasi kesenjangan, bukan perintah migrasi. Lihat desain fisik untuk skema SQLite demo yang aktif.

**[EXISTING] Verifikasi R0.4:** PK komposit `detail_barang(id_peminjaman,id_barang)` memungkinkan beberapa jenis barang tanpa duplikasi jenis; PK tunggal `detail_ruangan(id_peminjaman)` membatasi satu ruangan per induk. Keduanya belum memuat interval sendiri; `peminjaman.waktu_mulai/waktu_selesai` tunggal tidak memisahkan jadwal kegiatan, barang dan ruang. `pengembalian.id_peminjaman` juga unik sehingga satu catatan agregat lama tidak cukup untuk multi-item/parsial. Contoh seed lama mengisi barang **dan** ruangan pada induk yang sama, tetapi tidak membuktikan alur baru, tanpa-login, atau penanganan operasionalnya. Jangan mengubah FK atau histori lama tanpa migrasi terpisah.

**[USULAN]** rancangan aditif pada database uji kelak: snapshot pemohon terpisah dari akun internal, metadata kelayakan item dan kondisi unit, relasi alokasi interval/jumlah per permohonan yang idempoten, metadata dokumen privat, bukti consent, audit keputusan/serah-terima, dan bukti akses status yang terlindungi. Pertahankan ID dan transaksi lama lewat strategi migrasi/backfill yang ditinjau; jangan membuat pseudo-user untuk pemohon anonim atau menyimpulkan SQL lama sudah mendukung model ini. Ketergantungan SQL terhadap SKPL/DPPL masih [KEPUTUSAN TERBUKA].

## 12.4 Kontrak API kandidat [USULAN]

| Metode/rute konseptual | Fungsi | Akses |
|---|---|---|
| `GET /api/catalog/items` | Katalog barang publik | Publik |
| `GET /api/catalog/rooms` | Katalog ruangan jika aktif | Publik |
| `POST /api/requests` | Buat satu induk, daftar detail barang, opsional satu ruangan, snapshot, consent, dokumen secara konsisten | Publik dengan proteksi penyalahgunaan |
| `POST /api/requests/{id}/documents` | Unggah dokumen menggunakan sesi pengajuan aman | Pemohon yang memegang token sementara |
| `POST /api/request-status/verify` | Verifikasi hak memeriksa status | Publik dengan bukti tambahan |
| `GET /api/request-status/{ref}` | Status minimal tanpa PII setelah verifikasi | Terverifikasi khusus permohonan |
| `GET /api/internal/requests` | Daftar permohonan untuk keputusan dan operasi sesuai kewenangan | Admin: status/riwayat sesuai kewenangan; Petugas: yang telah disetujui beserta tahapan operasionalnya |
| `POST /api/internal/requests/{id}/decision` | Persetujuan/penolakan administratif satu tingkat, alasan wajib jika ditolak | Hanya Admin |
| `POST /api/internal/requests/{id}/handover` | Serah-terima hanya setelah disetujui | Hanya Petugas Inventaris & Fasilitas |
| `POST /api/internal/requests/{id}/return` | Pengembalian dan kondisi barang | Hanya Petugas Inventaris & Fasilitas |
| `POST /api/internal/requests/{id}/room-operation` | Catat inspeksi, kesiapan, penggunaan dan penyelesaian ruang | Petugas Inventaris & Fasilitas |

Pemetaan API target lengkap, termasuk pusat WhatsApp, ada di [System Overview](SMARTLEND_V2_SYSTEM_OVERVIEW.md). Endpoint, payload, metode upload, validasi, dan otorisasi perlu desain teknis terpisah. Jangan percaya kategori, stok, role, atau status yang dikirim klien tanpa validasi backend.

## 12.5 Strategi migrasi terhadap SQL lama

- Inventarisasi seluruh primary key, foreign key, enum/check, dan akun lama dari `smartlend_tubes.sql` dan migration/seed terpisah.
- Pilih hubungan baru `peminjaman` → `pemohon` tanpa memutus transaksi legacy.
- Audit PK detail barang/ruangan yang sudah mendukung kardinalitas dasar; rancang jadwal anak, return per detail dan strategi histori lama tanpa menghapus FK lama.
- Rancang kolom baru bertahap (nullable/backfill bila perlu) dan test pada database salinan/disposable.
- Pastikan hanya Admin dan Petugas Inventaris & Fasilitas sebagai role internal MVP yang bisa mengakses transaksi sesuai kewenangan; jangan mensyaratkan Super Admin untuk approval.
- Jangan mengubah atau menjalankan file SQL asli hanya karena PRD ini direvisi.
- Jadwalkan audit retensi/penyimpanan dokumen secara terpisah sebelum menerima unggahan identitas nyata.

---

# 13. Katalog Kebutuhan Fungsional dan Prioritas

Kebutuhan berikut adalah **target** yang harus diuji, bukan fitur yang sudah dipastikan berjalan. Prioritas **M** = Must target produk; **S** = Should; **K** = kondisional sesuai kebijakan; **D** = ditunda. Cakupan akademik ditinjau terpisah.

## 13.1 Akses publik, kategori, dan form

| ID | Kebutuhan fungsional | Prioritas | Kriteria singkat |
|---|---|:---:|---|
| SL-FR-001 | Beranda dan katalog tersedia tanpa login | M | Pengunjung anonim membuka katalog |
| SL-FR-002 | Menampilkan detail barang serta syarat peminjaman | M | Detail yang relevan tampil |
| SL-FR-003 | Pencarian/filter barang | S | Filter tak menghilangkan item sah |
| SL-FR-004 | Ketersediaan barang menurut jumlah, kondisi layak, eligibility dan interval | M | Tidak menyetujui alokasi melebihi stok layak; katalog demo tidak mengklaim live |
| SL-FR-005 | Memilih kategori peminjam dua opsi utama | M | Tidak ada opsi ketiga di level utama |
| SL-FR-006 | Civitas memiliki subjenis Mahasiswa/Dosen/Staf | M | Field internal sesuai subjenis |
| SL-FR-007 | Umum memiliki subjenis Perorangan/Instansi Luar | M | Tidak memaksa NIM/NIP |
| SL-FR-008 | Mengumpulkan nama, nomor WhatsApp, email kontak | M | Validasi kontak dan normalisasi WhatsApp pada server |
| SL-FR-009 | Mengumpulkan NIM untuk mahasiswa | M | NIM tidak muncul bagi Umum |
| SL-FR-010 | Mengumpulkan identitas unit/pegawai bagi dosen/staf sesuai kebijakan | M/K | NIP atau alternatif [KEPUTUSAN TERBUKA]; jangan mengubah K menjadi W |
| SL-FR-011 | Mengumpulkan nama instansi untuk subjenis Instansi Luar | M | Wajib hanya untuk subjenis ini |
| SL-FR-012 | Memilih barang, jumlah, dan waktu | M | Input valid, stok dicek |
| SL-FR-013 | Nama kegiatan dan lokasi yang relevan | M | Field terpenuhi |
| SL-FR-014 | Deskripsi kegiatan dan alasan peminjaman | M | Tidak kosong/spasi |
| SL-FR-015 | Upload proposal PDF opsional ≤10 MB | M | Tidak ada proposal tetap boleh submit |
| SL-FR-016 | Upload identitas gambar JPG/JPEG/PNG/WEBP wajib ≤10 MB | M | Berkas invalid ditolak |
| SL-FR-017 | Persetujuan syarat dan privacy notice wajib | M | Checkbox kosong memblokir submit |
| SL-FR-018 | Pratinjau ringkasan permohonan | S | Item, jadwal, kontak dapat ditinjau |
| SL-FR-019 | Validasi server + error per field | M | Error tidak menciptakan transaksi |
| SL-FR-020 | Pengajuan disimpan atomik dengan status awal menunggu | M | Header/detail/dokumen konsisten |

## 13.2 Pengelolaan, status, dan keamanan

| ID | Kebutuhan fungsional | Prioritas | Kriteria singkat |
|---|---|:---:|---|
| SL-FR-021 | Nomor pengajuan diterbitkan setelah penyimpanan sukses | M | Referensi unik; kode akses acak terpisah dan diterbitkan melalui konfirmasi privat |
| SL-FR-022 | Cek status tanpa akun dengan proteksi akses | M | Referensi saja bukan kredensial; verifikasi tambahan, data minimal, pembatasan percobaan di backend |
| SL-FR-023 | Admin login internal dan otorisasi | M | Hanya Admin dapat memutuskan; pengunjung ditolak |
| SL-FR-024 | Admin memeriksa kelengkapan identitas/dokumen, deskripsi dan tujuan kegiatan, serta kelayakan peminjam | M | Akses dokumen privat; status/riwayat sesuai kewenangan |
| SL-FR-025 | Hanya Admin menyetujui atau menolak secara administratif dalam satu tingkat, dengan alasan wajib saat menolak | M | Keputusan, waktu, dan aktor tercatat; tidak menunggu Super Admin |
| SL-FR-026 | Stok/jadwal diperiksa ulang secara atomik sebelum keputusan Admin; alokasi pada approval | M untuk cek ulang | Waktu alokasi [DISEPAKATI R0.5]; tidak overbooking atau approval semu demo |
| SL-FR-027 | Petugas Inventaris & Fasilitas login internal dan otorisasi | M | Mengakses permohonan yang telah disetujui beserta status operasionalnya; tidak dapat menyetujui/menolak |
| SL-FR-028 | Petugas menyiapkan, memeriksa, dan mengonfirmasi serah-terima setiap detail barang disetujui | M | Catatan waktu/kuantitas/kondisi per jenis; `dipinjam` pada anak barang, bukan room-only |
| SL-FR-029 | Petugas menerima pengembalian per jenis, memeriksa kondisi dan mencatat rusak/hilang sesuai SOP | M | Induk `selesai` hanya setelah semua kewajiban terselesaikan [DISEPAKATI]; stok rusak/hilang tidak otomatis layak |
| SL-FR-030 | Pembatalan sesuai kebijakan | S | [KEPUTUSAN TERBUKA] aktor/tenggat; lepaskan alokasi sekali bila sudah disetujui |
| SL-FR-031 | Notifikasi/konfirmasi yang aman | S | Tidak berisi identitas lengkap di kanal publik |
| SL-FR-032 | Audit event penting | M | Perubahan dapat ditelusuri |
| SL-FR-033 | Penyimpanan dan akses dokumen privat | M | URL publik ditolak |
| SL-FR-034 | Pencatatan versi persetujuan dan penghapusan sesuai kebijakan | M untuk produksi | Bukti dan masa simpan jelas |
| SL-FR-035 | Pencegahan spam dan penyalahgunaan endpoint anonim | M untuk produksi | Rate limit dan kontrol volume |

## 13.3 Ruangan, pengajuan gabungan dan batas pengembangan

| ID | Kebutuhan fungsional | Prioritas | Kriteria singkat |
|---|---|:---:|---|
| SL-FR-036 | Katalog ruangan dengan detail lokasi/kapasitas/fasilitas | M target produk | Aktif hanya bila demo jujur atau implementasi tersedia; MVP akademik terbuka |
| SL-FR-037 | Pemilihan jadwal ruangan dan cek konflik | M target produk | Interval overlap ditolak saat approval riil |
| SL-FR-038 | Pengajuan ruangan menggunakan form kategori & dokumen yang sama | M target produk | Room-only valid tanpa detail barang; satu pemohon/kegiatan |
| SL-FR-039 | Barang portabel tambahan untuk ruangan | M target produk | Banyak jenis barang boleh bersama satu ruangan, fasilitas tetap tidak dihitung ganda |
| SL-FR-040 | Aturan kelayakan layanan bagi kategori Umum | M (policy gate) | [KEPUTUSAN TERBUKA] opsi B direkomendasikan; item berizin diumumkan sebelum submit nyata |
| SL-FR-041 | Permintaan klarifikasi dokumen/identitas | S | Status formal dan audit klarifikasi menunggu keputusan |
| SL-FR-042 | Admin mengelola master barang, ruangan, sumber daya dan jadwal | M | Guard server Admin; Petugas mencatat kondisi fisik sesuai kewenangan |
| SL-FR-043 | Pembayaran, deposit, denda otomatis | D | Tidak ada checkout pada MVP |
| SL-FR-044 | Microsoft SSO untuk peminjam | D | Tidak diwajibkan |
| SL-FR-045 | Rencana Peminjaman sementara untuk barang saja, ruangan saja, atau gabungan | M target produk; cakupan akademik terbuka | Bukan reservasi; perubahan pilihan/jadwal memicu validasi ulang |
| SL-FR-046 | Kelola beberapa jenis barang unik beserta kuantitasnya | M target produk | Pilih ulang memperbarui baris; jumlah bulat positif |
| SL-FR-047 | Pilih maksimal satu ruangan per rencana/pengajuan | M target produk | Pilihan kedua harus mengganti secara eksplisit |
| SL-FR-048 | Tolak rencana kosong dan validasi seluruh detail pada submit | M target produk | Paling sedikit satu detail valid; tidak ada induk parsial |
| SL-FR-049 | Simpan satu induk, satu pemohon/kegiatan/consent/referensi dan semua detail secara konsisten | M target produk | Dua barang + satu ruangan tidak mencipta tiga induk |
| SL-FR-050 | Admin memeriksa seluruh detail, kelayakan dan konflik sebelum satu keputusan | R0.5 [DISEPAKATI] | Setuju/tolak seluruh paket; kekurangan satu detail memblokir approval, bukan auto-reject |
| SL-FR-051 | Catat pemenuhan per detail barang dan penggunaan ruangan secara terpisah | M target produk | Petugas menangani operasi ruangan; SOP akses fisik terbuka |
| SL-FR-052 | Hitung status induk dari kewajiban anak dan cegah penyelesaian dini | M target produk | Invariant semua kewajiban selesai/terselesaikan sah [DISEPAKATI] |
| SL-FR-053 | Cek konflik ruangan dan cegah alokasi ganda secara atomik serta idempoten pada keputusan | R0.5 [DISEPAKATI] | Alokasi seluruh paket saat approval; tidak pernah double booking |

**Catatan:** jumlah requirement tidak menentukan kualitas dokumen. Setiap requirement perlu bukti uji, pemilik keputusan, dan desain teknis pada saat implementasi.

---

## 13.4 Tambahan Fase 1

| ID | Kebutuhan | Prioritas | Kriteria ringkas |
|---|---|---|---|
| SL-FR-054 | Pisahkan kondisi umum dan ketersediaan untuk barang dan ruang | M | Tampilkan informasi publik yang layak; kondisi tidak layak memblokir approval pada periode terdampak |
| SL-FR-055 | Pisahkan dua menu Petugas dan catat pemeriksaan/kesiapan/penggunaan ruangan | M | Awal → siap → penggunaan aktual → akhir → penyelesaian; tidak memakai return barang |
| SL-FR-056 | Catat hasil kondisi barang, pengembalian parsial dan tindak lanjut insiden barang/ruang | M | Jumlah, waktu, pihak dan bukti privat bila tersedia; unit berstatus tidak layak tetap ditahan |
| SL-FR-057 | Tampilkan progres aman, jadwal, jumlah sisa, tenggat dan keterlambatan | M | Waktu server dan WIB; overlay keterlambatan tidak mengubah tahap operasional |
| SL-FR-058 | Sediakan antrean Click-to-Chat enam jenis dan konfirmasi manual khusus Admin | M | Nomor dari snapshot, pesan terenkode, pembukaan chat terpisah dari audit Sudah Dikirim |
| SL-FR-059 | Hitung pengingat satu jam dan terlambat dari barang yang masih di luar | M | Perhitungkan return parsial, perubahan tenggat dan deduplikasi |
| SL-FR-060 | Pusatkan pemantauan jadwal, pemenuhan, dan insiden pada Admin | M | Kedua alur dapat dipantau melalui induk dan data sesuai izin |

# 14. Kebutuhan Nonfungsional, Acceptance Criteria, dan Strategi QA

## 14.1 Kebutuhan nonfungsional

| ID | Area | Persyaratan terukur atau teknik pemeriksaan |
|---|---|---|
| SL-NFR-001 | Aksesibilitas | Semua input berlabel; navigasi keyboard, fokus, error, heading dan skip link dapat digunakan |
| SL-NFR-002 | Responsivitas | Alur form/katalog dapat dipakai pada viewport mobile dan desktop yang ditentukan saat QA |
| SL-NFR-003 | Privasi | Identitas tidak tersedia pada route, asset, atau dokumen publik |
| SL-NFR-004 | Keamanan upload | Tipe konten dan batas 10 MB diperiksa juga di server |
| SL-NFR-005 | Otorisasi | Backend memverifikasi dua role internal MVP; hanya Admin dapat memutuskan approval, Petugas hanya mengubah status operasional permohonan disetujui; bukan hanya UI hide atau approval frontend demo |
| SL-NFR-006 | Integritas transaksi | Kegagalan satu bagian permohonan tidak membuat data bisnis parsial |
| SL-NFR-007 | Ketersediaan | Uji dua approval simultan, interval overlap/bersebelahan, serta larangan alokasi atau pelepasan ganda; backend atomik |
| SL-NFR-008 | Audit | Catat aktor Admin pada keputusan dan alasan penolakan; catat aktor Petugas, waktu, kondisi, dan perubahan status operasional; jangan log isi dokumen |
| SL-NFR-009 | Keamanan status | Nomor pengajuan tidak memberi akses penuh sendirian |
| SL-NFR-010 | Proteksi form anonim | Rate limiting, validasi dan proteksi spam/abuse bila backend tersedia |
| SL-NFR-011 | Kinerja | Target waktu muat/submit diusulkan dan diukur setelah platform diputuskan; tidak mengarang angka sekarang |
| SL-NFR-012 | Recovery | Kegagalan jaringan menampilkan pesan jelas dan tidak menggandakan permohonan |
| SL-NFR-013 | Penanganan data | Retensi dan prosedur penghapusan dokumen diputuskan sebelum data nyata dikumpulkan |
| SL-NFR-014 | Observabilitas | Kesalahan dapat ditelusuri memakai reference ID aman tanpa mencatat KTP lengkap |
| SL-NFR-015 | Kejujuran demo | Jika masih mock, copy UI tidak mengklaim dokumen berhasil tersimpan ke server |
| SL-NFR-016 | Konsistensi bundle | Submit/keputusan/pelepasan untuk banyak detail tidak menyisakan induk kosong, keputusan ganda, alokasi sebagian diam-diam atau pelepasan ganda |

## 14.2 Acceptance criteria — skenario Given / When / Then

| ID | Given | When | Then |
|---|---|---|---|
| AC-01 | Pengunjung tanpa akun | Membuka beranda/katalog/pengajuan | Tidak diarahkan ke login peminjam |
| AC-02 | Form baru terbuka | Memilih kategori | Pilihan utama hanya Civitas Akademika Telkom University dan Umum |
| AC-03 | Kategori Civitas dipilih | Memilih Mahasiswa | NIM wajib dan field relevan ditampilkan |
| AC-04 | Kategori Civitas dipilih | Memilih Dosen atau Staf | Field pegawai/unit relevan; tidak memaksa NIM |
| AC-05 | Kategori Umum dipilih | Memilih Perorangan | Tidak ada NIM/NIP wajib |
| AC-06 | Kategori Umum dipilih | Memilih Instansi Luar | Nama instansi dan penanggung jawab diminta |
| AC-07 | Proposal kosong, semua syarat lain valid | Mengirim permohonan | Tidak ditolak hanya karena proposal kosong |
| AC-08 | Proposal JPG atau PDF >10 MB | Memilih/mengirim file | Error proposal spesifik; file invalid tidak diproses |
| AC-09 | Tidak ada gambar identitas | Klik Kirim | Submit diblokir dan field identitas diberi error |
| AC-10 | Identitas PDF atau gambar >10 MB | Memilih file | Ditolak dengan pesan format/ukuran |
| AC-11 | Deskripsi hanya spasi | Klik Kirim | Error deskripsi wajib |
| AC-12 | Persetujuan belum dicentang | Klik Kirim | Submit diblokir, tautan syarat dapat dibuka |
| AC-13 | Semua field, dokumen, dan penyimpanan valid | Kirim | Satu permohonan Menunggu, satu referensi dan kode acak diberikan secara privat |
| AC-14 | Server menerima file dengan ekstensi palsu | Memvalidasi konten | Konten tidak sah ditolak |
| AC-15 | Berkas identitas tersimpan privat | Pengunjung membuka URL tanpa izin | Akses ditolak |
| AC-16 | Permohonan milik orang lain | Cek status tanpa verifikasi | Data pribadi dan dokumen tidak ditampilkan |
| AC-17 | Pemohon mengganti kategori sesudah mengisi form | Pindah dari Mahasiswa ke Umum | Field NIM tidak ikut dikirim; field baru divalidasi |
| AC-18 | Koneksi putus saat submit | Pemohon mencoba lagi | Tidak muncul duplikasi pengajuan bila transaksi sebelumnya sukses |
| AC-19 | Upload berkas sementara berhasil tetapi transaksi SQL gagal sebelum commit | Sistem menangani kegagalan | Tidak muncul sukses palsu; rollback transaksi aktif dan artefak sementara ditangani |
| AC-20 | Admin tidak login | Mengakses panel keputusan | Ditolak, tidak ada perubahan status |
| AC-21 | Admin sah telah memeriksa identitas/dokumen, kegiatan, kelayakan, dan stok/jadwal | Menolak permohonan | Alasan, aktor, dan waktu tercatat; status `ditolak` tanpa tahap kedua |
| AC-22 | Dua permohonan bersaing atas stok yang sama | Admin menyetujui bersamaan setelah cek ulang | Total alokasi tidak melampaui stok layak |
| AC-23 | Pengajuan barang telah `disetujui` oleh Admin | Petugas memeriksa dan menyerahkan detail barang secara sah | Hanya Petugas Inventaris & Fasilitas yang sah mencatat serah terima. Anak barang tampil Sedang Dipinjam dan induk Berlangsung. Pengajuan room-only mengikuti event ruangan |
| AC-24 | Barang dikembalikan rusak atau dilaporkan hilang | Petugas mencatat kondisi dan resolusi menurut SOP | Insiden tercatat, unit tidak otomatis layak; induk `selesai` hanya bila semua kewajiban barang/ruang selesai atau terselesaikan sah [DISEPAKATI] |
| AC-25 | Dua pemohon mencoba kode status yang sama | Pemohon tanpa bukti akses valid | Informasi personal tidak bocor |
| AC-26 | Aplikasi hanya memakai state React | Form didemokan | UI menyatakan simulasi, bukan penyimpanan permanen |
| AC-27 | Layanan ruangan belum dibangun | Pengunjung membuka layanan | Tidak ada tombol booking palsu yang mengklaim berhasil |
| AC-28 | Pengelola mempunyai role Petugas Inventaris & Fasilitas saja | Mencoba menyetujui atau menolak via endpoint keputusan Admin | Ditolak dengan pemeriksaan otorisasi server; keputusan tidak berubah |
| AC-29 | Permohonan `menunggu`, Admin sah, dokumen dan kelayakan memenuhi syarat, stok/jadwal tersedia saat cek ulang | Admin menyetujui | Status `disetujui` tercatat sekali dan langsung masuk daftar operasional Petugas tanpa approval Super Admin |
| AC-30 | Katalog belum memiliki daftar item Umum yang disahkan | Pengunjung Umum melihat katalog | Dapat browsing; tidak ada klaim item boleh diajukan atau submit nyata yang menjanjikan approval |
| AC-31 | Item aktif tetapi tidak ditandai eligible untuk kategori peminjam menurut kebijakan yang disahkan | Pemohon mencoba submit/approval | Server menolak tindakan; tidak mengalokasikan stok, tanpa mengubah status diam-diam |
| AC-32 | Dua Admin meninjau permohonan `menunggu` yang sama | Keduanya memutuskan hampir bersamaan | Hanya satu keputusan sah, satu perubahan alokasi paling banyak, jejak audit konsisten |
| AC-33 | Pengembalian sah suatu detail barang sudah tercatat, walau induk lain masih terbuka | Petugas mengirim event return yang sama lagi | Tidak terjadi pelepasan alokasi atau penambahan stok kedua kali |
| AC-34 | Rahasia akses status tidak valid, hilang, atau dicoba berulang | Pengunjung memeriksa status | Tidak menampilkan identitas/dokumen atau membocorkan keberadaan pengajuan; percobaan dibatasi dan pemulihan memerlukan verifikasi sah |
| AC-35 | Kategori/subjenis form berubah setelah pengisian | Pemohon mengganti Mahasiswa ke Umum Instansi Luar | Kontak/kegiatan yang masih relevan bertahan; NIM, error dan data yang tidak relevan hilang; nama instansi diwajibkan |
| AC-36 | Pengajuan `disetujui` tetapi barang fisik/jumlah/identitas tidak sesuai | Petugas hendak menyerahkan | Serah-terima ditahan; status tidak menjadi `dipinjam`; eskalasi sesuai SOP yang disahkan |
| AC-37 | Stok tersedia untuk interval dipinjam oleh dua pengajuan dengan jadwal overlap | Admin menyetujui pertama lalu kedua | Pemeriksaan atomik menolak alokasi melebihi stok layak; pickup pertama tidak mengurangi alokasi kedua kali |
| AC-38 | Pengunjung anonim membuka katalog sebelum backend pengajuan tersedia | Melihat detail barang dan jalur akses internal | Boleh browsing tanpa login, login pengelola tetap terpisah; tidak ada unggah identitas asli atau klaim permohonan tersimpan |

### Kriteria penerimaan pengajuan gabungan dari v0.5

Skenario berikut menguji **target** setelah ketergantungan backend/SOP diputuskan, bukan bukti implementasi saat ini.

| ID | Given | When | Then | Status |
|---|---|---|---|---|
| AC-COMB-01 | Dua jenis barang valid dengan jumlah positif | Pemohon mengirim satu form | Satu induk dan referensi, dua detail barang, satu identitas/kegiatan | [DISEPAKATI] arah produk |
| AC-COMB-02 | Satu ruangan valid, tanpa barang | Pemohon mengirim form | Satu induk dan satu detail ruangan, nol detail barang; tidak memakai status serah-terima barang | [DISEPAKATI] arah produk |
| AC-COMB-03 | Beberapa barang dan satu ruangan valid | Pemohon mengirim form | Satu induk, banyak detail barang, satu detail ruangan, satu consent dan referensi | [DISEPAKATI] arah produk |
| AC-COMB-04 | Rencana kosong | Pemohon mengirim form | Ditolak tanpa membuat induk/referensi | [DISEPAKATI] |
| AC-COMB-05 | Satu ruangan sudah dipilih | Pemohon memilih ruangan kedua | Tawarkan penggantian eksplisit, tidak ada dua baris ruangan | [DISEPAKATI] |
| AC-COMB-06 | Ruangan sudah dialokasikan pada interval overlap | Admin mencoba menyetujui permohonan lain | Tidak ada reservasi kedua atau alokasi barang parsial; induk tetap menunggu tanpa penolakan otomatis | [DISEPAKATI R0.5] |
| AC-COMB-07 | Satu jenis barang dari bundle tak tersedia | Admin hendak menyetujui | Approval ditolak sistem tanpa mutasi atau alokasi sebagian; status tetap menunggu sampai Admin memutuskan menolak dengan alasan atau menindaklanjuti sesuai SOP | [DISEPAKATI R0.5] |
| AC-COMB-08 | Ruangan selesai, satu unit barang belum kembali | Petugas menutup penggunaan ruangan | Induk tidak menjadi selesai; kewajiban barang tetap tercatat | [DISEPAKATI] invariant penyelesaian |
| AC-COMB-09 | Dua Admin memutuskan pengajuan/ruang/stok bersaing | Keputusan terjadi bersamaan | Satu keputusan per induk, tanpa overbooking/alokasi ganda; pihak kalah menerima konflik | Integritas [DISEPAKATI] |
| AC-COMB-10 | Pengunjung tahu referensi tetapi bukan faktor verifikasi | Meminta status orang lain | Tidak ada identitas/dokumen yang terungkap, percobaan dibatasi | [DISEPAKATI] proteksi; verifikasi server dengan referensi dan kode |
| AC-COMB-11 | Jenis barang sama ditambahkan dua kali | Pemohon menyunting jumlah | Hanya satu detail per jenis, jumlah valid terbaru | [DISEPAKATI] |
| AC-COMB-12 | Proposal tidak ada, gambar identitas valid <=10 MB, consent dicentang | Pemohon mengirim | Proposal tetap opsional; validasi server format/ukuran tetap wajib | [DISEPAKATI] |
| AC-COMB-13 | Upload berhasil tetapi penyimpanan detail kedua gagal | Server membatalkan transaksi | Tidak ada sukses/referensi terbit, artefak sementara ditangani | [DISEPAKATI] integritas |
| AC-COMB-14 | Pengembalian sebagian atau rusak belum terselesaikan | Petugas mencatat hasil | Sisa tetap terbuka, stok layak tidak bertambah untuk unit tidak layak; return ulang tidak menambah stok lagi | Prinsip stok [DISEPAKATI]; resolusi SOP terbuka |
| AC-COMB-15 | Pengguna mengganti Mahasiswa menjadi Instansi Luar | Form diperbarui | NIM dibersihkan, nama instansi diwajibkan, data kegiatan bersama tetap ada | [DISEPAKATI] |
| AC-COMB-16 | DB terlanjur commit tetapi finalisasi dokumen identitas privat gagal | Sistem mendeteksi kegagalan dan pemohon mencoba lagi | Tidak ada referensi/sukses palsu atau dokumen publik; pengajuan belum dilayani sebagai siap, pemulihan tercatat, retry key sama tidak membuat induk kedua | Integritas [DISEPAKATI]; strategi pemulihan [USULAN] |

### Kriteria rancangan tambahan R1.1A

ID AC-01..38 dan AC-COMB-01..16 tetap berlaku. Kriteria AC-R11A-01..09 pada [traceability R1.1A](SMARTLEND_V2_TRACEABILITY.md) menegaskan pengujian dua jenis barang, stok berubah, approval paket atomik, penolakan beralasan, dua Admin bersamaan, return parsial/insiden, room-only/gabungan, tracking referensi + kode rahasia, kegagalan commit/finalisasi, pemisahan navigasi role, dan kesiapan barang sebelum pickup. Kriteria itu **target tes backend/UX**, bukan laporan tes yang sudah lulus. Keputusan R0.5 tidak mengesahkan kelayakan item Umum, SOP ruangan, lokasi/jam layanan, atau retensi dokumen.

### Kriteria penerimaan Fase 1 untuk pengujian implementasi

| ID | Kondisi dan tindakan | Hasil yang diharapkan |
|---|---|---|
| AC-F1-01 | Ruang disetujui. Petugas mencoba menandai siap sebelum pemeriksaan awal, lalu mengulangi setelah inspeksi layak. | Percobaan awal ditolak; kesiapan setelah inspeksi dicatat dan menghasilkan tugas WhatsApp yang sesuai. |
| AC-F1-02 | Jadwal ruangan berakhir dan pemeriksaan akhir belum ada atau insiden masih terbuka. | Ruang dan induk tetap belum selesai; pemeriksaan dan resolusi sah memungkinkan penyelesaian jika barang juga tuntas. |
| AC-F1-03 | Ruang tidak layak selama interval yang bertabrakan dengan paket gabungan. | Approval gagal, pengajuan tetap menunggu dan tidak ada alokasi barang atau reservasi ruang baru. |
| AC-F1-04 | Sebagian jumlah barang kembali, termasuk hasil perlu pemeriksaan atau rusak. | Sisa fisik tepat, catatan per kunjungan terjaga, unit tidak layak tetap ditahan, induk tidak selesai saat ada blocker. |
| AC-F1-05 | Barang masih di luar dengan sisa waktu 60 menit + 1 ms, 60 menit, 1 ms, 0 ms, dan −1 ms. | Pengingat satu jam hanya pada 60 menit dan 1 ms. Lewat tenggat menghasilkan pengingat keterlambatan. Status operasional tidak berubah. |
| AC-F1-06 | Peminjam dengan bukti sah membuka status setelah return parsial dalam keadaan terlambat. | Jumlah sisa dan tenggat WIB tampil bersama Pengembalian Sebagian dan Terlambat Dikembalikan. Dokumen, kontak dan catatan internal tidak keluar. |
| AC-F1-07 | Admin membuka chat untuk setiap jenis pemicu memakai kontak pengajuan valid. | Nomor internasional dan pesan sesuai; penolakan menyertakan alasan yang layak; pembukaan belum menandai dikirim; Petugas ditolak oleh API. |
| AC-F1-08 | Dua aksi konfirmasi identik, lalu tenggat berubah yang sah atau barang kembali lengkap. | Konfirmasi ganda satu catatan; perubahan tenggat yang sah memberi identitas pengingat baru; sisa nol mengeluarkan pengingat dari antrean aktif. |
| AC-F1-09 | Admin dan Petugas mencoba mengubah master, kondisi fisik, dan keputusan di luar izin masing-masing. | Otorisasi server mengikuti matriks per aksi; audit mengikuti mutasi yang berhasil; aktivitas publik tidak memperoleh data privat. |
| AC-F1-10 | Paket gabungan berisi fasilitas terpasang dan barang portabel dengan ruangan selesai lebih dulu. | Fasilitas tidak dihitung pada stok barang; induk terbuka hingga return dan seluruh blocker terselesaikan. |
| AC-F1-11 | Pemohon memasukkan nomor WhatsApp lokal yang dapat dinormalisasi, nomor internasional, atau nomor ambigu. | Server menyimpan digit internasional ekuivalen untuk dua format sah dan memberi error field untuk input ambigu. |
| AC-F1-12 | Pemohon melihat kalender dan kondisi sumber daya sebelum persetujuan, lalu membuka agenda pengajuan lain melalui katalog. | Kondisi dan ketersediaan dibedakan; jam/sisa aggregate boleh tampil, data pribadi pengajuan lain tetap privat. |
| AC-F1-13 | SOP pembatalan belum disetujui atau aktor belum berwenang. | Pembatalan tidak aktif dan tidak melepaskan alokasi. Setelah SOP aktif, uji pembatalan dengan hak/waktu sah dan pelepasan tepat sekali. |
| AC-F1-14 | Pemohon anonim menyelesaikan checkout dan pengajuan melewati tenggat. | Tidak ada gerbang SSO, pembayaran, deposit atau denda otomatis. |

## 14.3 Matriks uji khusus form dan upload

| Test ID | Variasi | Diharapkan |
|---|---|---|
| FT-01 | Mahasiswa + KTM valid | Form valid bila syarat lain lengkap |
| FT-02 | Dosen/staf tanpa NIM | Tidak ditolak karena tidak punya NIM mahasiswa |
| FT-03 | Umum perorangan tanpa NIP | Diterima bila syarat Umum lengkap |
| FT-04 | Instansi luar tanpa nama instansi | Ditolak, field spesifik |
| FT-05 | Proposal opsional tidak dipilih | Tetap lanjut |
| FT-06 | Proposal `.pdf` sesuai konten | Diterima jika ≤10 MB |
| FT-07 | Proposal `.png` | Ditolak |
| FT-08 | File identitas `.jpg`, `.jpeg`, `.png`, `.webp` | Diterima bila valid |
| FT-09 | Identitas `.pdf` | Ditolak |
| FT-10 | File lebih besar 10 MB | Ditolak |
| FT-11 | File kosong/ekstensi palsu | Ditolak server |
| FT-12 | Checkbox tidak dicentang | Submit diblokir |
| FT-13 | Deskripsi kosong atau whitespace | Submit diblokir |
| FT-14 | Submit berulang cepat | Paling banyak satu permohonan berhasil |
| FT-15 | Ubah kategori setelah mengisi NIM | Data NIM tidak diteruskan pada Umum |
| FT-16 | Error jaringan/upload | Form tidak menunjukkan sukses palsu |

## 14.4 Strategi pengujian berlapis

1. **Unit:** validator kategori, field wajib, ukuran/format berkas, status/transisi, perhitungan ketersediaan.
2. **Integrasi:** penyimpanan permohonan dan berkas, keputusan satu tingkat oleh Admin dengan cek ulang stok/jadwal, penolakan keputusan oleh Petugas, status, serah-terima, rollback, serta isolasi data.
3. **Browser:** alur dari landing hingga bukti pengajuan pada desktop/mobile, error, fokus keyboard, koneksi lambat.
4. **Security checks:** akses URL privat tanpa token, cross-role, tipe konten palsu, brute force kode status, abuse submit, pengungkapan PII di log.
5. **Data testing:** database disposable dengan data sintetis, menjaga akun dan foreign key legacy.
6. **UAT akademik:** kelompok/dosen menguji use case yang telah disetujui; hasil dicatat dengan tangkapan layar yang tidak memuat identitas nyata.

**Kriteria rilis:** semua *Must* yang disepakati lulus pada lingkungan target, tidak ada defect kritis/tinggi terbuka, ada penanggung jawab data pribadi dan kebijakan upload, serta SKPL/DPPL/SQL telah direkonsiliasi. TypeScript/build PASS saja **tidak cukup** untuk menyatakan fitur upload atau database terintegrasi.

---

# 15. Risiko, Keputusan Terbuka, Rencana Migrasi, dan Persetujuan

## 15.1 Register risiko

| ID | Risiko | Dampak | Mitigasi yang diwajibkan |
|---|---|---|---|
| R-01 | KTP/SIM/KTM terekspos publik | Kebocoran identitas | Penyimpanan privat, otorisasi unduh, minimisasi, retensi |
| R-02 | Peminjam mengaku civitas tanpa verifikasi | Penyalahgunaan fasilitas | Pengecekan admin dan aturan kelayakan |
| R-03 | Form anonim dibanjiri spam | Beban admin/storage | Rate limit, proteksi abuse, kuota upload |
| R-04 | Status bisa ditebak lewat nomor berurutan | Kebocoran data permohonan | Token acak dan verifikasi tambahan |
| R-05 | Bentrok alokasi/stok | Pengajuan tidak dapat dipenuhi | Recheck atomik di approval |
| R-06 | Berkas terunggah, SQL gagal | File yatim atau status palsu | Staging + kompensasi + idempotency |
| R-07 | Login peminjam lama masih jadi gate | Alur baru tidak konsisten | Audit routing sebelum implementasi |
| R-08 | SQL `pengguna` tidak cocok dengan pemohon tanpa akun | FK dan riwayat terganggu | Migrasi bertahap pada DB salinan |
| R-09 | Hak role hanya dilindungi frontend | Admin/petugas bisa dipalsukan | Otorisasi backend sebelum rilis nyata |
| R-10 | Ruangan ditampilkan tanpa logika jadwal | Double booking / klaim palsu | Label belum tersedia hingga siap |
| R-11 | Kebijakan umum/instansi luar belum jelas | Konflik layanan | Putuskan daftar item/ruang yang eligible |
| R-12 | Dokumen lama masih mensyaratkan login | Konflik penilaian akademik | Change request SKPL/DPPL dan persetujuan tim/dosen |
| R-13 | Foto kartu identitas asli dipakai untuk demo | Risiko privasi tanpa sistem aman | Selalu gunakan gambar sintetis dalam pitching |
| R-14 | Alur lama mengharuskan Super Admin atau memberi Petugas hak approval | Permohonan tertahan atau diputuskan role yang salah | Uji keputusan satu tingkat oleh Admin dan tolak aksi approval Petugas di backend |

## 15.2 Keputusan yang sudah disepakati dan masih terbuka

| ID | Keputusan / pertanyaan | Status | Pemilik keputusan yang disarankan |
|---|---|---|---|
| OQ-01 | Admin dan Petugas Inventaris login sebagai dua role internal MVP; hanya Admin memberi approval administratif satu tingkat; Super Admin di luar MVP | [DISEPAKATI] | Tim |
| OQ-02 | Barang/ruangan mana yang boleh dipinjam Umum? | [KEPUTUSAN TERBUKA] | Pengelola inventaris + tim |
| OQ-03 | Apakah instansi luar punya dokumen wajib tambahan? | [KEPUTUSAN TERBUKA] | Pengelola inventaris |
| OQ-04 | Apakah NIP wajib untuk dosen/staf, dan apa alternatifnya? | [KEPUTUSAN TERBUKA] | Tim + perwakilan unit |
| OQ-05 | Jenis identitas apa yang dapat diterima untuk setiap subjenis? | [KEPUTUSAN TERBUKA] | Pengelola + reviewer privasi |
| OQ-06 | Siapa pengendali data, retensi, prosedur hapus, dan kanal keluhan? | [KEPUTUSAN TERBUKA] | Pengelola sistem + reviewer kebijakan |
| OQ-07 | Isi final Terms & Conditions dan Kebijakan Privasi? | [KEPUTUSAN TERBUKA] | Tim + pengelola |
| OQ-08 | Bagaimana verifikasi cek status tanpa akun? Referensi + kode rahasia acak, hash server dan rate limit. | [DISEPAKATI R0.5]; pemulihan/retensi terbuka | Tim teknis + reviewer keamanan |
| OQ-09 | Apakah `menunggu` mengunci stok sementara? Tidak; alokasi barang/ruang terjadi saat approval. | [DISEPAKATI R0.5]; detail teknis locking menunggu desain backend | Tim + pengelola inventaris |
| OQ-10 | Jam layanan, lama pinjam maksimum, pembatalan, keterlambatan, rusak/hilang? | [KEPUTUSAN TERBUKA] | Pengelola inventaris |
| OQ-11 | Apakah ruangan termasuk MVP atau rilis berikutnya menurut tugas dosen? | [KEPUTUSAN TERBUKA] | Tim + dosen |
| OQ-12 | Bagaimana perubahan SQL tanpa merusak 5 akun lama dan transaksi terkait? | [KEPUTUSAN TERBUKA] | Tim database |
| OQ-13 | Apakah upload benar-benar disimpan atau hanya simulasi saat pitching? | [KEPUTUSAN TERBUKA] | Tim + dosen |
| OQ-14 | Apakah email/telepon wajib sebagai faktor status? Tidak pada rancangan referensi + kode acak; kebijakan pemulihan kode tetap terbuka. | [DISEPAKATI R0.5] faktor utama; SOP pemulihan terbuka | Tim + reviewer keamanan |
| OQ-15 | Apakah layanan Umum gratis, berizin khusus, atau berbiaya di masa depan? | [KEPUTUSAN TERBUKA] | Pengelola + tim; jangan asumsi pembayaran |
| OQ-16 | Apakah Admin menyetujui seluruh bundle atau boleh parsial? Hanya seluruh paket. | [DISEPAKATI R0.5]; all-or-nothing | Tim + pengelola |
| OQ-17 | Petugas menjalankan pemeriksaan awal/akhir dan operasi ruang. Siapa memegang kunci, bagaimana akses dan no-show? | Aktor sistem [DISEPAKATI]; SOP fisik [KEPUTUSAN TERBUKA] | Pengelola ruangan + tim |
| OQ-18 | Interval kegiatan, barang, dan ruang dicatat terpisah, tampilan WIB. Batas overlap dan jam layanan? | Pemisahan dan WIB [DISEPAKATI]; `[mulai,akhir)` [USULAN]; SOP jam layanan terbuka | Tim + pengelola |
| OQ-19 | Kapan kewajiban anak parsial/insiden dinyatakan beres, dan bagaimana memetakan `dipinjam` legacy ke room-only? | [KEPUTUSAN TERBUKA]; tutup setelah semua anak beres [DISEPAKATI] | Tim + pengelola |
| OQ-20 | Siapa membuka/menutup ruangan, memegang kunci, memastikan akses, dan kapan inspeksi lapangan dilakukan? | [KEPUTUSAN TERBUKA] SOP fisik | Pengelola ruangan |
| OQ-21 | Di mana dan kapan barang boleh diambil, berapa tenggat pengambilan, dan bagaimana verifikasi wakil? | [KEPUTUSAN TERBUKA] | Pengelola inventaris |
| OQ-22 | Siapa menindaklanjuti keterlambatan, no-show atau batal, kerusakan, kehilangan, bukti, dan sengketa? | [KEPUTUSAN TERBUKA] batas tanggung jawab dan mekanisme resolusi | Pengelola inventaris dan ruangan |
| OQ-23 | Bagaimana retensi/batas berlaku dan pemulihan kode lama maupun target setelah identitas diverifikasi? | [KEPUTUSAN TERBUKA] | Tim dan pengelola data |

## 15.3 Register keputusan bisnis sejak R0.3

BRD adalah kode diskusi keputusan, **bukan** pengganti SL-BR/SL-FR atau tanda persetujuan. Rekomendasi pada tabel berikut semuanya [USULAN] kecuali batas yang secara eksplisit telah [DISEPAKATI]; status pada tabel dampak menyatakan keputusan *yang masih dibutuhkan*. R1 berarti checkpoint kecil browsing publik, bukan pengajuan/approval produksi.

| ID | Masalah | Alternatif | Rekomendasi dan alasan | Risiko bila belum diputuskan |
|---|---|---|---|---|
| BRD-01 | Hak Umum | A semua; B item ditandai; C tunda | B [USULAN]: kontrol barang internal | Umum mengira semua barang boleh diajukan |
| BRD-02 | Daftar item per kategori | Seluruh katalog; allowlist per item | Tandai per kategori [USULAN]: aturan terlihat sebelum form | Tidak ada daftar resmi; klaim ketersediaan palsu |
| BRD-03 | Waktu alokasi | Rencana/menunggu tanpa hold; approval atomik | [DISEPAKATI R0.5] alokasi pada approval | Permintaan pending bersaing; perlu lock/version |
| BRD-04 | Approval simultan | Cek UI; transaksi atomik berkunci/version check | Transaksi backend [USULAN teknik]: jaga batas stok layak | Overbooking atau keputusan ganda |
| BRD-05 | NIP dosen/staf | Wajib; alternatif unit; kondisional | Tetap kondisional [USULAN]: minimisasi data sampai SOP ada | Form memaksa data yang belum disahkan |
| BRD-06 | Dokumen per subjenis | KTM semua; KTP/SIM semua; kebijakan subjenis | Tetapkan jenis per subjenis [USULAN]: cocokkan kebutuhan | Penolakan tidak adil atau identitas tidak relevan |
| BRD-07 | Bukti identitas diperiksa | Otomatis dari email; pemeriksaan Admin | Pemeriksaan manusia + jejak [USULAN]: klaim bukan verifikasi | Afiliasi palsu dianggap sah |
| BRD-08 | Dokumen instansi luar | Wajib surat tambahan; klarifikasi bila perlu | Jangan tambah berkas wajib sebelum putusan [USULAN] | Pengumpulan berlebih atau klaim instansi palsu |
| BRD-09 | Cek status anonim | Referensi + kode rahasia acak | [DISEPAKATI R0.5]; hash server, rate limit dan status minimum | Kebocoran atau pemilik kehilangan akses; SOP pemulihan terbuka |
| BRD-10 | Dokumen pribadi | URL publik; penyimpanan privat terbatas | Privat, audit akses, retensi disahkan [USULAN]: kurangi eksposur | Bocor/tersimpan tanpa dasar retensi |
| BRD-11 | Durasi/jam layanan | Bebas; batas/jadwal SOP | Validasi interval, parameter SOP belum diisi [USULAN] | Permohonan tak mungkin dipenuhi |
| BRD-12 | Pembatalan | Bebas kapan saja; sebelum pickup bersyarat | Tahan perubahan alokasi sampai SOP sah [USULAN] | Alokasi dilepas dua kali atau tidak pernah |
| BRD-13 | Tidak diambil | Batal otomatis; tindak lanjut manual | Tindak lanjut manual sementara [USULAN]: jangan menebak tenggat | Stok tertahan atau pembatalan sepihak |
| BRD-14 | Pengembalian terlambat | Denda otomatis; catat dan eskalasi | Catat waktu nyata dan eskalasi [USULAN]: tarif belum ada | Klaim biaya/tenggat tanpa dasar |
| BRD-15 | Pengembalian sebagian | Tutup penuh; catat per unit, tetap terbuka | Catat jumlah per kunjungan dan hasil kondisi [DISEPAKATI] | Stok menjadi tersedia padahal masih dipinjam |
| BRD-16 | Rusak/hilang | Pulihkan semua; pisahkan kondisi | Pisahkan kondisi, tahan stok tak layak [DISEPAKATI prinsip] | Stok layak meningkat salah |
| BRD-17 | Identitas saat pickup | Percaya QR; cocokkan penanggung jawab | Cocokkan minimal sesuai SOP [USULAN]: QR bukan identitas | Barang diberikan ke orang lain |
| BRD-18 | Edit master inventaris | Admin saja; Petugas terbatas; dua role | Admin mengelola master; Petugas mencatat kondisi fisik [DISEPAKATI]; detail SOP terbuka | Pengubahan stok mengabaikan alokasi |
| BRD-19 | Barang vs ruangan | Barang dulu Rilis B (posisi R0.3); produk/showcase gabungan R0.4 | Produk/showcase gabungan [DISEPAKATI]; kewajiban MVP akademik [KEPUTUSAN TERBUKA] | Ruangan tampak bisa dipesan tanpa backend |
| BRD-20 | SKPL/DPPL lama | Abaikan; change request tertulis | Rekonsiliasi tertulis [USULAN]: menjaga kesesuaian akademik | Requirement lama berkonflik dengan alur baru |
| BRD-21 | Bundle gabungan | All-or-nothing | [DISEPAKATI R0.5]; keputusan satu induk dan alokasi seluruh paket atomik | Persetujuan sebagian diam-diam |
| BRD-22 | Penyelesaian induk | Ikuti waktu ruang; semua kewajiban anak beres | Semua anak beres [DISEPAKATI]: cegah penutupan saat barang masih keluar | Kewajiban hilang dari pantauan |

| ID | Dampak UX | Dampak database konseptual | Dampak keamanan | Pemilik keputusan | Status | Checkpoint terdampak | Blocker R1 browsing? |
|---|---|---|---|---|---|---|---|
| BRD-01 | Jangan tawarkan submit Umum tanpa item berizin | Flag eligibility | Cegah bypass kategori di server | Tim + pengelola | [KEPUTUSAN TERBUKA] | R2/R5 | Tidak, jika browsing saja |
| BRD-02 | Label item hanya bila terverifikasi | Metadata per item aditif | Hanya role berwenang dapat mengubah izin | Pengelola inventaris | [KEPUTUSAN TERBUKA] | R1/R2/R5 | Tidak, jika tidak klaim eligible |
| BRD-03 | `menunggu` tidak menjanjikan stok | Ledger alokasi interval | Kunci saat approval | Tim + pengelola | [DISEPAKATI R0.5] | R5/R6/R7 | Tidak |
| BRD-04 | Konflik tampil sebagai kegagalan jelas | Version/lock dan catatan keputusan tunggal | Tolak balapan dua Admin | Tim teknis | [DISEPAKATI] batas stok/keputusan tunggal; teknik [USULAN] | R6/R9 | Tidak |
| BRD-05 | NIP tidak dipaksa tanpa SOP | Kolom opsional/alternatif | Minimisasi identitas | Tim + unit | [KEPUTUSAN TERBUKA] | R2/R3 | Tidak |
| BRD-06 | Jenis dokumen jelas per subjenis | Tipe dokumen terstruktur | Hindari menolak format sah | Pengelola + privasi | [KEPUTUSAN TERBUKA] | R3/R4 | Tidak |
| BRD-07 | Klarifikasi tanpa sukses semu | Hasil pemeriksaan terpisah | Audit akses dan keputusan | Pengelola + Admin | [KEPUTUSAN TERBUKA] SOP | R4/R6 | Tidak |
| BRD-08 | Jangan tandai surat instansi wajib | Metadata dokumen tambahan hanya bila disahkan | Kurangi unggahan berlebih | Pengelola inventaris | [KEPUTUSAN TERBUKA] | R3/R4 | Tidak |
| BRD-09 | Cek status tidak aktif tanpa backend | Hash kode acak/masa berlaku | Rate limit dan minimisasi status | Tim + keamanan | [DISEPAKATI R0.5] faktor; pemulihan/retensi terbuka | R5/R9 | Tidak |
| BRD-10 | Jangan minta identitas nyata pada R1 | Penyimpanan privat, retensi dan consent | Akses role minimum, hapus terkontrol | Pengelola data + privasi | [KEPUTUSAN TERBUKA] retensi/pemilik | R4/R5 | Tidak, bila tanpa unggah |
| BRD-11 | Jangan tampilkan batas waktu rekaan | Interval dan zona waktu eksplisit | Validasi server | Pengelola inventaris | [KEPUTUSAN TERBUKA] | R3/R5 | Tidak |
| BRD-12 | Aksi batal jangan terlihat siap | Transisi/pelepasan idempoten | Verifikasi pemilik | Pengelola + tim | [KEPUTUSAN TERBUKA] | R5/R7 | Tidak |
| BRD-13 | Jangan beri auto-cancel tanpa SOP | Jejak tindak lanjut | Cegah pembatalan tak sah | Pengelola inventaris | [KEPUTUSAN TERBUKA] | R7 | Tidak |
| BRD-14 | Tidak ada klaim denda | Waktu aktual terpisah | Audit petugas, tidak ada tarif rekaan | Pengelola inventaris | [KEPUTUSAN TERBUKA] | R7/R9 | Tidak |
| BRD-15 | Informasi sisa unit harus jelas | Kuantitas return per item/unit | Hindari release ganda | Pengelola inventaris | [KEPUTUSAN TERBUKA] | R7/R9 | Tidak |
| BRD-16 | Tandai insiden tanpa menjanjikan penggantian | Kondisi dan unit layak terpisah | Perubahan kondisi diaudit | Pengelola inventaris | [DISEPAKATI] prinsip; SOP [KEPUTUSAN TERBUKA] | R7/R9 | Tidak |
| BRD-17 | Instruksi bawa identitas, tanpa QR sebagai bukti tunggal | Audit pencocokan minimum | Petugas akses data minimum | Pengelola + Petugas | [KEPUTUSAN TERBUKA] SOP | R7 | Tidak |
| BRD-18 | Kontrol edit hanya bagi yang berwenang | Histori master dan stok | Otorisasi server per aksi | Pengelola inventaris + tim | [KEPUTUSAN TERBUKA] | R6/R7 | Tidak |
| BRD-19 | Showcase ruangan boleh disimulasikan dengan label jujur; bukan janji booking riil | Tabel ruangan bukan bukti fitur | Jangan bocorkan jadwal internal | Tim + dosen | [DISEPAKATI] arah produk; [KEPUTUSAN TERBUKA] MVP akademik | R1/R10, Rilis B lama | Tidak, bila tidak ada booking nyata |
| BRD-20 | Copy R1 tidak mengklaim use case resmi selesai | Rencana migrasi terhadap FK lama | Tidak pakai pseudo-user | Tim + dosen | [KEPUTUSAN TERBUKA] rekonsiliasi | R1/R8/R10 | Tidak untuk analisis; otorisasi tetap perlu |
| BRD-21 | Satu keputusan induk all-or-nothing | Keputusan final unik dan alokasi seluruh detail satu transaksi | Kunci semua resource dan audit | Tim + pengelola | [DISEPAKATI R0.5] | R5/R6/R9 | Tidak untuk browsing |
| BRD-22 | Tampilkan sisa kewajiban barang setelah ruangan berakhir | Status anak terpisah, return per detail | Cegah tutup induk dini; audit penyelesaian | Tim + pengelola | [USULAN] invariant; SOP resolusi [KEPUTUSAN TERBUKA] | R7/R9 | Tidak |

## 15.4 Roadmap Fase 1 hingga verifikasi

1. **Fase 1.** Berlakukan PRD ini sebagai acuan target, selaraskan dokumen, diagram, dan pemeriksaan konsistensi.
2. **Fase 2.** Latih perubahan aditif di salinan SQLite. Siapkan data dan kontrak otorisasi, protected tracking, submit paket, keputusan/reservasi atomik, operasi terpisah dan penutupan induk. Validasi proyeksi ketersediaan dan migrasi sebelum aktivasi.
3. **Fase 3–5.** Integrasikan form/status publik, pengelolaan dan WhatsApp manual untuk Admin, serta dua menu operasional Petugas.
4. **Fase 6.** Jalankan uji integritas data, concurrency, skenario tiga varian, otorisasi, privasi, batas waktu, pemulihan dan uji penerimaan. Aktivasi bergantung hasil latihan dan SOP terkait.

Lihat [urutan, gerbang dan rollback](SMARTLEND_V2_MIGRATION_PLAN.md).

## 15.5 Status persetujuan dan aktivasi

Keputusan produk di PRD berlaku sebagai spesifikasi pengembangan. Aktivasi produksi dan kesesuaian akademik tetap perlu persetujuan pemiliknya. Penggunaan dokumen pribadi asli menunggu kebijakan retensi, akses, penghapusan dan pemberitahuan privasi. Kelayakan pengguna Umum serta akses fisik tetap menunggu SOP pengelola. [Traceability](SMARTLEND_V2_TRACEABILITY.md) mencatat ruang lingkup demo yang dibuktikan Fase 0.

## 15.6 Matriks keterlacakan perubahan penting

| Keputusan / bukti | Requirement utama | Modul terdampak | Uji penerimaan |
|---|---|---|---|
| Dua kategori peminjam dari diskusi tim | SL-FR-005–011 | Category form, validators, data pemohon | AC-02–06 |
| Tanpa login peminjam | SL-FR-001, 020–022 | Landing, routing, submit, tracking | AC-01, AC-13, AC-16 |
| Proposal PDF opsional | SL-FR-015 | File input, storage, validation | AC-07, AC-08 |
| Identitas gambar wajib | SL-FR-016, 033 | File input, private storage, admin | AC-09, AC-10, AC-15 |
| Deskripsi kegiatan wajib | SL-FR-014 | Form, API, database | AC-11 |
| Persetujuan wajib | SL-FR-017, 034 | Checkbox, terms, consent | AC-12 |
| Dua role internal, approval satu tingkat hanya oleh Admin, operasi oleh Petugas | SL-FR-023–029 | Auth, otorisasi backend, internal dashboard, DB | AC-20–24, AC-28–29 |
| Ketersediaan dan status | SL-FR-004, 026, 029 | Inventory, booking, transactions | AC-22–24 |
| Cek status tanpa akun | SL-FR-021–022 | Tracking service, token | AC-16, AC-25 |
| Satu kegiatan: barang saja, ruang saja, atau gabungan | SL-FR-045–049; SL-BR-019–020 | Rencana, satu header, banyak detail barang, opsional satu detail ruang | AC-COMB-01–05, 11–13 |
| Keputusan bundle dan penyelesaian anak | SL-FR-050–053; SL-BR-021–023 | Admin, alokasi/kalender, operasi barang/ruang, hitung induk | AC-COMB-06–10, 14 |

### Keterlacakan historis register R0.3

Baris lama menyimpan konteks keputusan. Target yang berlaku mengikuti §10, §11, §15.2, dan [Traceability](SMARTLEND_V2_TRACEABILITY.md).

Status keputusan mengikuti BRD terkait pada §15.3; prioritas mengikuti katalog kebutuhan §13. Matriks historis mencatat checkpoint awal dan keterkaitan akademik. Ketergantungan backend menyatakan kebutuhan produksi, bukan fitur yang sudah ada.

| BRD | Requirement yang dipertahankan | Prioritas | Aktor/proses | Kriteria penerimaan | Ketergantungan backend | Checkpoint |
|---|---|---|---|---|---|---|
| 01–02 | SL-BR-015; SL-FR-004, 040 | M policy gate | Pengelola menetapkan item; Admin cek | AC-30, 31 | Metadata eligibility dan otorisasi | R2/R5 |
| 03–04 | SL-BR-006, 009, 011; SL-FR-004, 026; SL-NFR-007 | M | Admin/alokasi | AC-22, 32, 37 | Transaksi atomik, interval, locking | R5/R6/R9 |
| 05–06 | SL-FR-006, 010, 016 | M/K sesuai field | Peminjam/form; Admin verifikasi | AC-03, 04, 10 | Validasi dokumen server | R2/R3/R4 |
| 07–08 | SL-BR-004, 006; SL-FR-011, 024 | M | Admin/periksa identitas | AC-06, 09, 21 | Penyimpanan privat, audit | R4/R6 |
| 09 | SL-BR-007, 014; SL-FR-021, 022; SL-NFR-009 | M | Peminjam/cek status | AC-16, 25, 34 | Referensi dan verifikasi aman | R5 |
| 10 | SL-FR-015–017, 033–035; SL-NFR-003, 004, 013 | M produksi | Admin/berkas; peminjam/consent | AC-07–15, 19 | Penyimpanan privat, retensi, consent | R4/R5 |
| 11 | SL-FR-012, 026; SL-BR-009 | M untuk validasi dasar | Peminjam/jadwal; Admin/cek ulang | AC-22, 37 | Pemeriksaan interval | R3/R5/R6 |
| 12–13 | SL-BR-011; SL-FR-030 | S, SOP terbuka | Peminjam/Admin/batal; Petugas/pickup | AC-36; uji SOP lanjutan diperlukan | Otorisasi dan alokasi idempoten | R5/R7 |
| 14–16 | SL-BR-012, 013; SL-FR-029; SL-NFR-007 | M untuk stok aman; SOP terbuka | Petugas/return | AC-24, 33; uji parsial setelah SOP | Ledger unit/kondisi | R7/R9 |
| 17 | SL-BR-012; SL-FR-028 | M | Petugas/serah-terima | AC-23, 36 | Otorisasi dan catatan serah-terima | R7 |
| 18 | SL-FR-042; SL-NFR-005 | S; otorisasi M | Pengelola/edit inventaris | AC-28; uji edit master setelah SOP | RBAC dan audit | R6/R7 |
| 19 | SL-FR-036–039, 045, 047, 049; SL-BR-010, 019 | M target produk; cakupan akademik terbuka | Tim/dosen/ruangan | AC-COMB-02, 03, 05, 06 | Jadwal ruangan jika aktif | R1/Rilis B lama; keputusan baru |
| 20 | SL-BR-001–003; SL-FR-001, 005–007 | M perubahan produk | Tim/dosen/change request | AC-01–06, 38 | Tidak untuk browsing; perlu untuk transaksi | R1/R8/R10 |
| 21 | SL-BR-023; SL-FR-050, 053 | [DISEPAKATI R0.5] all-or-nothing | Admin/keputusan bundle | AC-COMB-06, 07, 09 | Lock, alokasi barang dan ruang atomik | R5/R6/R9 |
| 22 | SL-BR-022; SL-FR-051, 052 | [DISEPAKATI] penyelesaian induk | Petugas/anak barang dan ruang | AC-COMB-08, 14 | Return per detail, status operasi ruang | R7/R9 |

Kode register disingkat dua digit pada kolom BRD (misalnya `03–04` berarti BRD-03 dan BRD-04); ini tidak menambah ID requirement. Kriteria untuk SOP yang masih terbuka tidak boleh dianggap uji final sebelum pemilik keputusan menyetujui perilakunya.

## 15.7 Checklist persetujuan PRD

- [ ] Tim menandatangani keputusan **tanpa login peminjam** dan **dua kategori utama**.
- [ ] Keputusan dua role internal MVP dan approval tunggal Admin diselaraskan dengan SKPL/DPPL serta diuji dalam otorisasi backend; ini bukan persetujuan PRD secara keseluruhan.
- [ ] Persyaratan proposal, identitas, dan deskripsi disetujui, termasuk tipe/batas 10 MB.
- [ ] Syarat & Ketentuan serta Kebijakan Privasi yang benar-benar dapat dibuka disiapkan.
- [ ] Pengelola data, dasar pemrosesan, penyimpanan privat, retensi, serta penghapusan ditetapkan sebelum data nyata diterima.
- [ ] Kelayakan Umum per barang dan ruangan, kebijakan stok/jadwal, dan SOP operasi ruangan diputuskan. Approval seluruh paket dan alokasi saat approval wajib diverifikasi.
- [ ] Tim/dosen menentukan apakah ruangan dan pengajuan gabungan menjadi kewajiban MVP akademik, terpisah dari showcase yang diminta R0.4.
- [ ] SKPL/DPPL terbaru dan SQL lama direkonsiliasi secara tertulis.
- [ ] Requirement Must mendapat acceptance test dan penanggung jawab.
- [ ] Perubahan kode direncanakan bertahap, tanpa perintah Git destruktif atau deploy otomatis.
- [ ] Status implementasi dievaluasi dari kode dan QA baru, bukan dari PASS checkpoint lama semata.

**PRD v1.1 aktif sebagai target produk. Keputusan terbuka tetap menjadi gerbang layanan yang terkait.**

---

## Lampiran A — Copy UI yang Diusulkan

| Elemen | Copy UI |
|---|---|
| Heading form | **Formulir Pengajuan Peminjaman** |
| Kategori | **Kategori Peminjam \*** |
| Opsi 1 | **Civitas Akademika Telkom University** |
| Opsi 2 | **Umum** |
| Subjenis Civitas | **Status di Telkom University \***: Mahasiswa / Dosen / Staf |
| Subjenis Umum | **Jenis Peminjam Umum \***: Perorangan / Instansi atau Organisasi Luar |
| Proposal | **Surat Proposal Kegiatan (Opsional)** |
| Bantuan proposal | **Format PDF (maksimal 10 MB). Opsional.** |
| Identitas | **Identitas Peminjam (KTM/KTP/SIM) \*** |
| Bantuan identitas | **Wajib unggah gambar identitas berformat JPG/JPEG, PNG, atau WEBP (maksimal 10 MB).** |
| Deskripsi | **Deskripsi Kegiatan \*** |
| Placeholder deskripsi | **Jelaskan kegiatan, tujuan, lokasi, dan alasan membutuhkan barang atau ruangan.** |
| Checkbox | **Saya telah membaca dan menyetujui Syarat & Ketentuan SmartLend serta memberikan persetujuan pemrosesan data pribadi sebagaimana dijelaskan dalam Kebijakan Privasi SmartLend.** |
| Tombol | **Kirim Pengajuan** |
| Status awal | **Menunggu Peninjauan** |
| Demo tanpa backend | **Ini simulasi. Pengajuan dan dokumen belum tersimpan permanen.** |
| Error ukuran | **Ukuran file maksimal 10 MB. Pilih file yang lebih kecil.** |
| Error proposal | **Proposal harus berupa PDF.** |
| Error identitas | **Unggah gambar JPG/JPEG, PNG, atau WEBP untuk identitas peminjam.** |
| Error consent | **Baca dan setujui Syarat & Ketentuan sebelum mengirim.** |
| Error deskripsi | **Isi deskripsi kegiatan dan alasan peminjaman.** |

## Lampiran B — Contoh Data Uji yang Aman

Gunakan **nama fiktif**, email `example.com`, nomor telepon dummy yang tidak aktif, dan gambar identitas sintetis berlabel “CONTOH — TIDAK BERLAKU”. Jangan gunakan foto KTM/KTP/SIM asli, NIM/NIP asli orang lain, atau akun Microsoft nyata dalam demonstrasi. Penanda kategori/nomor pada data contoh harus disesuaikan dengan logika validasi, tanpa menganggapnya telah diverifikasi oleh kampus.

## Lampiran C — Glosarium

| Istilah | Definisi |
|---|---|
| Peminjam / pemohon | Orang yang mengajukan barang/ruangan tanpa akun publik |
| Civitas Akademika Telkom University | Mahasiswa, dosen, staf/tenaga kependidikan Tel-U |
| Umum | Masyarakat perorangan dan perwakilan instansi luar |
| Admin | Pengelola yang memeriksa dan memutuskan pengajuan |
| Petugas Inventaris & Fasilitas | Pengelola yang menyiapkan barang, menangani serah-terima/pengembalian dan mencatat kondisi; tidak memberi approval administratif |
| Super Admin | Kemungkinan pengembangan di luar MVP, bukan pemberi approval dalam alur aktif |
| Proposal | Dokumen PDF opsional penjelas kegiatan |
| Identitas | Gambar KTM/KTP/SIM wajib untuk pemeriksaan administratif |
| Deskripsi kegiatan | Teks wajib tentang kegiatan dan alasan meminjam |
| Consent / persetujuan | Tindakan afirmatif pemohon menyetujui syarat dan pemrosesan yang dijelaskan |
| Status `menunggu` | Pengajuan tercatat dan belum mendapat keputusan |
| Rencana Peminjaman | Pilihan sumber daya sementara, belum pengajuan, approval atau reservasi |
| Status induk `berlangsung` | [USULAN] kewajiban barang dan/atau ruangan sedang dipenuhi; bukan penggantian enum lama tanpa migrasi |
| Ketersediaan | Kapasitas stok/ruangan yang sah pada interval tertentu |
| PII / data pribadi | Informasi yang dapat mengidentifikasi orang, termasuk dokumen kartu identitas |
| Simulasi | Alur presentasi dengan mock/state tanpa klaim penyimpanan atau otorisasi produksi |

## Lampiran D — Log Revisi

| Versi | Tanggal | Perubahan |
|---|---|---|
| 0.1 | 8 November 2026 | Baseline login mahasiswa dan alur barang/admin/petugas, cakupan ruangan sebagai rencana |
| 0.2 | 18 November 2026 | Dua kategori, tanpa login peminjam, upload proposal/identitas, deskripsi, persetujuan |
| **0.3** | **18 November 2026** | **Pendalaman aktor, alur dan gagal, field matrix, upload/privacy, status, admin/petugas, model data, 44 FR, NFR, 28 AC, QA, risiko, migrasi, dan kriteria sign-off** |
| R0.2 (revisi draf 0.3) | 18 November 2026 | Dua role internal MVP, keputusan administratif satu tingkat oleh Admin, operasi inventaris oleh Petugas, Super Admin di luar MVP; PRD tetap DRAFT |
| R0.3 (revisi draf 0.3) | 18 November 2026 | Opsi kelayakan Umum, alokasi stok, SOP operasional, tracking tanpa akun, 20 BRD, pemetaan skema/kode, uji tambahan, dan kesiapan checkpoint; keputusan terbuka tetap terbuka |
| R0.4 (draf 0.4) | 18 November 2026 | [DISEPAKATI] Arah produk/showcase: satu pengajuan barang saja, ruangan saja, atau gabungan beberapa jenis barang dan maksimal satu ruangan untuk satu kegiatan serta satu identitas/referensi. Revisi alur, status induk/anak, FR/AC, UML dan ERD konseptual di `docs/architecture/`. [USULAN] all-or-nothing, alokasi saat approval dan invariant penyelesaian. [KEPUTUSAN TERBUKA] MVP akademik, SOP ruangan, eligibility, tracking dan migrasi; Rilis B R0.3 tetap tercatat. Tidak ada implementasi kode/SQL. |
| R0.4.1 (audit draf 0.4) | 18 November 2026 | Koreksi urutan commit/finalisasi dan recovery, peristiwa pemenuhan lintas kunjungan, keputusan Admin saat konflik, pemisahan fasilitas tetap dan barang portabel pada ERD target, rotasi bukti tracking, dan AC-COMB-16; kebijakan terbuka tetap terbuka. |
| R0.5 / R1.1A (draf 0.5) | 19 November 2026 | Keputusan all-or-nothing, alokasi atomik saat approval, invariant penyelesaian, urutan Siap Diambil sebelum pickup, referensi + kode akses rahasia untuk tracking; traceability dan ERD konseptual diperbarui. SOP, MVP akademik ruangan, migrasi dan retensi tetap terbuka. Tidak ada perubahan SQL/backend. |

---

**PERINGATAN IMPLEMENTASI:** Dokumen ini tidak memberikan izin mengubah source, `smartlend_tubes.sql`, migration, seed, konfigurasi OpenCode, data Git, atau website Netlify. Seluruh implementasi baru harus mengikuti review dan checkpoint terpisah setelah PRD disepakati.
| 1.1 | 4 Desember 2026 | PRD kanonis dari v0.5 dan Audit Fase 0. Dua menu Petugas, pemeriksaan ruang, penutupan gabungan, waktu server/WIB, Cek Status dan WhatsApp manual Admin diselaraskan. |
