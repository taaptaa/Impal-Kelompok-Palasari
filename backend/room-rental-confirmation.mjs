import { createHash,createHmac,randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { loanError } from './loans.mjs';
import { getRow,getRows,inTransaction,isPostgres,runStatement } from './db.mjs';

const codeAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const codeDigest=value=>createHash('sha256').update(value).digest('hex');
const normalizedCode=value=>typeof value==='string'?value.toUpperCase().replace(/[\s-]/g,''):'';
const expiryDays=30,attemptWindowMs=15*60*1000,attemptLimit=8;
function newCode() {const bytes=randomBytes(20),raw=[...bytes].map(byte=>codeAlphabet[byte&31]).join('');return `SLR-${raw.match(/.{1,4}/g).join('-')}`;}
function cleanNotes(value) {
  if (value==null) return null;
  if (typeof value!=='string') throw loanError(400,'Catatan harus berupa teks.');
  const notes=value.replace(/[\p{Cc}\p{Cf}]/gu,'').trim();
  if (notes.length>500) throw loanError(400,'Catatan maksimal 500 karakter.',{notes:'Gunakan maksimal 500 karakter.'});
  return notes||null;
}

export class RoomRentalConfirmationWorkflow {
  #rateSecret;
  constructor(db,getRoomRequest,{secret}={}) {
    if(secret!==undefined&&(typeof secret!=='string'||secret.length<32))throw new Error('APP_SECRET harus berisi sedikitnya 32 karakter.');
    this.#rateSecret=secret??randomBytes(32).toString('base64url');
    this.db=db;this.getRoomRequest=getRoomRequest;
    if (!isPostgres(db)) db.exec(readFileSync(new URL('../database/migrations/20261231_room_rental_confirmation.sql',import.meta.url),'utf8'));
  }

  async #assertAllowed(remoteAddress) {
    const clientHash=createHmac('sha256',this.#rateSecret).update(String(remoteAddress||'unknown')).digest('hex'),now=Date.now();
    await inTransaction(this.db,async()=>{
      const row=await getRow(this.db,'SELECT jendela_mulai AS started,jumlah AS attempts FROM batas_percobaan_konfirmasi_ruang WHERE hash_klien=?',clientHash);
      if (row&&now-Number(row.started)<attemptWindowMs&&Number(row.attempts)>=attemptLimit) throw loanError(429,'Terlalu banyak percobaan. Tunggu 15 menit, lalu coba lagi.');
      const started=!row||now-Number(row.started)>=attemptWindowMs?now:Number(row.started),attempts=started===now?1:Number(row.attempts)+1;
      await runStatement(this.db,`INSERT INTO batas_percobaan_konfirmasi_ruang(hash_klien,jendela_mulai,jumlah) VALUES(?,?,?)
        ON CONFLICT(hash_klien) DO UPDATE SET jendela_mulai=excluded.jendela_mulai,jumlah=excluded.jumlah`,clientHash,started,attempts);
    });
  }

  async #issueInTransaction(id,actor,action,reason=null) {
    const loan=await this.getRoomRequest(id),decision=await getRow(this.db,'SELECT aksi FROM keputusan_pengajuan_ruang WHERE id_peminjaman=?',id);
    if (!loan||decision?.aksi!=='approve'||!['disetujui','dipinjam'].includes(loan.status)) throw loanError(409,'Kode konfirmasi hanya dapat dibuat untuk sewa ruangan yang sudah disetujui dan belum selesai.');
    if (await getRow(this.db,'SELECT id_peminjaman FROM konfirmasi_penggunaan_ruang WHERE id_peminjaman=?',id)) throw loanError(409,'Peminjam sudah mengirim konfirmasi. Tinjau laporan sebelum meminta kode baru.');
    const now=new Date(),endMs=Date.parse(loan.endsAt);
    if (!Number.isFinite(endMs)) throw loanError(409,'Jadwal sewa tidak dapat diverifikasi untuk penerbitan kode.');
    const expiresAt=new Date(endMs+expiryDays*24*60*60*1000).toISOString();
    if (Date.parse(expiresAt)<=now.getTime()) throw loanError(409,'Masa pengiriman konfirmasi untuk jadwal ini telah berakhir.');
    const prior=await getRow(this.db,`SELECT id_kode FROM konfirmasi_ruang_kode
      WHERE id_peminjaman=? AND dicabut_pada IS NULL AND dipakai_pada IS NULL ORDER BY dibuat_pada DESC LIMIT 1`,id);
    const isReissue=!!prior,oldCodeId=prior?.id_kode??null,createdAt=now.toISOString();
    await runStatement(this.db,`UPDATE konfirmasi_ruang_kode SET dicabut_pada=?
      WHERE id_peminjaman=? AND dicabut_pada IS NULL AND dipakai_pada IS NULL`,createdAt,id);
    let code=newCode();
    while (await getRow(this.db,'SELECT 1 FROM konfirmasi_ruang_kode WHERE hash_kode=?',codeDigest(normalizedCode(code)))) code=newCode();
    let codeId;
    if (isPostgres(this.db)) codeId=Number((await getRow(this.db,`INSERT INTO konfirmasi_ruang_kode
      (id_peminjaman,hash_kode,id_admin,dibuat_pada,kedaluwarsa_pada) VALUES(?,?,?,?,?) RETURNING id_kode`,id,codeDigest(normalizedCode(code)),actor,createdAt,expiresAt)).id_kode);
    else codeId=Number((await runStatement(this.db,`INSERT INTO konfirmasi_ruang_kode
      (id_peminjaman,hash_kode,id_admin,dibuat_pada,kedaluwarsa_pada) VALUES(?,?,?,?,?)`,id,codeDigest(normalizedCode(code)),actor,createdAt,expiresAt)).lastInsertRowid);
    await runStatement(this.db,`INSERT INTO audit_konfirmasi_ruang
      (id_peminjaman,aksi,id_admin,waktu,id_kode_lama,id_kode_baru,catatan) VALUES(?,?,?,?,?,?,?)`,id,isReissue?'terbit_ulang':action,actor,createdAt,oldCodeId,codeId,reason);
    return {confirmationCode:code,expiresAt,replaced:isReissue};
  }

  issueAfterApproval(id,actor) { return this.#issueInTransaction(id,actor,'terbit'); }

  async reissue(id,actor,reason,assertAuthorized) {
    const note=cleanNotes(reason);
    return inTransaction(this.db,async()=>{await assertAuthorized();if(isPostgres(this.db))await getRow(this.db,'SELECT id_peminjaman FROM keputusan_pengajuan_ruang WHERE id_peminjaman=? FOR UPDATE',id);return this.#issueInTransaction(id,actor,'terbit_ulang',note);});
  }

  async #findCode(number,code) {
    const ref=typeof number==='string'?number.trim().toUpperCase():'',normalized=normalizedCode(code);
    if (!/^SL-[A-Z0-9-]{1,20}$/.test(ref)||normalized.length<20||normalized.length>28||!/^[A-Z2-9]+$/.test(normalized)) throw loanError(400,'Periksa nomor pengajuan dan kode konfirmasi.');
    const match=await getRow(this.db,`SELECT c.id_kode AS codeId,c.id_peminjaman AS id,c.kedaluwarsa_pada AS expiresAt,
      c.dicabut_pada AS revokedAt,c.dipakai_pada AS usedAt,p.kode_peminjaman AS number,p.status,
      p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt,r.nama_ruangan AS roomName,t.nama_fasilitas AS venueName,k.aksi AS decision
      FROM konfirmasi_ruang_kode c JOIN peminjaman p USING(id_peminjaman) JOIN keputusan_pengajuan_ruang k USING(id_peminjaman)
      LEFT JOIN detail_ruangan d USING(id_peminjaman) LEFT JOIN ruangan r USING(id_ruangan) LEFT JOIN target_pengajuan_ruang t USING(id_peminjaman)
      WHERE c.hash_kode=?`,codeDigest(normalized));
    if (!match||match.number!==ref) throw loanError(400,'Nomor pengajuan atau kode konfirmasi tidak cocok. Periksa pesan Admin SmartLend.');
    if (match.revokedAt) throw loanError(410,'Kode ini sudah diganti oleh Admin. Gunakan kode terbaru dari pesan Admin.');
    if (match.usedAt) throw loanError(409,'Kode ini sudah digunakan. Konfirmasi sebelumnya menunggu pemeriksaan Admin.');
    if (Date.parse(match.expiresAt)<=Date.now()) throw loanError(410,'Kode konfirmasi sudah kedaluwarsa. Hubungi Admin SmartLend untuk meminta kode baru.');
    if (match.decision!=='approve'||!['disetujui','dipinjam'].includes(match.status)) throw loanError(409,'Konfirmasi belum tersedia untuk status pengajuan ini. Hubungi Admin SmartLend.');
    return match;
  }

  async verify(input,remoteAddress) {
    await this.#assertAllowed(remoteAddress);
    const match=await this.#findCode(input?.number,input?.code);
    return {number:match.number,roomName:match.roomName??match.venueName??'Ruangan',startsAt:match.startsAt,endsAt:match.endsAt};
  }

  async submit(input,remoteAddress) {
    await this.#assertAllowed(remoteAddress);
    const ref=typeof input?.number==='string'?input.number.trim().toUpperCase():'',normalized=normalizedCode(input?.code),requestKey=input?.requestKey;
    if (!/^SL-[A-Z0-9-]{1,20}$/.test(ref)||normalized.length<20||normalized.length>28||!/^[A-Z2-9]+$/.test(normalized)) throw loanError(400,'Periksa nomor pengajuan dan kode konfirmasi.');
    if (typeof requestKey!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestKey)) throw loanError(400,'Kunci pengiriman tidak valid. Muat ulang form sebelum mencoba lagi.');
    const requestKeyHash=codeDigest(requestKey),replay=await getRow(this.db,`SELECT c.id_peminjaman AS id,p.kode_peminjaman AS number,c.dikirim_pada AS submittedAt,k.hash_kode AS codeHash
      FROM konfirmasi_penggunaan_ruang c JOIN peminjaman p USING(id_peminjaman) JOIN konfirmasi_ruang_kode k USING(id_kode) WHERE c.hash_kunci_pengiriman=?`,requestKeyHash);
    if (replay) {if(replay.number!==ref||replay.codeHash!==codeDigest(normalized))throw loanError(409,'Kunci pengiriman sudah digunakan untuk data berbeda.');return {number:replay.number,submittedAt:replay.submittedAt,replayed:true};}
    const match=await this.#findCode(ref,normalized);
    if (input.usageCompleted!==true) throw loanError(400,'Konfirmasikan bahwa penggunaan ruangan telah selesai.',{usageCompleted:'Konfirmasi ini wajib.'});
    const conditions=['baik','perlu_diperiksa','belum_dapat_dipastikan'],inventories=['sesuai_arahan','perlu_tindak_lanjut','belum_dapat_dipastikan'];
    if (!conditions.includes(input.condition)) throw loanError(400,'Pilih kondisi ruangan.',{condition:'Pilih salah satu kondisi.'});
    if (!inventories.includes(input.inventory)) throw loanError(400,'Pilih keadaan inventaris.',{inventory:'Pilih salah satu keadaan.'});
    const notes=cleanNotes(input.notes);
    if (input.condition==='perlu_diperiksa'&&!notes) throw loanError(400,'Tambahkan catatan singkat tentang bagian yang perlu diperiksa.',{notes:'Catatan diperlukan untuk kondisi ini.'});
    return inTransaction(this.db,async()=>{
      if (isPostgres(this.db)) await getRow(this.db,'SELECT id_kode FROM konfirmasi_ruang_kode WHERE id_kode=? FOR UPDATE',match.codeId);
      const prior=await getRow(this.db,'SELECT id_peminjaman AS id FROM konfirmasi_penggunaan_ruang WHERE hash_kunci_pengiriman=?',requestKeyHash);
      if (prior) {
        const existing=await getRow(this.db,`SELECT c.id_peminjaman AS id,p.kode_peminjaman AS number,c.dikirim_pada AS submittedAt,k.hash_kode AS codeHash FROM konfirmasi_penggunaan_ruang c JOIN peminjaman p USING(id_peminjaman) JOIN konfirmasi_ruang_kode k USING(id_kode) WHERE c.hash_kunci_pengiriman=?`,requestKeyHash);
        if (existing.number!==ref||existing.codeHash!==codeDigest(normalized)) throw loanError(409,'Kunci pengiriman sudah digunakan untuk data berbeda.');
        return {number:existing.number,submittedAt:existing.submittedAt,replayed:true};
      }
      const active=await getRow(this.db,`SELECT id_kode FROM konfirmasi_ruang_kode WHERE id_kode=? AND id_peminjaman=? AND dicabut_pada IS NULL AND dipakai_pada IS NULL`,match.codeId,match.id);
      if (!active) throw loanError(409,'Kode sudah digunakan atau diganti. Minta Admin memeriksa pengajuan.');
      const submittedAt=new Date().toISOString();
      await runStatement(this.db,`INSERT INTO konfirmasi_penggunaan_ruang(id_peminjaman,id_kode,penggunaan_selesai,kondisi_ruang,inventaris,catatan,hash_kunci_pengiriman,dikirim_pada)
        VALUES(?,?,1,?,?,?,?,?)`,match.id,match.codeId,input.condition,input.inventory,notes,requestKeyHash,submittedAt);
      await runStatement(this.db,'UPDATE konfirmasi_ruang_kode SET dipakai_pada=? WHERE id_kode=? AND dipakai_pada IS NULL AND dicabut_pada IS NULL',submittedAt,match.codeId);
      return {number:match.number,submittedAt,replayed:false};
    });
  }

  async adminDetails(id) {
    const [code,report,audit]=await Promise.all([
      getRow(this.db,`SELECT id_kode AS id,dibuat_pada AS issuedAt,kedaluwarsa_pada AS expiresAt,dicabut_pada AS revokedAt,dipakai_pada AS usedAt
        FROM konfirmasi_ruang_kode WHERE id_peminjaman=? ORDER BY id_kode DESC LIMIT 1`,id),
      getRow(this.db,`SELECT c.id_kode AS codeId,c.penggunaan_selesai AS usageCompleted,c.kondisi_ruang AS condition,c.inventaris AS inventory,c.catatan AS notes,c.dikirim_pada AS submittedAt,
        c.status_tinjauan AS reviewStatus,c.ditinjau_pada AS reviewedAt,c.catatan_admin AS adminNote,u.nama AS reviewerName FROM konfirmasi_penggunaan_ruang c
        LEFT JOIN pengguna u ON u.id_pengguna=c.id_admin_peninjau WHERE c.id_peminjaman=?`,id),
      getRows(this.db,`SELECT a.aksi AS action,a.waktu AS at,a.catatan AS note,u.nama AS adminName FROM audit_konfirmasi_ruang a JOIN pengguna u ON u.id_pengguna=a.id_admin
        WHERE a.id_peminjaman=? ORDER BY a.id_audit`,id),
    ]);
    let codeStatus='belum_terbit';
    if (code) codeStatus=code.revokedAt?'dicabut':code.usedAt?'dipakai':Date.parse(code.expiresAt)<=Date.now()?'kedaluwarsa':'aktif';
    return {code:code?{...code,status:codeStatus}:{status:codeStatus},report,audit};
  }

  async review(id,actor,action,note,assertAuthorized) {
    if (!['follow_up','complete'].includes(action)) throw loanError(400,'Tindakan pemeriksaan tidak valid.');
    const cleanNote=cleanNotes(note);
    return inTransaction(this.db,async()=>{
      await assertAuthorized();
      if (isPostgres(this.db)) await getRow(this.db,'SELECT id_peminjaman FROM konfirmasi_penggunaan_ruang WHERE id_peminjaman=? FOR UPDATE',id);
      const loan=await this.getRoomRequest(id),report=await getRow(this.db,'SELECT status_tinjauan AS status FROM konfirmasi_penggunaan_ruang WHERE id_peminjaman=?',id);
      if (!loan||!report) throw loanError(404,'Konfirmasi penggunaan ruangan tidak ditemukan.');
      if (!['disetujui','dipinjam','selesai'].includes(loan.status)) throw loanError(409,'Status sewa tidak mendukung pemeriksaan konfirmasi.');
      const now=new Date().toISOString(),nextStatus=action==='complete'?'selesai':'tindak_lanjut';
      await runStatement(this.db,`UPDATE konfirmasi_penggunaan_ruang SET status_tinjauan=?,id_admin_peninjau=?,ditinjau_pada=?,catatan_admin=? WHERE id_peminjaman=?`,nextStatus,actor,now,cleanNote,id);
      if (action==='complete') await runStatement(this.db,"UPDATE peminjaman SET status='selesai',id_admin=? WHERE id_peminjaman=? AND status IN ('disetujui','dipinjam','selesai')",actor,id);
      await runStatement(this.db,`INSERT INTO audit_konfirmasi_ruang(id_peminjaman,aksi,id_admin,waktu,catatan) VALUES(?,?,?,?,?)`,id,action==='complete'?'selesai':'tindak_lanjut',actor,now,cleanNote);
      return {status:nextStatus,loanStatus:action==='complete'?'selesai':loan.status,reviewedAt:now};
    });
  }
}
