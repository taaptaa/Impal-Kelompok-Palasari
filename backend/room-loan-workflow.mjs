import { readFileSync } from 'node:fs';
import { loanError } from './loans.mjs';
import { RoomRentalConfirmationWorkflow } from './room-rental-confirmation.mjs';
import { officialRoomPaymentInstruction } from '../src/app/admin-whatsapp.mjs';
import { officialRoomTariff } from '../src/app/room-rental-tariffs.mjs';
import { getRow,getRows,inTransaction,isPostgres,runStatement } from './db.mjs';

const handoverConditions = new Set(['baik','perlu_diperiksa','belum_dapat_dipastikan']);
const facilityConditions = new Set(['lengkap','perlu_diperiksa','belum_dapat_dipastikan']);
function cleanHandoverNote(value) {
  if (value == null) return null;
  if (typeof value !== 'string') throw loanError(400, 'Catatan harus berupa teks.');
  const note = value.replace(/[\p{Cc}\p{Cf}]/gu, '').trim();
  if (note.length > 500) throw loanError(400, 'Catatan maksimal 500 karakter.');
  return note || null;
}

function decisionInput(action, loan, input) {
  const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
  const requestMode = loan.requestMode;
  const suppliedTariff = input.tariff ?? null;
  const paymentInstruction = typeof input.paymentInstruction === 'string' ? input.paymentInstruction.trim() : '';
  const catalogTariff = requestMode === 'public'
    ? officialRoomTariff({venueId:loan.venueId,code:loan.roomCode,name:loan.roomName ?? loan.venueName})
    : null;

  if (action === 'reject' && (!reason || reason.length > 300 || /[\p{Cc}]/u.test(reason))) {
    throw loanError(400, 'Isi alasan penolakan dalam satu baris, maksimal 300 karakter.');
  }
  if (input.paymentInstruction != null && typeof input.paymentInstruction !== 'string') {
    throw loanError(400, 'Petunjuk pembayaran harus berupa teks.');
  }
  if (suppliedTariff !== null && (!Number.isSafeInteger(suppliedTariff) || suppliedTariff < 1)) {
    throw loanError(400, 'Masukkan tarif dalam Rupiah bulat, lebih besar dari nol.');
  }
  if ((suppliedTariff !== null || paymentInstruction) && (action !== 'approve' || requestMode !== 'public')) {
    throw loanError(400, 'Tarif dan petunjuk pembayaran hanya berlaku untuk persetujuan sewa umum.');
  }
  if (action === 'approve' && requestMode === 'public' && catalogTariff === null) {
    throw loanError(409, 'Tarif katalog untuk fasilitas ini belum tersedia. Perbarui data tarif sebelum menyetujui.');
  }
  if (suppliedTariff !== null && suppliedTariff !== catalogTariff) {
    throw loanError(409, 'Tarif sewa harus mengikuti harga pada katalog.');
  }
  const officialPaymentInstruction = action === 'approve' && requestMode === 'public'
    ? officialRoomPaymentInstruction()
    : null;
  if (paymentInstruction && (paymentInstruction.length > 300 || /[\p{Cc}]/u.test(paymentInstruction) || paymentInstruction !== officialPaymentInstruction)) {
    throw loanError(400, 'Petunjuk pembayaran harus menggunakan kanal resmi SmartLend.');
  }
  return {
    reason: action === 'reject' ? reason : null,
    tariff: action === 'approve' && requestMode === 'public' ? catalogTariff : null,
    paymentInstruction: officialPaymentInstruction,
  };
}

export class RoomLoanWorkflow {
  constructor(db, roomIds, venueTargets = new Map(), {secret} = {}) {
    this.db = db;
    this.roomIds = new Set(roomIds);
    this.venueTargets = venueTargets;
    if (!isPostgres(db)) db.exec(`
      CREATE TABLE IF NOT EXISTS keputusan_pengajuan_ruang (
        id_peminjaman INTEGER PRIMARY KEY REFERENCES kategori_pengajuan_ruang(id_peminjaman),
        aksi TEXT NOT NULL CHECK (aksi IN ('approve','reject')),
        id_admin INTEGER NOT NULL REFERENCES pengguna(id_pengguna),
        waktu TEXT NOT NULL,
        alasan TEXT,
        tarif_rupiah INTEGER CHECK (tarif_rupiah > 0),
        petunjuk_pembayaran TEXT,
        CHECK (aksi = 'approve' OR (alasan IS NOT NULL AND tarif_rupiah IS NULL AND petunjuk_pembayaran IS NULL)),
        CHECK (petunjuk_pembayaran IS NULL OR tarif_rupiah IS NOT NULL)
      ) STRICT;
    `);
    if (!isPostgres(db)) db.exec(readFileSync(new URL('../database/migrations/20261231_room_handover.sql', import.meta.url), 'utf8'));
    this.confirmations = new RoomRentalConfirmationWorkflow(db, id => this.request(id), {secret});
  }

  async request(id) {
    const row = await getRow(this.db,`
      SELECT p.status,p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt,k.jenis AS requestMode,
        d.id_ruangan AS roomId,d.jumlah_peserta AS participants,r.kode_ruangan AS roomCode,r.nama_ruangan AS roomName,
        r.kapasitas AS capacity,r.status_operasional AS roomStatus,
        t.venue_id AS venueId,t.nama_fasilitas AS venueName,t.jumlah_peserta AS venueParticipants
      FROM kategori_pengajuan_ruang k
      JOIN peminjaman p USING (id_peminjaman)
      LEFT JOIN detail_ruangan d USING (id_peminjaman)
      LEFT JOIN ruangan r USING (id_ruangan)
      LEFT JOIN target_pengajuan_ruang t USING (id_peminjaman)
      WHERE p.id_peminjaman=? AND NOT EXISTS (SELECT 1 FROM detail_barang b WHERE b.id_peminjaman=p.id_peminjaman)
    `,id);
    if (!row) return null;
    if (row.roomId && this.roomIds.has(row.roomId)) return row;
    if (row.venueId && this.venueTargets.has(row.venueId)) {
      return {...row,participants:row.venueParticipants,roomStatus:'manual-review',capacity:null};
    }
    return null;
  }

  decision(id) {
    return getRow(this.db,`
      SELECT aksi AS action,waktu AS at,alasan AS reason,tarif_rupiah AS tariff,petunjuk_pembayaran AS paymentInstruction
      FROM keputusan_pengajuan_ruang WHERE id_peminjaman=?
    `,id);
  }

  async adminDetails(id) {
    const loan=await this.request(id);
    if (!loan) return null;
    const [decision,confirmation]=await Promise.all([this.decision(id),this.confirmations.adminDetails(id)]);
    return {requestMode:loan.requestMode,decision,confirmation};
  }

  async roomHandoverDetails(id) {
    const rows = await getRows(this.db,`SELECT h.tahap AS stage,h.waktu AS at,h.kondisi_ruang AS condition,
      h.fasilitas AS facilities,h.catatan AS notes,u.nama AS staffName
      FROM serah_terima_ruang h JOIN pengguna u ON u.id_pengguna=h.id_petugas
      WHERE h.id_peminjaman=? ORDER BY h.waktu`,id);
    return { handover: rows.find(row => row.stage === 'serah') ?? null, returned: rows.find(row => row.stage === 'kembali') ?? null };
  }

  async recordHandover(id, action, actor, input, assertAuthorized) {
    if (!['handover','return'].includes(action)) throw loanError(400, 'Tahap serah terima ruangan tidak valid.');
    if (input.verified !== true) throw loanError(400, 'Konfirmasikan pemeriksaan bersama peminjam.');
    if (!handoverConditions.has(input.condition)) throw loanError(400, 'Pilih kondisi ruangan.');
    if (!facilityConditions.has(input.facilities)) throw loanError(400, 'Pilih kondisi fasilitas ruangan.');
    const notes = cleanHandoverNote(input.notes);
    if ((input.condition === 'perlu_diperiksa' || input.facilities === 'perlu_diperiksa') && !notes) {
      throw loanError(400, 'Tambahkan catatan jika ruangan atau fasilitas perlu diperiksa.');
    }
    return inTransaction(this.db,async()=>{
      await assertAuthorized();
      if (isPostgres(this.db)) await getRow(this.db,'SELECT id_peminjaman FROM peminjaman WHERE id_peminjaman=? FOR UPDATE',id);
      const loan = await this.request(id);
      if (!loan) throw loanError(404, 'Pengajuan ruangan tidak ditemukan.');
      const stage = action === 'handover' ? 'serah' : 'kembali';
      const recorded = await getRow(this.db,`SELECT id_petugas AS staffId,waktu AS at,kondisi_ruang AS condition,
        fasilitas AS facilities,catatan AS notes FROM serah_terima_ruang WHERE id_peminjaman=? AND tahap=?`,id,stage);
      if (recorded) {
        if (recorded.staffId === actor && recorded.condition === input.condition && recorded.facilities === input.facilities && recorded.notes === notes) {
          return { status: loan.status, action, at: recorded.at, replayed: true };
        }
        throw loanError(409, 'Tahap serah terima ini sudah tercatat. Muat ulang untuk melihat riwayatnya.');
      }
      const expectedStatus = action === 'handover' ? 'disetujui' : 'dipinjam';
      if (loan.status !== expectedStatus) {
        throw loanError(409, action === 'handover'
          ? 'Serah terima hanya tersedia untuk pengajuan yang sudah disetujui dan belum diserahkan.'
          : 'Pengembalian hanya tersedia setelah ruangan diserahkan kepada peminjam.');
      }
      const now = new Date().toISOString();
      await runStatement(this.db,`INSERT INTO serah_terima_ruang
        (id_peminjaman,tahap,id_petugas,waktu,kondisi_ruang,fasilitas,catatan) VALUES(?,?,?,?,?,?,?)`,id,stage,actor,now,input.condition,input.facilities,notes);
      const status = action === 'handover' ? 'dipinjam' : 'selesai';
      const update = await runStatement(this.db,'UPDATE peminjaman SET status=? WHERE id_peminjaman=? AND status=?',status,id,expectedStatus);
      if (Number(update.changes) !== 1) throw loanError(409, 'Status pengajuan berubah. Muat ulang daftar ruangan.');
      return { status, action, at: now };
    });
  }

  async assertRoomAvailable(id, loan, now) {
    if (now >= loan.endsAt) throw loanError(409, 'Periode pengajuan ruangan sudah berakhir.');
    if (loan.venueId) return;
    if (loan.roomStatus !== 'aktif' || loan.participants > loan.capacity) {
      throw loanError(409, 'Status operasional atau kapasitas ruangan tidak memenuhi pengajuan ini.');
    }
    if (isPostgres(this.db)) await getRow(this.db,'SELECT id_ruangan FROM ruangan WHERE id_ruangan=? FOR UPDATE',loan.roomId);
    const overlap=isPostgres(this.db)
      ? 'p.waktu_mulai<? AND p.waktu_selesai>?'
      : '(julianday(p.waktu_mulai) IS NULL OR julianday(p.waktu_selesai) IS NULL OR julianday(p.waktu_selesai)<=julianday(p.waktu_mulai) OR (julianday(p.waktu_mulai)<julianday(?) AND julianday(p.waktu_selesai)>julianday(?)))';
    const conflict = await getRow(this.db,`
      SELECT 1 FROM detail_ruangan d JOIN peminjaman p USING (id_peminjaman)
      WHERE d.id_ruangan=? AND p.id_peminjaman<>? AND p.status IN ('disetujui','dipinjam')
        AND ${overlap}
      LIMIT 1
    `,loan.roomId,id,loan.endsAt,loan.startsAt);
    if (conflict) throw loanError(409, 'Ruangan sudah dialokasikan pada periode yang bertumpang tindih. Periksa jadwal sebelum menyetujui.');
  }

  async change(id, action, actor, input, assertAuthorized) {
    return inTransaction(this.db,async()=>{
      await assertAuthorized();
      if (isPostgres(this.db)) await getRow(this.db,'SELECT id_peminjaman FROM peminjaman WHERE id_peminjaman=? FOR UPDATE',id);
      const loan = await this.request(id);
      if (!loan) throw loanError(404, 'Pengajuan ruangan tidak ditemukan.');
      const { reason, tariff, paymentInstruction } = decisionInput(action, loan, input);
      const existing = await this.decision(id);
      if (existing && existing.action === action && existing.reason === reason &&
          existing.tariff === tariff && existing.paymentInstruction === paymentInstruction) {
        return { status: loan.status };
      }
      if (existing || loan.status !== 'menunggu') throw loanError(409, 'Keputusan pengajuan ruangan sudah tercatat. Muat ulang pengajuan.');
      const now = new Date().toISOString();
      const approved = action === 'approve';
      if (approved) await this.assertRoomAvailable(id, loan, now);
      const status = approved ? 'disetujui' : 'ditolak';
      await runStatement(this.db,`
        INSERT INTO keputusan_pengajuan_ruang(id_peminjaman,aksi,id_admin,waktu,alasan,tarif_rupiah,petunjuk_pembayaran)
        VALUES (?,?,?,?,?,?,?)
      `,id,action,actor,now,reason,tariff,paymentInstruction);
      await runStatement(this.db,'UPDATE peminjaman SET status=?,id_admin=? WHERE id_peminjaman=?',status,actor,id);
      const confirmation = approved ? await this.confirmations.issueAfterApproval(id, actor) : null;
      return { status, ...(confirmation ? { confirmationCode: confirmation.confirmationCode, confirmationExpiresAt: confirmation.expiresAt } : {}) };
    });
  }
}
