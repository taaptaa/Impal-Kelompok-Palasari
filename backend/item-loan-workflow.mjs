import { createHash, createHmac, randomBytes } from 'node:crypto';
import { loanError } from './loans.mjs';
import { notifyRole } from './notifications.mjs';
import { recordedSegments } from './loan-reads.mjs';
import { WarehouseItemOperations } from './warehouse-item-operations.mjs';

export const maxDocumentBytes = 10 * 1024 * 1024;
export const maxItemLoanBody = 2 * Math.ceil(maxDocumentBytes / 3) * 4 + 16_384;
const hash = value => createHash('sha256').update(value).digest('hex');
const signature = {
  'application/pdf': data => data.subarray(0, 5).equals(Buffer.from('%PDF-')),
  'image/jpeg': data => data.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
  'image/png': data => data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/webp': data => data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP',
};
const transitions = {
  approve: { from: 'menunggu', to: 'disetujui' },
  reject: { from: 'menunggu', to: 'ditolak' },
};
const warehouseStages = {
  dashboard: `AND (
    (p.status='disetujui' AND NOT EXISTS (SELECT 1 FROM riwayat_peminjaman_barang WHERE id_peminjaman=p.id_peminjaman AND aksi='ready'))
    OR EXISTS (SELECT 1 FROM progres_barang v WHERE v.id_peminjaman=p.id_peminjaman AND v.prepared>v.handed)
    OR EXISTS (SELECT 1 FROM progres_barang v WHERE v.id_peminjaman=p.id_peminjaman AND v.handed>v.good+v.damaged+v.missing)
  )`,
  prepare: "AND p.status='disetujui' AND NOT EXISTS (SELECT 1 FROM operasi_barang WHERE id_peminjaman=p.id_peminjaman AND tipe='ready')",
  handoff: `AND p.status IN ('disetujui','dipinjam') AND EXISTS (
    SELECT 1 FROM progres_barang v WHERE v.id_peminjaman=p.id_peminjaman AND v.prepared>v.handed)`,
  returns: "AND p.status IN ('dipinjam','selesai')",
};

function readUpload(value, kind) {
  const identity = kind === 'identity';
  const fail = message => { throw loanError(400, 'Periksa dokumen yang diunggah.', { [kind]: message }); };
  if (!value && !identity) return null;
  if (!value) return fail('Unggah foto identitas peminjam.');
  const { name, type, base64 } = value;
  const types = identity ? ['image/jpeg', 'image/png', 'image/webp'] : ['application/pdf'];
  if (!types.includes(type) || typeof base64 !== 'string' || !base64.length ||
    base64.length > Math.ceil(maxDocumentBytes / 3) * 4) {
    return fail(identity ? 'Gunakan JPG, PNG, atau WEBP, maksimal 10 MB.' : 'Gunakan PDF, maksimal 10 MB.');
  }
  const data = Buffer.from(base64, 'base64');
  if (data.length > maxDocumentBytes || data.toString('base64') !== base64 || !signature[type](data)) {
    return fail('Isi file tidak sesuai format yang dipilih atau melebihi 10 MB.');
  }
  if (typeof name !== 'string' || !name.trim() || name.length > 180 || /[\p{Cc}\/\\]/u.test(name)) {
    return fail('Nama file tidak valid. Ganti nama file dan unggah kembali.');
  }
  return { kind, name, type, data };
}

export class ItemLoanWorkflow {
  #secret = randomBytes(32);

  constructor(db) {
    this.db = db;
    db.exec(`
      CREATE TABLE alur_peminjaman_barang (
        id_peminjaman INTEGER PRIMARY KEY REFERENCES peminjaman(id_peminjaman),
        tracking_hash TEXT NOT NULL UNIQUE
      ) STRICT;
      CREATE TABLE dokumen_peminjaman_barang (
        id_peminjaman INTEGER NOT NULL REFERENCES peminjaman(id_peminjaman),
        jenis TEXT NOT NULL CHECK (jenis IN ('identity','proposal')),
        nama TEXT NOT NULL, tipe TEXT NOT NULL, isi BLOB NOT NULL,
        PRIMARY KEY (id_peminjaman,jenis)
      ) STRICT;
      CREATE TABLE riwayat_peminjaman_barang (
        id_peminjaman INTEGER NOT NULL REFERENCES alur_peminjaman_barang(id_peminjaman),
        aksi TEXT NOT NULL CHECK (aksi IN ('approve','reject','ready','pickup','return')),
        id_petugas INTEGER NOT NULL REFERENCES pengguna(id_pengguna),
        waktu TEXT NOT NULL, catatan TEXT,
        PRIMARY KEY (id_peminjaman,aksi)
      ) STRICT;
    `);
    this.operations=new WarehouseItemOperations(db);
  }

  token(id, key) {
    return createHmac('sha256', this.#secret).update(`${id}:${key.toLowerCase()}`).digest('base64url');
  }

  documents(input, {trackItem=true}={}) {
    const files = [readUpload(input?.identity, 'identity'), readUpload(input?.proposal, 'proposal')].filter(Boolean);
    return {
      fingerprint: files.map(({kind,name,type,data}) => ({kind,name,type,hash:hash(data)})),
      validateItems: items => {
        for (const item of items) {
          const available=Math.max(0,this.operations.stock(item.itemId).capacity-this.operations.unitsOut(item.itemId));
          if (item.quantity>available) {
            const message=available===0
              ? 'Barang sedang tidak tersedia. Muat ulang katalog dan pilih barang lain.'
              : `Jumlah melebihi stok yang tersedia saat ini (${available} unit). Perbarui Keranjang.`;
            throw loanError(409,message,{items:message});
          }
        }
      },
      write: (id,key) => {
        if (trackItem) this.db.prepare('INSERT INTO alur_peminjaman_barang VALUES (?,?)').run(id,hash(this.token(id,key)));
        const insert = this.db.prepare('INSERT INTO dokumen_peminjaman_barang VALUES (?,?,?,?,?)');
        for (const file of files) insert.run(id,file.kind,file.name,file.type,file.data);
      },
    };
  }

  status(token) {
    const value = /^[A-Za-z0-9_-]{43}$/.test(token ?? '') && this.db.prepare(`
      SELECT p.kode_peminjaman AS number,p.status,
        EXISTS (SELECT 1 FROM riwayat_peminjaman_barang WHERE id_peminjaman=p.id_peminjaman AND aksi='ready') AS ready,
        (SELECT catatan FROM riwayat_peminjaman_barang WHERE id_peminjaman=p.id_peminjaman AND aksi='reject') AS reason
      FROM alur_peminjaman_barang a JOIN peminjaman p USING (id_peminjaman) WHERE a.tracking_hash=?
    `).get(hash(token));
    if (!value) throw loanError(404,'Status pengajuan tidak ditemukan.');
    return {...value,ready:!!value.ready};
  }

  adminDetails(id) {
    if (!this.db.prepare('SELECT 1 FROM alur_peminjaman_barang WHERE id_peminjaman=?').get(id)) return null;
    const files = this.listFiles(id);
    const events = this.db.prepare('SELECT aksi AS action,waktu AS at,catatan AS reason FROM riwayat_peminjaman_barang WHERE id_peminjaman=? ORDER BY waktu, rowid').all(id);
    return {files,events};
  }

  listFiles(id) {
    return this.db.prepare('SELECT jenis AS kind,nama AS name FROM dokumen_peminjaman_barang WHERE id_peminjaman=? ORDER BY jenis').all(id);
  }

  file(id, kind) {
    const file = this.db.prepare('SELECT tipe AS type,isi AS data FROM dokumen_peminjaman_barang WHERE id_peminjaman=? AND jenis=?').get(id,kind);
    if (!file) throw loanError(404,'Dokumen tidak ditemukan.');
    return file;
  }

  itemAllocations(itemId, startsAt, endsAt, now) {
    // Barang terlambat kembali tetap terpakai sampai petugas mencatat pengembalian.
    const rows = this.db.prepare(`
      SELECT p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt,p.status,d.jumlah AS quantity,
        a.id_peminjaman IS NOT NULL AS tracked,COALESCE(v.handed,0) AS handed,
        COALESCE(v.good+v.damaged+v.missing,0) AS reconciled
      FROM detail_barang d JOIN peminjaman p USING (id_peminjaman)
      LEFT JOIN alur_peminjaman_barang a USING (id_peminjaman) LEFT JOIN progres_barang v USING (id_peminjaman,id_barang)
      WHERE d.id_barang=? AND p.status IN ('disetujui','dipinjam')
        AND p.waktu_mulai<? AND (p.waktu_selesai>? OR (p.status='dipinjam' AND p.waktu_selesai<=?))
    `).all(itemId,endsAt,startsAt,now);
    const segments=rows.flatMap(row=>{
      const start=Date.parse(row.startsAt),end=Date.parse(row.endsAt);
      if (row.status!=='dipinjam') return [{start,end,quantity:row.quantity}];
      const heldUntil=row.endsAt<=now?Date.parse(endsAt):end;
      if (!row.tracked) return [{start,end:heldUntil,quantity:row.quantity}];
      return [
        {start,end,quantity:row.quantity-row.handed},
        {start,end:heldUntil,quantity:row.handed-row.reconciled},
      ];
    }).filter(row=>row.quantity>0);
    return recordedSegments(segments,Date.parse(startsAt),Date.parse(endsAt));
  }

  itemScheduleDetails(itemId, startsAt, endsAt, now) {
    const loans=this.db.prepare(`
      SELECT p.id_peminjaman AS id,p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt,p.status,
        EXISTS (SELECT 1 FROM alur_peminjaman_barang a WHERE a.id_peminjaman=p.id_peminjaman) AS tracked
      FROM detail_barang d JOIN peminjaman p USING (id_peminjaman)
      WHERE d.id_barang=? AND p.status IN ('disetujui','dipinjam')
        AND p.waktu_mulai<? AND (p.waktu_selesai>? OR (p.status='dipinjam' AND p.waktu_selesai<=?))
      ORDER BY p.waktu_mulai,p.id_peminjaman
    `).all(itemId,endsAt,startsAt,now);
    return loans.map(loan=>{
      const items=this.operations.items(loan.id).map(item=>({
        itemId:item.itemId,name:item.name,unit:item.unit,
        quantity:loan.status==='dipinjam'&&loan.tracked
          ?Math.max(0,item.handed-item.good-item.damaged-item.missing)
          :item.quantity,
      })).filter(item=>item.quantity>0);
      if(!items.some(item=>item.itemId===itemId))return null;
      return {reference:this.token(loan.id,'schedule'),startsAt:loan.startsAt,endsAt:loan.endsAt,status:loan.status,items};
    }).filter(Boolean);
  }

  #assertBorrowerReady(id) {
    const borrowerTable = this.db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='pengajuan_peminjam_barang'").get();
    const detailsTable = this.db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='informasi_pengajuan'").get();
    if (!borrowerTable || !detailsTable) throw loanError(409,'Data jenis peminjam belum lengkap. Periksa pengajuan sebelum menyetujui.');
    const borrower = this.db.prepare('SELECT jenis_peminjam AS type FROM pengajuan_peminjam_barang WHERE id_peminjaman=?').get(id);
    if (!borrower || !['student','staff'].includes(borrower.type)) throw loanError(409,'Jenis peminjam tidak valid. Pengajuan barang umum tidak dapat disetujui.');
    const details = this.db.prepare('SELECT identitas_peminjam AS identifier,unit_peminjam AS unit FROM informasi_pengajuan WHERE id_peminjaman=?').get(id);
    if (!details || typeof details.identifier!=='string' || !details.identifier.trim() || typeof details.unit!=='string' || !details.unit.trim()) {
      throw loanError(409,'Nomor identitas atau afiliasi peminjam belum lengkap.');
    }
    const storedFiles = new Map(this.db.prepare('SELECT jenis AS kind,nama AS name,tipe AS type,isi AS data FROM dokumen_peminjaman_barang WHERE id_peminjaman=?').all(id).map(file=>[file.kind,file]));
    const validFile = (file, types) => {
      if (!file || typeof file.name!=='string' || !file.name.trim() || !types.includes(file.type)) return false;
      const data = Buffer.from(file.data);
      return data.length>0 && data.length<=maxDocumentBytes && !!signature[file.type]?.(data);
    };
    if (!validFile(storedFiles.get('identity'),['image/jpeg','image/png','image/webp']) || !validFile(storedFiles.get('proposal'),['application/pdf'])) {
      throw loanError(409,'Bukti identitas atau proposal tidak lengkap atau formatnya tidak valid.');
    }
  }

  change(id, action, actor, input, assertAuthorized) {
    const { from, to } = transitions[action];
    const reason = action==='reject' && typeof input.reason==='string' ? input.reason.trim() : '';
    if (action==='reject' && (!reason || reason.length>300 || /[\p{Cc}]/u.test(reason))) {
      throw loanError(400,'Isi alasan penolakan dalam satu baris, maksimal 300 karakter.');
    }
    this.db.exec('BEGIN IMMEDIATE');
    try {
      assertAuthorized();
      const loan = this.db.prepare(`SELECT p.status,p.kode_peminjaman AS number,p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt
        FROM peminjaman p JOIN alur_peminjaman_barang a USING (id_peminjaman) WHERE p.id_peminjaman=?`).get(id);
      if (!loan) throw loanError(404,'Pengajuan barang tidak ditemukan.');
      const event = step => this.db.prepare('SELECT 1 FROM riwayat_peminjaman_barang WHERE id_peminjaman=? AND aksi=?').get(id,step);
      if (event(action)) {
        if (action==='reject' && this.adminDetails(id).events.find(entry=>entry.action==='reject')?.reason!==reason) {
          throw loanError(409,'Penolakan sudah tercatat dengan alasan lain.');
        }
        this.db.exec('COMMIT');
        return {status:loan.status};
      }
      if (loan.status!==from) throw loanError(409,'Status pengajuan sudah berubah. Muat ulang pengajuan.');
      const now = new Date().toISOString();
      if (action==='approve') {
        if (now>=loan.endsAt) throw loanError(409,'Periode pengajuan sudah berakhir.');
        this.#assertBorrowerReady(id);
        for (const item of this.operations.items(id)) {
          const reserved=Math.max(0,...this.itemAllocations(item.itemId,loan.startsAt,loan.endsAt,now).map(segment=>segment.recordedQuantity));
          if (item.quantity>this.operations.stock(item.itemId).capacity-reserved) {
            throw loanError(409,`Stok ${item.name} tidak mencukupi untuk langkah ini.`);
          }
        }
      }
      this.db.prepare('INSERT INTO riwayat_peminjaman_barang VALUES (?,?,?,?,?)').run(id,action,actor,now,reason||null);
      this.db.prepare('UPDATE peminjaman SET status=?,id_admin=? WHERE id_peminjaman=?').run(to,actor,id);
      if (action==='approve') notifyRole(this.db,'petugas',id,`Peminjaman barang disetujui: ${loan.number} telah disetujui Admin dan siap diproses Petugas Gudang.`,now);
      this.db.exec('COMMIT');
      return {status:to};
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }

  queue(offset, limit, stage, search='', status='all') {
    if (!Object.hasOwn(warehouseStages,stage)) throw loanError(400,'Tahap logistik tidak dikenal.');
    const term=typeof search==='string'?search.trim():'';
    const statuses=['menunggu','disetujui','dipinjam','selesai','ditolak','dibatalkan'];
    if(term.length>80||/[\p{Cc}]/u.test(term)||!['all',...statuses].includes(status)) throw loanError(400,'Filter antrean tidak valid.');
    const asOf=new Date().toISOString();
    const conditions=[];
    const values=[];
    if(term){
      const pattern=`%${term.replace(/[\\%_]/g,'\\$&')}%`;
      conditions.push(`AND (p.kode_peminjaman LIKE ? ESCAPE '\\' OR g.nama LIKE ? ESCAPE '\\' OR EXISTS (
        SELECT 1 FROM detail_barang d JOIN barang b USING (id_barang) WHERE d.id_peminjaman=p.id_peminjaman AND (b.nama_barang LIKE ? ESCAPE '\\' OR b.kode_barang LIKE ? ESCAPE '\\')
      ))`);
      values.push(pattern,pattern,pattern,pattern);
    }
    if(status!=='all'){conditions.push('AND p.status=?');values.push(status);}
    const where=`WHERE 1=1 ${warehouseStages[stage]} ${conditions.join(' ')}`;
    const total=this.db.prepare(`SELECT COUNT(*) AS total FROM alur_peminjaman_barang a JOIN peminjaman p USING (id_peminjaman) JOIN pengajuan_publik g USING (id_peminjaman) ${where}`).get(...values).total;
    const loans = this.db.prepare(`SELECT p.id_peminjaman AS id,p.kode_peminjaman AS number,p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt,p.status,g.nama AS borrowerName,
      (SELECT COALESCE(MAX(id_operasi),0) FROM operasi_barang WHERE id_peminjaman=p.id_peminjaman) AS version,
      EXISTS (SELECT 1 FROM riwayat_peminjaman_barang WHERE id_peminjaman=p.id_peminjaman AND aksi='ready') AS ready
      FROM alur_peminjaman_barang a JOIN peminjaman p USING (id_peminjaman) JOIN pengajuan_publik g USING (id_peminjaman)
      ${where}
      ORDER BY CASE p.status WHEN 'dipinjam' THEN 0 WHEN 'disetujui' THEN 1 WHEN 'menunggu' THEN 2 ELSE 3 END,p.id_peminjaman DESC LIMIT ? OFFSET ?`).all(...values,limit,offset);
    let summary;
    if (stage==='dashboard') {
      const row=this.db.prepare(`SELECT
        COUNT(DISTINCT CASE WHEN p.status='disetujui' AND NOT EXISTS (
          SELECT 1 FROM riwayat_peminjaman_barang h WHERE h.id_peminjaman=p.id_peminjaman AND h.aksi='ready'
        ) THEN p.id_peminjaman END) AS needsPreparation,
        COUNT(DISTINCT CASE WHEN EXISTS (
          SELECT 1 FROM progres_barang v WHERE v.id_peminjaman=p.id_peminjaman AND v.prepared>v.handed
        ) THEN p.id_peminjaman END) AS readyPickup,
        COUNT(DISTINCT CASE WHEN p.status='dipinjam' AND p.waktu_selesai>=? AND EXISTS (
          SELECT 1 FROM progres_barang v WHERE v.id_peminjaman=p.id_peminjaman AND v.handed>v.good+v.damaged+v.missing
        ) THEN p.id_peminjaman END) AS borrowed,
        COUNT(DISTINCT CASE WHEN p.status='dipinjam' AND p.waktu_selesai<? AND EXISTS (
          SELECT 1 FROM progres_barang v WHERE v.id_peminjaman=p.id_peminjaman AND v.handed>v.good+v.damaged+v.missing
        ) THEN p.id_peminjaman END) AS overdue
        FROM alur_peminjaman_barang a JOIN peminjaman p USING (id_peminjaman)`).get(asOf,asOf);
      summary={needsPreparation:row.needsPreparation,readyPickup:row.readyPickup,borrowed:row.borrowed,overdue:row.overdue};
    }
    return {
      asOf,
      total,
      ...(summary?{summary}:{}),
      conditionTracking:true, hasMore:loans.length>limit,
      loans:loans.slice(0,limit).map(loan=>({...loan,ready:!!loan.ready,items:this.operations.items(loan.id),history:this.operations.history(loan.id)})),
    };
  }
}
