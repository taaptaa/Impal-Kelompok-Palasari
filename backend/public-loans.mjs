import { loanError } from './loans.mjs';
import { normalizeFormDetails, validateFormDetails } from '../src/app/loan-form-validation.mjs';
import { readFileSync } from 'node:fs';
import { roomRequestModes } from '../src/app/room-request-modes.mjs';
import { tultRequestRooms } from '../src/app/data/tult-request-rooms.mjs';
import { publicRoomRequestOptions, studentRoomRequestOptions } from '../src/app/data/public-room-request-options.mjs';

export const demoVenueTargets = new Map([
  ['btp', { name: 'Bandung Techno Park' }],
  ['gsg', { name: 'Gedung Serba Guna (GSG)' }],
  ['sport', { name: 'Telkom University Sport Center' }],
  ['studentcenter', { name: 'Telkom University Student Center' }],
  ['tennis', { name: 'Lapangan Tennis Telkom University' }],
]);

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
    CREATE TABLE pengajuan_peminjam_barang (
      id_peminjaman INTEGER PRIMARY KEY REFERENCES pengajuan_publik(id_peminjaman),
      jenis_peminjam TEXT NOT NULL CHECK (jenis_peminjam IN ('student','staff'))
    ) STRICT;
    CREATE TABLE kategori_pengajuan_ruang (
      id_peminjaman INTEGER PRIMARY KEY REFERENCES peminjaman(id_peminjaman),
      jenis TEXT NOT NULL CHECK (jenis IN ('public','student'))
    ) STRICT;
    CREATE TABLE target_pengajuan_ruang (
      id_peminjaman INTEGER PRIMARY KEY REFERENCES peminjaman(id_peminjaman),
      venue_id TEXT NOT NULL CHECK (venue_id IN ('gsg','btp','sport','studentcenter','tennis')),
      nama_fasilitas TEXT NOT NULL,
      jumlah_peserta INTEGER NOT NULL CHECK (jumlah_peserta > 0)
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

export async function submitDemoLoan(loans, ownerId, key, body, workflow) {
  const { borrower, documents, ...input } = body;
  const fields = {};
  const borrowerType = borrower?.type;
  if (!['student','staff'].includes(borrowerType)) fields.borrowerType = 'Pilih Mahasiswa Tel-U atau Dosen/Pegawai Tel-U.';
  if (input.details !== undefined) {
    const details = input.details;
    if (!details || typeof details !== 'object' || Array.isArray(details)) {
      fields.details = 'Informasi peminjam tidak valid.';
    } else {
      const identifierLabel = borrowerType === 'staff' ? 'NIP / ID Pegawai' : 'NIM';
      const affiliationLabel = borrowerType === 'staff' ? 'Unit kerja / fakultas' : 'Program studi';
      if (typeof details.borrowerIdentifier !== 'string' || !details.borrowerIdentifier.trim()) fields.borrowerIdentifier = `${identifierLabel} wajib diisi.`;
      if (typeof details.unit !== 'string' || !details.unit.trim()) fields.unit = `${affiliationLabel} wajib diisi.`;
    }
  } else {
    fields.details = 'Informasi peminjam wajib diisi.';
  }
  if (input.details !== undefined) {
    Object.assign(fields, validateFormDetails(normalizeFormDetails(input.details)));
  }
  if (typeof input.details?.activityDescription !== 'string' || !input.details.activityDescription.trim()) {
    fields.activityDescription = 'Deskripsi kegiatan wajib diisi.';
  }
  const identity = publicIdentity(borrower, fields);
  if (!workflow) throw loanError(503,'Penyimpanan dokumen pengajuan barang belum aktif.');
  if (!documents?.proposal) fields.proposal = 'Proposal kegiatan wajib diunggah dalam format PDF.';
  if (Object.keys(fields).length) throw loanError(400,'Periksa informasi dan dokumen peminjam.',fields);
  const extension = workflow?.documents(documents);
  const result = await loans.create(ownerId,key,input,()=>{},{...identity,type:borrowerType},undefined,extension);
  return { ...result, loan: {
    ...result.loan, borrower: { ...identity, type: borrowerType, role: 'public' },
    ...(workflow ? { trackingToken: workflow.token(result.loan.id,key) } : {}),
  } };
}

export function setupDemoRoomRentals(db) {
  const insert = db.prepare('INSERT INTO ruangan(id_ruangan,kode_ruangan,nama_ruangan,kapasitas,lokasi,status_operasional) VALUES(?,?,?,?,?,?)');
  insert.run(9101, 'DEMO-SEWA-TUCH', 'TUCH · Ruang acara', 1000, 'Gedung Benggala', 'aktif');
  for (const room of tultRequestRooms) {
    insert.run(room.roomId, room.code, room.name, room.capacity, room.code === 'TULT-AULA-16' ? 'TULT · Lantai 16' : 'TULT · Lantai 7', 'aktif');
  }
  insert.run(9103, 'DEMO-PINJAM-DAMAR', 'Gedung Damar · Auditorium', 1000, 'Gedung K', 'aktif');
  insert.run(9104, 'DEMO-SEWA-GSG-AUD', 'GSG · Aula Besar Lt 1 (Auditorium)', 800, 'Gedung Pelampong · Gedung H', 'aktif');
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
  return new Map([
    ['tuch', 9101], ['tult', 9102], ['tult-aula-16', 9107], ['tult-07-09', 9105], ['tult-07-10', 9106],
    ['damar', 9103], ['gsg', 9104], ['gsg-student', 9108], ['kawalusu', 9109], ['selaru', 9110],
  ]);
}

export async function submitDemoRoomRental(loans, ownerId, demoRooms, key, body, workflow) {
  const { venue, roomCode, participants, borrower, startsAt, endsAt, reason, details, documents, mode } = body;
  const requestMode = venue === 'tuch' && mode === undefined ? 'public' : mode;
  if (!roomRequestModes[venue]?.includes(requestMode)) {
    throw loanError(400,'Jenis pengajuan tidak sesuai dengan gedung yang dipilih.');
  }
  const tultRoom = venue === 'tult' ? tultRequestRooms.find(room => room.code === roomCode) : null;
  const roomOptions = requestMode === 'student' ? studentRoomRequestOptions[venue] : publicRoomRequestOptions[venue];
  const requestedRoom = roomOptions?.find(room => room.code === roomCode);
  if (venue === 'tult' && requestMode === 'student' && !tultRoom?.modes.includes('student')) throw loanError(400,'Pilih ruang TULT yang dapat diajukan mahasiswa.');
  if (venue === 'tult' && requestMode === 'public' && roomCode !== undefined && !tultRoom?.modes.includes('public')) throw loanError(400,'Sewa umum TULT hanya tersedia untuk auditorium.');
  if (venue !== 'tult' && roomCode !== undefined && !requestedRoom) throw loanError(400,'Pilih ruang yang tersedia untuk jenis pengajuan ini di fasilitas tersebut.');
  const roomId = venue === 'tult'
    ? (demoRooms.get(tultRoom?.code) ?? tultRoom?.roomId ?? tultRequestRooms.find(room => room.code === 'TULT-AULA-16')?.roomId)
    : venue === 'gsg' && requestMode === 'public'
      ? demoRooms.get('gsg')
    : requestedRoom
      ? null
    : venue === 'gsg' && requestMode === 'student'
      ? (demoRooms.get('gsg-student') ?? 9108)
      : demoRooms.get(venue);
  const venueTarget = demoVenueTargets.get(venue);
  if (!roomId && !venueTarget) throw loanError(400,'Pilih fasilitas yang menerima pengajuan melalui SmartLend.');
  const student = requestMode === 'student';
  if (!workflow) throw loanError(503,'Penyimpanan dokumen pengajuan ruangan belum aktif.');
  if (!documents?.proposal) throw loanError(400,'Proposal kegiatan wajib diunggah dalam format PDF.');
  if (!Number.isSafeInteger(participants) || participants < 1) {
    throw loanError(400,'Jumlah peserta minimal satu orang.');
  }
  const selectedRoom = tultRoom ?? requestedRoom;
  if (selectedRoom && participants > selectedRoom.capacity) {
    throw loanError(400,'Jumlah peserta melebihi kapasitas ruang yang dipilih.');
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
  const extension = workflow.documents(documents, {trackItem:false});
  const roomTarget = roomId
    ? {roomId,participants,mode:requestMode}
    : {roomId:null,venueId:venue,venueName:selectedRoom?.name ?? venueTarget.name,participants,mode:requestMode};
  const result = await loans.create(ownerId,key,input,()=>{},identity,roomTarget,extension);
  return { ...result, loan: { ...result.loan, borrower: { ...identity, role: 'public' } } };
}
