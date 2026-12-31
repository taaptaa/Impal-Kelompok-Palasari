CREATE TABLE IF NOT EXISTS konfirmasi_ruang_kode (
  id_kode INTEGER PRIMARY KEY AUTOINCREMENT,
  id_peminjaman INTEGER NOT NULL REFERENCES keputusan_pengajuan_ruang(id_peminjaman),
  hash_kode TEXT NOT NULL UNIQUE CHECK (length(hash_kode)=64),
  id_admin INTEGER NOT NULL REFERENCES pengguna(id_pengguna),
  dibuat_pada TEXT NOT NULL,
  kedaluwarsa_pada TEXT NOT NULL,
  dicabut_pada TEXT,
  dipakai_pada TEXT
) STRICT;
CREATE INDEX IF NOT EXISTS konfirmasi_ruang_kode_pengajuan
  ON konfirmasi_ruang_kode(id_peminjaman,dibuat_pada DESC);
CREATE UNIQUE INDEX IF NOT EXISTS konfirmasi_ruang_kode_aktif
  ON konfirmasi_ruang_kode(id_peminjaman)
  WHERE dicabut_pada IS NULL AND dipakai_pada IS NULL;

CREATE TABLE IF NOT EXISTS konfirmasi_penggunaan_ruang (
  id_peminjaman INTEGER PRIMARY KEY REFERENCES keputusan_pengajuan_ruang(id_peminjaman),
  id_kode INTEGER NOT NULL UNIQUE REFERENCES konfirmasi_ruang_kode(id_kode),
  penggunaan_selesai INTEGER NOT NULL CHECK (penggunaan_selesai=1),
  kondisi_ruang TEXT NOT NULL CHECK (kondisi_ruang IN ('baik','perlu_diperiksa','belum_dapat_dipastikan')),
  inventaris TEXT NOT NULL CHECK (inventaris IN ('sesuai_arahan','perlu_tindak_lanjut','belum_dapat_dipastikan')),
  catatan TEXT,
  hash_kunci_pengiriman TEXT NOT NULL UNIQUE CHECK (length(hash_kunci_pengiriman)=64),
  dikirim_pada TEXT NOT NULL,
  status_tinjauan TEXT NOT NULL DEFAULT 'menunggu' CHECK (status_tinjauan IN ('menunggu','tindak_lanjut','selesai')),
  id_admin_peninjau INTEGER REFERENCES pengguna(id_pengguna),
  ditinjau_pada TEXT,
  catatan_admin TEXT,
  CHECK ((status_tinjauan='menunggu' AND id_admin_peninjau IS NULL AND ditinjau_pada IS NULL)
    OR (status_tinjauan<>'menunggu' AND id_admin_peninjau IS NOT NULL AND ditinjau_pada IS NOT NULL))
) STRICT;

CREATE TABLE IF NOT EXISTS audit_konfirmasi_ruang (
  id_audit INTEGER PRIMARY KEY AUTOINCREMENT,
  id_peminjaman INTEGER NOT NULL REFERENCES keputusan_pengajuan_ruang(id_peminjaman),
  aksi TEXT NOT NULL CHECK (aksi IN ('terbit','terbit_ulang','tindak_lanjut','selesai')),
  id_admin INTEGER NOT NULL REFERENCES pengguna(id_pengguna),
  waktu TEXT NOT NULL,
  id_kode_lama INTEGER REFERENCES konfirmasi_ruang_kode(id_kode),
  id_kode_baru INTEGER REFERENCES konfirmasi_ruang_kode(id_kode),
  catatan TEXT
) STRICT;
CREATE INDEX IF NOT EXISTS audit_konfirmasi_ruang_pengajuan
  ON audit_konfirmasi_ruang(id_peminjaman,waktu DESC);

CREATE TABLE IF NOT EXISTS batas_percobaan_konfirmasi_ruang (
  hash_klien TEXT PRIMARY KEY CHECK (length(hash_klien)=64),
  jendela_mulai INTEGER NOT NULL,
  jumlah INTEGER NOT NULL CHECK (jumlah >= 1)
) STRICT;
