# Peta Kampus 3D SmartLend

TUCH (Gedung Benggala) dan TULT dapat dipilih dari model, penanda, dan daftar. Tombol Fokus TUCH dan Fokus TULT memindahkan kamera ke gedung. Lihat fasad TUCH menunjukkan tulisan, panel kaca, atap dan rangka baja, serta kanopi dan pintu utama dari dekat. Seluruh kampus menampilkan kedua penanda dan lingkungan sekitarnya. Bandung Raya membuka cakupan yang lebih lebar, dengan satu penanda Telkom University yang kembali ke tampilan kampus ketika dipilih.

- [Peta resmi Telkom University](https://telkomuniversity.ac.id/peta-kampus/) dan [Buku Saku, denah halaman PDF 12](https://telkomuniversity.ac.id/wp-content/uploads/2024/08/Buku-Saku-Mahasiswa-Baru-2023_compressed.pdf#page=12) untuk orientasi dan penanda 10.
- [Nama gedung resmi](https://baa.telkomuniversity.ac.id/penamaan-baru-gedung-gedung-di-universitas-telkom-university/) dan [informasi sewa TUCH](https://telkomuniversity.ac.id/en/telkom-university-convention-hall/).
- [OpenStreetMap, way 359378607](https://www.openstreetmap.org/way/359378607) untuk tapak TUCH. Geometri dari [ekspor OSM](https://api.openstreetmap.org/api/0.6/map?bbox=107.6238,-6.9784,107.6342,-6.9684) mencakup tapak gedung sekitar kampus, jalan, jalur kaki, ruang hijau, dan perairan yang dipetakan. Data © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). Tangkapan layar pengguna menjadi referensi cakupan dan lokasi.
- [Foto TUCH](https://soc.telkomuniversity.ac.id/en/facility/telkom-university-convention-hall-2/) dan [foto TULT](https://telkomuniversity.ac.id/5-spot-foto-terbaik-di-telkom-university-bagi-para-wisudawan/) menjadi acuan atap berusuk, fasad kaca, dan puncak menara bertingkat. [OpenStreetMap, way 1257717375](https://www.openstreetmap.org/way/1257717375) memberikan tapak TULT.
- Jalan, kawasan, rel, dan perairan di luar kampus menggunakan data [OpenFreeMap](https://openfreemap.org/), [OpenMapTiles](https://openmaptiles.org/), dan [OpenStreetMap](https://www.openstreetmap.org/copyright). Data peta disimpan bersama aplikasi.

## Geometri dan pemetaan katalog

- Edit sumber model di `src/app/data/tuch-map-geometry.json`. Koordinat dibulatkan ke satuan meter yang dihitung dengan x = (lon − 107.629) × 110500 dan y = (−6.9734 − lat) × 110600. Tapak disimpan tanpa mengulang titik pertama. Tinggi ekstrusi bersifat representatif. Canvas menggambar proyeksi ortografis dari geometri lokal.
- `src/app/data/bandung-map-context.json` memakai proyeksi yang sama, dengan detail lingkungan kampus dan Bandung Raya. Untuk menyegarkan data, siapkan Python dengan `mapbox-vector-tile` dan jalankan `python tools/export-bandung-context.py` dari proyek.
- `src/app/components/campus-building-models.ts` membangun volume TUCH dan TULT dari tapak. Profil atap, fasad, dan tinggi model adalah pendekatan visual berdasarkan referensi.
- `src/app/data/campus-venues.ts` menyimpan ID gedung, ID tapak OSM, posisi label, tautan, serta `publicRoomIds`. Daftar ini kosong hingga ID ruangan TUCH dari katalog SmartLend diverifikasi dan disetujui untuk publik. Status operasional tetap dibaca dari katalog. Untuk menambah gedung yang bisa dipilih, masukkan tapak dengan ID stabil, tambahkan metadata gedung dan posisi label, lalu tambahkan profilnya di renderer.
- Foto, tarif, lantai, fasilitas, jadwal, pintu masuk, dan denah interior masih menunggu data pengelola.
- Server demo menyediakan simulasi TUCH dan TULT. Pengajuan mendapatkan nomor SmartLend dan masuk ke database demo sebagai Menunggu Persetujuan. Admin melihatnya di Pengajuan, Petugas Gudang di Pengajuan Sewa Ruangan. Data demo dibuat ulang saat server dijalankan kembali. Pengajuan demo tidak mengalokasikan ruang.

## Uji prototipe

Jalankan `npm run build` lalu `node tests/browser-campus-map.mjs` dengan Chrome lokal. Uji ini memakai SQLite sementara dan mengecek peta, pengiriman demo dari katalog, serta pembacaan pengajuan di dashboard Admin dan Petugas.
