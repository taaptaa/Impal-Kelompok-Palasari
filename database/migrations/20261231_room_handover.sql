CREATE TABLE IF NOT EXISTS serah_terima_ruang (
  id_serah_terima INTEGER PRIMARY KEY AUTOINCREMENT,
  id_peminjaman INTEGER NOT NULL REFERENCES kategori_pengajuan_ruang(id_peminjaman),
  tahap TEXT NOT NULL CHECK (tahap IN ('serah','kembali')),
  id_petugas INTEGER NOT NULL REFERENCES pengguna(id_pengguna),
  waktu TEXT NOT NULL,
  kondisi_ruang TEXT NOT NULL CHECK (kondisi_ruang IN ('baik','perlu_diperiksa','belum_dapat_dipastikan')),
  fasilitas TEXT NOT NULL CHECK (fasilitas IN ('lengkap','perlu_diperiksa','belum_dapat_dipastikan')),
  catatan TEXT,
  UNIQUE (id_peminjaman,tahap),
  CHECK ((kondisi_ruang='perlu_diperiksa' OR fasilitas='perlu_diperiksa') <= (catatan IS NOT NULL))
) STRICT;
CREATE INDEX IF NOT EXISTS serah_terima_ruang_pengajuan
  ON serah_terima_ruang(id_peminjaman,waktu);
