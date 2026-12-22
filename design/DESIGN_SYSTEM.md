# Bahasa desain SmartLend

> Layanan kampus dengan ketelitian antarmuka finansial: Plus Jakarta Sans, permukaan putih, teks gelap, merah #BE1E2D untuk aksi utama. Komposisi editorial mempertemukan kebutuhan kegiatan dengan inventaris yang dapat dipahami. Data demo dan layanan yang direncanakan selalu diberi konteks.

## Dasar dan cakupan

Arahan pemilik pada sesi redesign 8 November 2026 menjadi dasar perubahan ini: modern banking, minimalist SaaS, campus service. Pendekatan design-md adalah **Merge** terhadap prinsip AGENTS.md dan arah visual PRD draf, disertai izin eksplisit untuk desain landing baru. Dokumen ini berada pada lokasi yang diminta pemilik; tidak membuat DESIGN.md paralel, skill duplikat, atau mengubah AGENTS.md.

Referensi implementasi: [LandingPage](../../src/app/screens/LandingPage.tsx), [stylesheet landing](../../src/styles/landing.css), [stylesheet internal](../../src/styles/internal.css), [token global](../../src/styles/theme.css), [font](../../src/styles/fonts.css). Merge 10 November 2026 menambahkan kontrak enam kelompok layar internal: autentikasi, Home, Catalog, Detail dan Riwayat, Admin, serta Petugas Inventaris. PRD tetap draf.

Catatan fondasi fase pertama: font lokal, token semantik, radius, dan ekspor ulang SLInput sudah disatukan. Layar internal aktif kini memakai SLInput langsung. Komponen legacy yang tidak dipasang pada alur aktif masih ada; keberadaannya bukan acuan untuk membangun layar baru.

## Prinsip visual

- **Energy 2, rhythm 3, motion 1.** Headline, angka stok, ringkasan transaksi, dan bahasa kegiatan kampus membentuk identitas. Gerakan dibatasi pada feedback tindakan.
- Hero dua kolom mempertemukan penjelasan layanan dengan contoh inventaris dari `mockItems`. Ilustrasi proyektor dibuat khusus dan diberi keterangan; bukan foto inventaris terverifikasi.
- Katalog berbentuk daftar ringkas agar nama, kategori, dan status mudah dibandingkan. Ruangan mendapat bidang terpisah dengan label Direncanakan, tanpa kontrol reservasi.
- Cara meminjam berupa urutan enam langkah dengan garis pemisah, bukan enam kartu. Bagian tujuan menggunakan daftar penjelasan dengan pembagian peran.
- Satu aksen brand. Warna status hanya untuk status bermakna; tidak ada statistik, afiliasi, kontak, atau testimoni rekaan.
- Tema terang tetap untuk keterbacaan katalog dan konsistensi screenshot pengujian. Dark mode belum menjadi cakupan rilis ini.
- Ukuran, warna dan ritme mengacu pada [DESIGN_TOKENS](DESIGN_TOKENS.md). Hex langsung hanya dibenarkan pada token dan ilustrasi.

## Tipografi dan layout

Plus Jakarta Sans variabel, weight 400–800, dimuat lokal dengan `font-display: swap`. Fallback system-ui, Segoe UI, sans-serif. Semua elemen antarmuka mewarisi keluarga yang sama.

Font berasal dari [repositori resmi Google Fonts](https://github.com/google/fonts/tree/main/ofl/plusjakartasans), file `PlusJakartaSans[wght].ttf` disimpan tanpa modifikasi sebagai [font lokal](../../public/fonts/plus-jakarta-sans-variable.ttf), 176.288 byte. [Lisensi SIL OFL 1.1](../../public/fonts/OFL.txt) disertakan. Tidak ada request font pihak ketiga saat aplikasi dijalankan.

Hero 40–64px/1.1, heading halaman 36–48px, section 28–40px/1.2, subheading 22–28px, body 16px/1.6, intro 18px, pendukung 14px, metadata 12–13px. Heading memakai balance; paragraf maksimal sekitar 60 karakter per baris. Angka stok memakai tabular numerals.

Layar internal memakai heading 28–40px agar daftar kerja tetap dekat dengan judul. Heading autentikasi 28–36px; dialog 24px. Angka pada ringkasan operasional 28px dengan tabular numerals. Nilai rem mengikuti pembesaran teks.

Container 1248px termasuk gutter: 20px mobile, 32px tablet, 40px desktop. Section 56px mobile dan 96px desktop. Grid berubah saat konten memerlukan ruang: 640px, 768px, 1024px. Hero bertumpuk di bawah 1024px; katalog dua bidang pada tablet; proses satu kolom mobile dan dua kolom desktop. Tidak memakai tinggi hero 100vh.

## Komponen

| Kebutuhan | Komponen / aturan |
|---|---|
| Aksi | [SLButton](../../src/app/components/ui/SLButton.tsx): primary, secondary, outline, ghost, destructive, link; primaryHover tetap alias kompatibilitas. md 44px, lg 48px, sm 44px, icon 44px. |
| State tombol | Hover memperjelas warna, active memberi feedback tekan halus, focus outline merah 2px offset 3px. Disabled memakai atribut native; loading menahan aktivasi dan mengumumkan busy. |
| Input | [SLInput](../../src/app/components/ui/SLInput.tsx): label terhubung dengan useId, helper/error melalui aria-describedby, error melalui aria-invalid, required terlihat. [SLCard](../../src/app/components/ui/SLCard.tsx) mempertahankan ekspor input lama. |
| Panel | `.work-panel` untuk kelompok tugas; `.loan-row` untuk transaksi; `.inventory-card` untuk pembandingan barang. SLCard legacy tidak digunakan pada alur internal yang didesain ulang. |
| Status | [ItemAvailability](../../src/app/components/ItemAvailability.tsx) dan [LoanStatusBadge](../../src/app/components/LoanStatusBadge.tsx) memakai SLStatusBadge dari [SLComponents](../../src/app/components/ui/SLComponents.tsx). Label teks wajib. Landing tetap memakai status fixture. |
| Kosong | EmptyState dari SLComponents: jelaskan apa yang kosong dan tindakan selanjutnya. Preview mock tidak mempunyai request async; tidak membuat loading/error server palsu. |
| Gambar | [InventoryImage](../../src/app/components/InventoryImage.tsx) menyediakan ruang berasio tetap, alt, status memuat, dan fallback lokal tanpa request pengganti berulang. Foto fixture internal lazy; hero landing eager. |
| Menu mobile | Disclosure nonmodal, aria-expanded/controls, Escape mengembalikan fokus, tautan anchor menutup menu dan memindahkan fokus ke heading tujuan. Tidak memerlukan focus trap seperti dialog. |
| Dialog | [SLDialog](../../src/app/components/ui/SLDialog.tsx) memakai Radix yang terpasang. Fokus awal dan perubahan tahap menuju judul; Tab terperangkap, Escape menutup, fokus kembali ke pemicu atau heading jika pemicu sudah hilang. Klik backdrop tidak membuang isian. Konten dan backdrop muncul langsung. |
| Validasi | [FormErrors](../../src/app/components/ui/FormErrors.tsx) memberi ringkasan terfokus dan tautan ke field. Pesan inline terhubung ke input; toast hanya pelengkap hasil tindakan. |
| Password | [PasswordInput](../../src/app/components/ui/PasswordInput.tsx): tombol tampil/sembunyi bernama dan aria-pressed. Aksi berada di slot input sehingga label panjang dapat membungkus pada teks 200%. |
| Ringkasan transaksi | [LoanSummary](../../src/app/components/LoanSummary.tsx) menyatukan ID, peminjam, jumlah, tanggal, keperluan, catatan, dan alasan penolakan. |
| Aturan belum diputuskan | [BusinessDecisionNotice](../../src/app/components/BusinessDecisionNotice.tsx) menampilkan teks wajib pemilik `BLOCKED — BUSINESS DECISION REQUIRED`; aksi simpan terkait disabled. |

Radius 8/10/12px untuk kontrol, 16px untuk panel, 24px hanya panggung ilustrasi. Shadow tipis untuk pembeda lapisan hero, bukan setiap baris katalog. Lucide dipertahankan karena tersedia dan ikon perangkat/aksi sesuai domain; 20/24px dengan stroke konsisten, ikon dekoratif disembunyikan dari accessibility tree.

Panah pada CTA katalog menunjukkan perpindahan ke bagian berikutnya; pada menu mobile menandai tautan bagian, bukan status. Badge hanya untuk stok fixture dan konteks demo. Gutter berbasis rem ikut membesar saat teks diperbesar; header dapat membungkus dan teks panjang tetap reflow. CTA akhir berwarna putih di atas bidang gelap agar batas kontrol dan teks sama-sama jelas.

## Motion

Prioritas hasil find-animation-opportunities:

| Lokasi | Kondisi awal | Tujuan | Frekuensi | Resep |
|---|---|---|---|---|
| SLButton | transition-all, feedback tidak konsisten | Feedback tekan | Puluhan kali | transform scale(.98), tekan 160ms, lepas 120ms, cubic-bezier(.23,1,.32,1); hanya pointer, bukan focus-visible. Reduced motion tanpa transform. |

Ditolak: animasi headline/ilustrasi (mengganggu membaca), stagger baris inventaris (menunda scanning), animasi anchor/focus (navigasi harus langsung), drawer slide besar (menu cukup disclosure). Tidak ada parallax, loop dekoratif, atau animasi scroll. Resep diterapkan melalui pekerjaan UI yang disetujui; skill pencari peluang hanya digunakan untuk analisis.

Untuk layar internal, pencarian, filter, perpindahan layar, konfirmasi, dan simulasi pindai memberi hasil langsung. Fade/zoom bawaan dialog tidak digunakan oleh SLDialog. Form demo sinkron tidak memakai timer loading buatan. Reduced motion mempertahankan teks dan warna state serta menonaktifkan transform.

## Komposisi layar internal

| Layar | Fokus dan komposisi |
|---|---|
| Pilih peran / Masuk / Daftar | Satu form per halaman. Pada desktop, penjelasan layanan di kiri dan form di kanan; pada ponsel, form langsung menjadi fokus. Radio native dimulai tanpa pilihan. Label, autocomplete, ringkasan error, dan tombol kembali terlihat. |
| Home mahasiswa | Pinjaman aktif dan pengajuan terakhir didahulukan; siap diambil dibedakan dari sedang dipinjam. Kategori menjadi pintasan ke katalog. Tidak menampilkan analitik tanpa fungsi. |
| Catalog | Toolbar pencarian/kategori/ketersediaan, jumlah hasil, lalu grid 1/2/3 kolom. Kartu seragam membantu perbandingan jenis barang; foto dan stok memperjelas keputusan. Detail barang habis tetap dapat dibuka, pengajuan disabled. |
| Detail / Pengajuan / Riwayat | Detail dan form berada dalam dialog bertahap; hasil berhasil hanya muncul setelah callback menerima pengajuan. Riwayat berupa daftar transaksi milik mahasiswa dengan filter status, catatan, dan QR yang memang tersedia. |
| Admin | Navigasi Pengajuan/Inventaris, ringkasan operasional berupa definition list, antrean dan filter. Review keputusan memakai dialog; inventaris berupa tabel yang reflow menjadi baris dua kolom saat ruang konten sempit. |
| Petugas Inventaris | Mode pengambilan/pengembalian, pencocokan ID atau QR lengkap, antrean, lalu konfirmasi serah-terima. Simulasi pindai memakai pilihan kode contoh. Inspeksi memperlihatkan blocker dan draf pemeriksaan. |
| Notifikasi / Profil | Notifikasi berasal dari pengajuan mahasiswa; baca/hapus bertahan selama sesi. Profil berisi identitas sementara dan panduan demo yang dapat dibuka. |

Navigasi mahasiswa mempunyai lima tujuan. Di bawah 768px, bar bawah memperhitungkan safe area dan ruang akhir konten; mulai 768px, navigasi menjadi baris atas. Admin/petugas memakai navigasi ruang kerja masing-masing. Nama akun dapat disembunyikan pada layar sempit tanpa menghilangkan kontrol keluar.

Grid form menggunakan `minmax(0, 1fr)` dan anak `min-width: 0`. Tabel inventaris beradaptasi melalui container query 60rem, termasuk ketika teks diperbesar; tidak hanya bergantung pada lebar viewport. Dialog menyisakan gutter 1rem, membatasi tinggi terhadap `100dvh`, dan menggulir kontennya.

## Navigasi dan kejujuran data

Landing mempunyai state sendiri. Masuk/Daftar membuka pemilih role eksplisit, lalu form sesuai aksi. CTA katalog membuka preview publik; tombol katalog lengkap mengingat intent `catalog`, kemudian meminta role dan login. Mahasiswa tiba di katalog; admin/petugas tetap tiba di dashboard perannya. Kembali dari login menuju pilihan peran; kembali dari daftar menuju login; Ubah peran mengosongkan pilihan. Logout kembali ke landing.

Login/daftar demo kini sinkron setelah validasi, tanpa timer tertunda. Password tidak disimpan dalam state pengguna. Anchor landing tetap memakai href native; fokus heading dijalankan setelah navigasi hash agar tidak ditimpa perilaku browser.

Login/registrasi masih demo. Identitas, stok, pengajuan, dan state notifikasi berada dalam state React; refresh/logout mengembalikan fixture awal. Berganti peran melalui logout bukan alur transaksi lintas-peran yang persisten. Ruangan, kalender reservasi, kamera, pembayaran, dan AI belum terhubung.

Navigasi layar masih memakai state React, belum routing URL penuh atau deep link. Catalog memasang detail berdasarkan ID barang terpilih. Pengajuan mahasiswa hingga Riwayat berfungsi dalam satu sesi demo; komponen menggunakan hasil sukses/gagal yang eksplisit.

### Kontrak mutasi demo

- [borrowing.ts](../../src/app/utils/borrowing.ts): jumlah bilangan bulat positif, tidak melebihi stok yang dapat diajukan; tanggal valid, mulai paling awal hari ini, kembali setelah mulai; keperluan tidak kosong.
- [MainApp](../../src/app/screens/MainApp.tsx): submission ID mencegah pencatatan ganda pada pengiriman ulang yang sama. Ref sinkron menserialkan aksi dalam tick yang sama sebelum state gabungan stok/pengajuan dirender. Pengaman ini berlaku lokal, bukan transaksi database.
- [operations.ts](../../src/app/utils/operations.ts): hanya Admin dapat memutuskan pengajuan pending; penolakan minimal 10 karakter setelah trim. Persetujuan memeriksa stok sekarang dan membuat QR, tetapi tidak mereservasi stok atau menghitung benturan kalender.
- Hanya Petugas Inventaris dapat menyerahkan pengajuan approved. Stok diperiksa ulang, status menjadi active, dan stok berkurang satu kali. Pengulangan penyerahan ditolak.
- Inventaris mempertahankan unit yang belum tersedia saat total diedit. Pengurangan yang tidak dapat memenuhi unit belum tersedia/pengajuan approved diblokir. Penghapusan diblokir jika ada pending/approved/active atau selisih stok belum tersedia.
- Mutasi completed, returned, status tidak didukung, kondisi kembali, dan tanggal kembali aktual ditolak oleh handler pusat. Draf inspeksi baik/rusak/hilang/jumlah diterima/catatan hilang ketika dialog ditutup.

Pemilik perlu menetapkan status resmi pengembalian, waktu penyelesaian, kebutuhan persetujuan inspeksi, penghitungan barang rusak/hilang, izin pengembalian sebagian, dan reservasi jadwal sebelum fungsi tersebut dapat disimpan.

## Checklist halaman

- Satu h1, landmark main/nav/footer, skip link, lang id.
- Computed font dan platform font benar-benar Plus Jakarta Sans.
- CTA dan anchor mempunyai tujuan; role tidak diisi secara diam-diam.
- Tidak ada overflow pada 360/390/768/1024/1440px atau teks 200%.
- Teks normal minimal 4.5:1; focus dan batas kontrol relevan minimal 3:1.
- Menu dapat ditutup dengan Escape dan dioperasikan keyboard.
- Data contoh serta ruangan yang direncanakan diberi label.
- Reduced motion menonaktifkan gerakan nonesensial.
- Semua path dokumentasi dan asset dapat diakses.
