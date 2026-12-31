import { loanError } from './loans.mjs';
import { RoomRentalConfirmationWorkflow } from './room-rental-confirmation.mjs';

function decisionInput(action, requestMode, input) {
  const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
  const tariff = input.tariff ?? null;
  const paymentInstruction = typeof input.paymentInstruction === 'string' ? input.paymentInstruction.trim() : '';

  if (action === 'reject' && (!reason || reason.length > 300 || /[\p{Cc}]/u.test(reason))) {
    throw loanError(400, 'Isi alasan penolakan dalam satu baris, maksimal 300 karakter.');
  }
  if (input.paymentInstruction != null && typeof input.paymentInstruction !== 'string') {
    throw loanError(400, 'Petunjuk pembayaran harus berupa teks.');
  }
  if (tariff !== null && (!Number.isSafeInteger(tariff) || tariff < 1)) {
    throw loanError(400, 'Masukkan tarif dalam Rupiah bulat, lebih besar dari nol.');
  }
  if ((tariff !== null || paymentInstruction) && (action !== 'approve' || requestMode !== 'public')) {
    throw loanError(400, 'Tarif dan petunjuk pembayaran hanya berlaku untuk persetujuan sewa umum.');
  }
  if (paymentInstruction && (tariff === null || paymentInstruction.length > 300 || /[\p{Cc}]/u.test(paymentInstruction))) {
    throw loanError(400, 'Isi tarif terlebih dahulu dan tulis petunjuk pembayaran dalam satu baris, maksimal 300 karakter.');
  }
  return { reason: action === 'reject' ? reason : null, tariff, paymentInstruction: paymentInstruction || null };
}

export class RoomLoanWorkflow {
  constructor(db, roomIds, venueTargets = new Map()) {
    this.db = db;
    this.roomIds = new Set(roomIds);
    this.venueTargets = venueTargets;
    db.exec(`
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
    this.confirmations = new RoomRentalConfirmationWorkflow(db, id => this.request(id));
  }

  request(id) {
    const row = this.db.prepare(`
      SELECT p.status,p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt,k.jenis AS requestMode,
        d.id_ruangan AS roomId,d.jumlah_peserta AS participants,r.kapasitas AS capacity,r.status_operasional AS roomStatus,
        t.venue_id AS venueId,t.nama_fasilitas AS venueName,t.jumlah_peserta AS venueParticipants
      FROM kategori_pengajuan_ruang k
      JOIN peminjaman p USING (id_peminjaman)
      LEFT JOIN detail_ruangan d USING (id_peminjaman)
      LEFT JOIN ruangan r USING (id_ruangan)
      LEFT JOIN target_pengajuan_ruang t USING (id_peminjaman)
      WHERE p.id_peminjaman=? AND NOT EXISTS (SELECT 1 FROM detail_barang b WHERE b.id_peminjaman=p.id_peminjaman)
    `).get(id);
    if (!row) return null;
    if (row.roomId && this.roomIds.has(row.roomId)) return row;
    if (row.venueId && this.venueTargets.has(row.venueId)) {
      return {...row,participants:row.venueParticipants,roomStatus:'manual-review',capacity:null};
    }
    return null;
  }

  decision(id) {
    return this.db.prepare(`
      SELECT aksi AS action,waktu AS at,alasan AS reason,tarif_rupiah AS tariff,petunjuk_pembayaran AS paymentInstruction
      FROM keputusan_pengajuan_ruang WHERE id_peminjaman=?
    `).get(id) ?? null;
  }

  adminDetails(id) {
    const loan = this.request(id);
    return loan ? { requestMode: loan.requestMode, decision: this.decision(id), confirmation: this.confirmations.adminDetails(id) } : null;
  }

  assertRoomAvailable(id, loan, now) {
    if (now >= loan.endsAt) throw loanError(409, 'Periode pengajuan ruangan sudah berakhir.');
    if (loan.venueId) return;
    if (loan.roomStatus !== 'aktif' || loan.participants > loan.capacity) {
      throw loanError(409, 'Status operasional atau kapasitas ruangan tidak memenuhi pengajuan ini.');
    }
    const conflict = this.db.prepare(`
      SELECT 1 FROM detail_ruangan d JOIN peminjaman p USING (id_peminjaman)
      WHERE d.id_ruangan=? AND p.id_peminjaman<>? AND p.status IN ('disetujui','dipinjam')
        AND (julianday(p.waktu_mulai) IS NULL OR julianday(p.waktu_selesai) IS NULL
          OR julianday(p.waktu_selesai)<=julianday(p.waktu_mulai)
          OR (julianday(p.waktu_mulai)<julianday(?) AND julianday(p.waktu_selesai)>julianday(?)))
      LIMIT 1
    `).get(loan.roomId, id, loan.endsAt, loan.startsAt);
    if (conflict) throw loanError(409, 'Ruangan sudah dialokasikan pada periode yang bertumpang tindih. Periksa jadwal sebelum menyetujui.');
  }

  change(id, action, actor, input, assertAuthorized) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      assertAuthorized();
      const loan = this.request(id);
      if (!loan) throw loanError(404, 'Pengajuan ruangan tidak ditemukan.');
      const { reason, tariff, paymentInstruction } = decisionInput(action, loan.requestMode, input);
      const existing = this.decision(id);
      if (existing && existing.action === action && existing.reason === reason &&
          existing.tariff === tariff && existing.paymentInstruction === paymentInstruction) {
        this.db.exec('COMMIT');
        return { status: loan.status };
      }
      if (existing || loan.status !== 'menunggu') throw loanError(409, 'Keputusan pengajuan ruangan sudah tercatat. Muat ulang pengajuan.');
      const now = new Date().toISOString();
      const approved = action === 'approve';
      if (approved) this.assertRoomAvailable(id, loan, now);
      const status = approved ? 'disetujui' : 'ditolak';
      this.db.prepare(`
        INSERT INTO keputusan_pengajuan_ruang(id_peminjaman,aksi,id_admin,waktu,alasan,tarif_rupiah,petunjuk_pembayaran)
        VALUES (?,?,?,?,?,?,?)
      `).run(id, action, actor, now, reason, tariff, paymentInstruction);
      this.db.prepare('UPDATE peminjaman SET status=?,id_admin=? WHERE id_peminjaman=?').run(status, actor, id);
      const confirmation = approved ? this.confirmations.issueAfterApproval(id, actor) : null;
      this.db.exec('COMMIT');
      return { status, ...(confirmation ? { confirmationCode: confirmation.confirmationCode, confirmationExpiresAt: confirmation.expiresAt } : {}) };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}
