import { loanError } from './loans.mjs';
import { readFileSync } from 'node:fs';
import { roomRequestModes } from '../src/app/room-request-modes.mjs';

// The caller supplies the disposable, in-memory demo database only.
export function setupDemoIntake(db) {
  db.exec(`
    INSERT INTO pengguna(id_pengguna,nama,email,password_hash,peran,aktif)
    VALUES (4,'Pengajuan publik','public-intake@smartlend.test','!','mahasiswa',0);
    CREATE TABLE pengajuan_publik (
      id_peminjaman INTEGER PRIMARY KEY REFERENCES peminjaman(id_peminjaman),
      nama TEXT NOT NULL,
      email TEXT NOT NULL
    ) STRICT;
    CREATE TABLE kategori_pengajuan_ruang (
      id_peminjaman INTEGER PRIMARY KEY REFERENCES detail_ruangan(id_peminjaman),
      jenis TEXT NOT NULL CHECK (jenis IN ('public','student'))
    ) STRICT;
  `);
  return 4;
}

function publicIdentity(borrower, fields = {}) {
  const name = typeof borrower?.name === 'string' ? borrower.name.trim() : '';
  const email = typeof borrower?.email === 'string' ? borrower.email.trim() : '';
  if (!name || name.length > 100 || /[\p{Cc}]/u.test(name)) fields.name = 'Masukkan nama yang valid (maksimal 100 karakter).';
  if (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = 'Masukkan email yang valid.';
  if (Object.keys(fields).length) throw loanError(400,'Periksa informasi peminjam.',fields);
  return { name, email };
}

export function submitDemoLoan(loans, ownerId, key, body, workflow) {
  const { borrower, documents, ...input } = body;
  const fields = {};
  if (typeof input.details?.activityDescription !== 'string' || !input.details.activityDescription.trim()) {
    fields.activityDescription = 'Deskripsi kegiatan wajib diisi.';
  }
  const identity = publicIdentity(borrower, fields);
  const extension = workflow?.documents(documents);
  const result = loans.create(ownerId,key,input,()=>{},identity,undefined,extension);
  return { ...result, loan: {
    ...result.loan, borrower: { ...identity, role: 'public' },
    ...(workflow ? { trackingToken: workflow.token(result.loan.id,key) } : {}),
  } };
}

export function setupDemoRoomRentals(db) {
  const insert = db.prepare('INSERT INTO ruangan(id_ruangan,kode_ruangan,nama_ruangan,kapasitas,lokasi,status_operasional) VALUES(?,?,?,?,?,?)');
  insert.run(9101, 'DEMO-SEWA-TUCH', 'TUCH · Ruang acara', 1000, 'Gedung Benggala', 'aktif');
  insert.run(9102, 'TULT-07-07', 'Ruang Kelas TULT 07-07', 40, 'TULT · Lantai 7', 'aktif');
  insert.run(9105, 'TULT-07-09', 'Ruang Kelas TULT 07-09', 40, 'TULT · Lantai 7', 'aktif');
  insert.run(9106, 'TULT-07-10', 'Ruang Kelas TULT 07-10', 40, 'TULT · Lantai 7', 'aktif');
  insert.run(9103, 'DEMO-PINJAM-DAMAR', 'Gedung Damar · Auditorium', 1000, 'Gedung K', 'aktif');
  insert.run(9104, 'DEMO-SEWA-GSG-AUD', 'GSG · Aula Besar Lt 1 (Auditorium)', 800, 'Gedung Pelampong · Gedung H', 'aktif');
  insert.run(9107, 'DEMO-SEWA-TULT-AUD', 'TULT · Aula Lt 16 (Auditorium)', 400, 'TULT · Lantai 16', 'aktif');
  insert.run(9108, 'DEMO-PINJAM-GSG', 'Gedung Serba Guna (GSG)', 1000, 'Gedung Pelampong', 'aktif');
  insert.run(9109, 'DEMO-KAWALUSU-AULA', 'Gedung Kawalusu · Aula FKS Lantai 5', 400, 'Gedung Kawalusu', 'aktif');
  insert.run(9110, 'DEMO-SELARU-AULA', 'Gedung Selaru · Aula FIT Lantai 4', 800, 'Gedung Selaru', 'aktif');
  db.exec(`CREATE TABLE referensi_ruangan_terras (
    id_referensi INTEGER PRIMARY KEY,
    nama_ruangan TEXT NOT NULL,
    gedung TEXT NOT NULL,
    kapasitas INTEGER NOT NULL CHECK (kapasitas > 0)
  ) STRICT`);
  const references = JSON.parse(readFileSync(new URL('../src/app/data/terras-rooms.json', import.meta.url), 'utf8'));
  const addReference = db.prepare('INSERT INTO referensi_ruangan_terras VALUES (?,?,?,?)');
  for (const room of references) addReference.run(room.id, room.name, room.building, room.capacity);
  return new Map([['tuch', 9101], ['tult', 9102], ['tult-07-09', 9105], ['tult-07-10', 9106], ['damar', 9103], ['gsg', 9104], ['kawalusu', 9109], ['selaru', 9110]]);
}

export function submitDemoRoomRental(loans, ownerId, demoRooms, key, body, workflow) {
  const { venue, roomCode, participants, borrower, startsAt, endsAt, reason, details, documents, mode } = body;
  const allowedCodes = ['TULT-AULA-16', 'TULT-07-07', 'TULT-07-09', 'TULT-07-10'];
  const requestMode = venue === 'tuch' && mode === undefined ? 'public' : mode;
  if (!roomRequestModes[venue].includes(requestMode)) {
    throw loanError(400,'Jenis pengajuan tidak sesuai dengan gedung yang dipilih.');
  }
  if (venue === 'tult' && requestMode === 'student' && !allowedCodes.includes(roomCode)) throw loanError(400,'Pilih salah satu kelas TULT.');
  if (venue === 'tult' && requestMode === 'public' && roomCode !== undefined) throw loanError(400,'Sewa umum TULT hanya tersedia untuk auditorium.');
  if (venue !== 'tult' && roomCode !== undefined) throw loanError(400,'Pilihan kelas hanya tersedia untuk TULT.');
  const roomId = venue === 'tult' && (requestMode === 'public' || roomCode === 'TULT-AULA-16')
    ? 9107
    : venue === 'gsg' && requestMode === 'student'
      ? 9108
      : demoRooms.get(venue === 'tult' && roomCode !== 'TULT-07-07' ? roomCode.toLowerCase() : venue);
  if (!roomId) throw loanError(400,'Pilih gedung yang menerima pengajuan melalui SmartLend.');
  const student = requestMode === 'student';
  if (student && !workflow) throw loanError(503,'Unggahan dokumen peminjaman mahasiswa belum aktif.');
  if (!student && documents !== undefined) throw loanError(400,'Unggah dokumen melalui jalur peminjaman mahasiswa.');
  if (!Number.isSafeInteger(participants) || participants < 1) {
    throw loanError(400,'Jumlah peserta minimal satu orang.');
  }
  const fields = {};
  if ((student || details !== undefined) && (typeof details?.activityDescription !== 'string' || !details.activityDescription.trim())) {
    fields.activityDescription = 'Deskripsi kegiatan wajib diisi.';
  }
  if (student && (typeof details?.borrowerIdentifier !== 'string' || !details.borrowerIdentifier.trim())) {
    fields.borrowerIdentifier = 'NIM mahasiswa wajib diisi.';
  }
  const identity = publicIdentity(borrower, fields);
  const input = { items: [], startsAt, endsAt, reason, ...(details === undefined ? {} : { details }) };
  const extension = student ? workflow.documents(documents, {trackItem:false}) : undefined;
  const result = loans.create(ownerId,key,input,()=>{},identity,{roomId,participants,mode:requestMode},extension);
  return { ...result, loan: { ...result.loan, borrower: { ...identity, role: 'public' } } };
}
