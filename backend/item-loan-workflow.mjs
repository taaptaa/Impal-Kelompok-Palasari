import { createHash,createHmac,randomBytes } from 'node:crypto';
import { loanError } from './loans.mjs';
import { notifyRole } from './notifications.mjs';
import { recordedSegments,instantMillis } from './loan-reads.mjs';
import { WarehouseItemOperations } from './warehouse-item-operations.mjs';
import { getRow,getRows,inTransaction,isPostgres,runStatement } from './db.mjs';

export const maxDocumentBytes=10*1024*1024;
export const maxItemLoanBody=2*Math.ceil(maxDocumentBytes/3)*4+16_384;
const hash=value=>createHash('sha256').update(value).digest('hex');
const signature={
  'application/pdf':data=>data.subarray(0,5).equals(Buffer.from('%PDF-')),
  'image/jpeg':data=>data.subarray(0,3).equals(Buffer.from([255,216,255])),
  'image/png':data=>data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),
  'image/webp':data=>data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP',
};
const transitions={approve:{from:'menunggu',to:'disetujui'},reject:{from:'menunggu',to:'ditolak'}};
const warehouseStages={
  dashboard:`AND ((p.status='disetujui' AND NOT EXISTS (SELECT 1 FROM riwayat_peminjaman_barang WHERE id_peminjaman=p.id_peminjaman AND aksi='ready'))
    OR EXISTS (SELECT 1 FROM progres_barang v WHERE v.id_peminjaman=p.id_peminjaman AND v.prepared>v.handed)
    OR EXISTS (SELECT 1 FROM progres_barang v WHERE v.id_peminjaman=p.id_peminjaman AND v.handed>v.good+v.damaged+v.missing))`,
  prepare:"AND p.status='disetujui' AND NOT EXISTS (SELECT 1 FROM operasi_barang WHERE id_peminjaman=p.id_peminjaman AND tipe='ready')",
  handoff:`AND p.status IN ('disetujui','dipinjam') AND EXISTS (SELECT 1 FROM progres_barang v WHERE v.id_peminjaman=p.id_peminjaman AND v.prepared>v.handed)`,
  returns:"AND p.status IN ('dipinjam','selesai')",
};

function readUpload(value,kind) {
  const identity=kind==='identity';
  const fail=message=>{throw loanError(400,'Periksa dokumen yang diunggah.',{[kind]:message});};
  if (!value&&!identity) return null;
  if (!value) return fail('Unggah foto identitas peminjam.');
  const {name,type,base64}=value,types=identity?['image/jpeg','image/png','image/webp']:['application/pdf'];
  if (!types.includes(type)||typeof base64!=='string'||!base64.length||base64.length>Math.ceil(maxDocumentBytes/3)*4) return fail(identity?'Gunakan JPG, PNG, atau WEBP, maksimal 10 MB.':'Gunakan PDF, maksimal 10 MB.');
  const data=Buffer.from(base64,'base64');
  if (data.length>maxDocumentBytes||data.toString('base64')!==base64||!signature[type](data)) return fail('Isi file tidak sesuai format yang dipilih atau melebihi 10 MB.');
  if (typeof name!=='string'||!name.trim()||name.length>180||/[\p{Cc}\/\\]/u.test(name)) return fail('Nama file tidak valid. Ganti nama file dan unggah kembali.');
  return {kind,name,type,data};
}

export class ItemLoanWorkflow {
  #secret;
  constructor(db,{secret}={}) {
    this.db=db;
    if(secret!==undefined&&(typeof secret!=='string'||secret.length<32))throw new Error('APP_SECRET harus berisi sedikitnya 32 karakter.');
    this.#secret=secret??randomBytes(32).toString('base64url');
    if (!isPostgres(db)) db.exec(`
      CREATE TABLE alur_peminjaman_barang (id_peminjaman INTEGER PRIMARY KEY REFERENCES peminjaman(id_peminjaman),tracking_hash TEXT NOT NULL UNIQUE) STRICT;
      CREATE TABLE dokumen_peminjaman_barang (id_peminjaman INTEGER NOT NULL REFERENCES peminjaman(id_peminjaman),jenis TEXT NOT NULL CHECK(jenis IN ('identity','proposal')),nama TEXT NOT NULL,tipe TEXT NOT NULL,isi BLOB NOT NULL,PRIMARY KEY(id_peminjaman,jenis)) STRICT;
      CREATE TABLE riwayat_peminjaman_barang (id_peminjaman INTEGER NOT NULL REFERENCES alur_peminjaman_barang(id_peminjaman),aksi TEXT NOT NULL CHECK(aksi IN ('approve','reject','ready','pickup','return')),id_petugas INTEGER NOT NULL REFERENCES pengguna(id_pengguna),waktu TEXT NOT NULL,catatan TEXT,PRIMARY KEY(id_peminjaman,aksi)) STRICT;
    `);
    this.operations=new WarehouseItemOperations(db);
  }

  token(id,key) { return createHmac('sha256',this.#secret).update(`${id}:${key.toLowerCase()}`).digest('base64url'); }

  documents(input,{trackItem=true}={}) {
    const files=[readUpload(input?.identity,'identity'),readUpload(input?.proposal,'proposal')].filter(Boolean);
    return {
      fingerprint:files.map(({kind,name,type,data})=>({kind,name,type,hash:hash(data)})),
      validateItems:async items=>{
        for (const item of items) {
          const stock=await this.operations.stock(item.itemId),out=await this.operations.unitsOut(item.itemId);
          const available=Math.max(0,stock.capacity-out);
          if (item.quantity>available) {
            const message=available===0?'Barang sedang tidak tersedia. Muat ulang katalog dan pilih barang lain.':`Jumlah melebihi stok yang tersedia saat ini (${available} unit). Perbarui Keranjang.`;
            throw loanError(409,message,{items:message});
          }
        }
      },
      write:async(id,key)=>{
        if (trackItem) await runStatement(this.db,'INSERT INTO alur_peminjaman_barang VALUES (?,?)',id,hash(this.token(id,key)));
        for (const file of files) await runStatement(this.db,'INSERT INTO dokumen_peminjaman_barang VALUES (?,?,?,?,?)',id,file.kind,file.name,file.type,file.data);
      },
    };
  }

  async status(token) {
    const value=/^[A-Za-z0-9_-]{43}$/.test(token??'')?await getRow(this.db,`SELECT p.kode_peminjaman AS number,p.status,
      EXISTS (SELECT 1 FROM riwayat_peminjaman_barang WHERE id_peminjaman=p.id_peminjaman AND aksi='ready') AS ready,
      (SELECT catatan FROM riwayat_peminjaman_barang WHERE id_peminjaman=p.id_peminjaman AND aksi='reject') AS reason
      FROM alur_peminjaman_barang a JOIN peminjaman p USING (id_peminjaman) WHERE a.tracking_hash=?`,hash(token)):null;
    if (!value) throw loanError(404,'Status pengajuan tidak ditemukan.');
    return {...value,ready:!!value.ready};
  }

  async adminDetails(id) {
    if (!await getRow(this.db,'SELECT 1 FROM alur_peminjaman_barang WHERE id_peminjaman=?',id)) return null;
    const [files,events,requestedItems,inventory,issues,period]=await Promise.all([
      this.listFiles(id),
      getRows(this.db,'SELECT aksi AS action,waktu AS at,catatan AS reason FROM riwayat_peminjaman_barang WHERE id_peminjaman=? ORDER BY waktu,aksi',id),
      this.operations.items(id),
      this.operations.inventorySummary(),
      this.operations.preparationIssues(id),
      getRow(this.db,'SELECT waktu_mulai AS startsAt,waktu_selesai AS endsAt FROM peminjaman WHERE id_peminjaman=?',id),
    ]);
    const inventoryById=new Map(inventory.items.map(item=>[item.itemId,item]));
    const inventoryForRequest=await Promise.all(requestedItems.map(async item=>{
      const stock=inventoryById.get(item.itemId);
      const allocations=period?await this.itemAllocations(item.itemId,period.startsAt,period.endsAt,new Date().toISOString(),id):[];
      const reserved=Math.max(0,...allocations.map(segment=>segment.recordedQuantity));
      return {...stock,requested:item.quantity,availableForPeriod:Math.max(0,(stock?.serviceable??0)-reserved)};
    }));
    return {files,events,inventory:inventoryForRequest,issues};
  }

  listFiles(id) { return getRows(this.db,'SELECT jenis AS kind,nama AS name FROM dokumen_peminjaman_barang WHERE id_peminjaman=? ORDER BY jenis',id); }

  async file(id,kind) {
    const file=await getRow(this.db,'SELECT tipe AS type,isi AS data FROM dokumen_peminjaman_barang WHERE id_peminjaman=? AND jenis=?',id,kind);
    if (!file) throw loanError(404,'Dokumen tidak ditemukan.');
    return file;
  }

  async itemAllocations(itemId,startsAt,endsAt,now,excludeLoanId) {
    const exclude=excludeLoanId?'AND p.id_peminjaman<>?':'';
    const rows=await getRows(this.db,`SELECT p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt,p.status,d.jumlah AS quantity,
      a.id_peminjaman IS NOT NULL AS tracked,COALESCE(v.handed,0) AS handed,COALESCE(v.good+v.damaged+v.missing,0) AS reconciled
      FROM detail_barang d JOIN peminjaman p USING (id_peminjaman)
      LEFT JOIN alur_peminjaman_barang a USING (id_peminjaman) LEFT JOIN progres_barang v USING (id_peminjaman,id_barang)
      WHERE d.id_barang=? AND p.status IN ('disetujui','dipinjam')
        AND p.waktu_mulai<? AND (p.waktu_selesai>? OR (p.status='dipinjam' AND p.waktu_selesai<=?)) ${exclude}`,
      itemId,endsAt,startsAt,now,...(excludeLoanId?[excludeLoanId]:[]));
    const segments=rows.flatMap(row=>{
      const start=instantMillis(row.startsAt),end=instantMillis(row.endsAt);
      if (row.status!=='dipinjam') return [{start,end,quantity:Number(row.quantity)}];
      const heldUntil=row.endsAt<=now?Date.parse(endsAt):end;
      if (!row.tracked) return [{start,end:heldUntil,quantity:Number(row.quantity)}];
      return [{start,end,quantity:Number(row.quantity)-Number(row.handed)},{start,end:heldUntil,quantity:Number(row.handed)-Number(row.reconciled)}];
    }).filter(row=>row.quantity>0);
    return recordedSegments(segments,Date.parse(startsAt),Date.parse(endsAt));
  }

  async itemScheduleDetails(itemId,startsAt,endsAt,now) {
    const loans=await getRows(this.db,`SELECT p.id_peminjaman AS id,p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt,p.status,
      EXISTS (SELECT 1 FROM alur_peminjaman_barang a WHERE a.id_peminjaman=p.id_peminjaman) AS tracked
      FROM detail_barang d JOIN peminjaman p USING (id_peminjaman)
      WHERE d.id_barang=? AND p.status IN ('disetujui','dipinjam')
        AND p.waktu_mulai<? AND (p.waktu_selesai>? OR (p.status='dipinjam' AND p.waktu_selesai<=?))
      ORDER BY p.waktu_mulai,p.id_peminjaman`,itemId,endsAt,startsAt,now);
    const result=[];
    for (const loan of loans) {
      const items=(await this.operations.items(Number(loan.id))).map(item=>({itemId:item.itemId,name:item.name,unit:item.unit,
        quantity:loan.status==='dipinjam'&&loan.tracked?Math.max(0,item.handed-item.good-item.damaged-item.missing):item.quantity})).filter(item=>item.quantity>0);
      if (items.some(item=>item.itemId===itemId)) result.push({reference:this.token(Number(loan.id),'schedule'),startsAt:loan.startsAt,endsAt:loan.endsAt,status:loan.status,items});
    }
    return result;
  }

  async #assertBorrowerReady(id) {
    const borrower=await getRow(this.db,'SELECT jenis_peminjam AS type FROM pengajuan_peminjam_barang WHERE id_peminjaman=?',id);
    if (!borrower||!['student','staff'].includes(borrower.type)) throw loanError(409,'Jenis peminjam tidak valid. Pengajuan barang umum tidak dapat disetujui.');
    const details=await getRow(this.db,'SELECT identitas_peminjam AS identifier,unit_peminjam AS unit FROM informasi_pengajuan WHERE id_peminjaman=?',id);
    if (!details||typeof details.identifier!=='string'||!details.identifier.trim()||typeof details.unit!=='string'||!details.unit.trim()) throw loanError(409,'Nomor identitas atau afiliasi peminjam belum lengkap.');
    const storedFiles=new Map((await getRows(this.db,'SELECT jenis AS kind,nama AS name,tipe AS type,isi AS data FROM dokumen_peminjaman_barang WHERE id_peminjaman=?',id)).map(file=>[file.kind,file]));
    const validFile=(file,types)=>{
      if (!file||typeof file.name!=='string'||!file.name.trim()||!types.includes(file.type)) return false;
      const data=Buffer.from(file.data);
      return data.length>0&&data.length<=maxDocumentBytes&&!!signature[file.type]?.(data);
    };
    if (!validFile(storedFiles.get('identity'),['image/jpeg','image/png','image/webp'])||!validFile(storedFiles.get('proposal'),['application/pdf'])) throw loanError(409,'Bukti identitas atau proposal tidak lengkap atau formatnya tidak valid.');
  }

  async change(id,action,actor,input,assertAuthorized) {
    const {from,to}=transitions[action];
    let reason=action==='reject'&&typeof input.reason==='string'?input.reason.trim():'';
    if (action==='reject'&&(!reason||reason.length>300||/[\p{Cc}]/u.test(reason))) throw loanError(400,'Isi alasan penolakan dalam satu baris, maksimal 300 karakter.');
    return inTransaction(this.db,async()=>{
      await assertAuthorized();
      const loan=await getRow(this.db,`SELECT p.status,p.kode_peminjaman AS number,p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt
        FROM peminjaman p JOIN alur_peminjaman_barang a USING (id_peminjaman) WHERE p.id_peminjaman=?${isPostgres(this.db)?' FOR UPDATE':''}`,id);
      if (!loan) throw loanError(404,'Pengajuan barang tidak ditemukan.');
      if(action==='reject') {
        if(input.reasonType==='inventory') {
          const reportIds=Array.isArray(input.reportIds)?[...new Set(input.reportIds.filter(value=>typeof value==='string'))]:[];
          const details=await this.adminDetails(id),sources=(details?.inventory??[]).filter(item=>item.report&&reportIds.includes(item.report.id)&&
            (item.damaged>0||item.missing>0||item.available<item.requested));
          if(!sources.length||sources.length!==reportIds.length) throw loanError(409,'Dasar penolakan kondisi harus merujuk laporan Gudang terbaru yang menunjukkan unit rusak, belum ditemukan, atau jumlah layak tidak mencukupi.');
          reason=`${reason} (Laporan Gudang: ${sources.map(item=>`${item.name}, ref. ${item.report.id}: ${item.serviceable} layak, ${item.damaged} rusak, ${item.missing} belum ditemukan; diperiksa ${item.report.at} oleh ${item.report.staffName}`).join('; ')})`;
        } else {
          if(input.reasonType!==undefined&&input.reasonType!=='other') throw loanError(400,'Pilih dasar penolakan yang tersedia.');
          if(/rusak|kerusak|hilang|belum ditemukan|stok.{0,24}(kurang|habis|tidak tersedia|tidak cukup|tidak mencukupi)|jumlah.{0,24}tidak mencukupi/i.test(reason)) {
            throw loanError(409,'Alasan kondisi atau jumlah barang harus merujuk laporan fisik terbaru dari Petugas Gudang.');
          }
        }
      }
      const event=await getRow(this.db,'SELECT 1 FROM riwayat_peminjaman_barang WHERE id_peminjaman=? AND aksi=?',id,action);
      if (event) {
        if (action==='reject'&&((await this.adminDetails(id)).events.find(entry=>entry.action==='reject')?.reason!==reason)) throw loanError(409,'Penolakan sudah tercatat dengan alasan lain.');
        return {status:loan.status};
      }
      if (loan.status!==from) throw loanError(409,'Status pengajuan sudah berubah. Muat ulang pengajuan.');
      const now=new Date().toISOString();
      if (action==='approve') {
        if (now>=loan.endsAt) throw loanError(409,'Periode pengajuan sudah berakhir.');
        await this.#assertBorrowerReady(id);
        const items=await this.operations.items(id);
        if (isPostgres(this.db)) for (const item of [...items].sort((a,b)=>a.itemId-b.itemId)) await getRow(this.db,'SELECT id_barang FROM barang WHERE id_barang=? FOR UPDATE',item.itemId);
        for (const item of items) {
          const stock=await this.operations.stock(item.itemId);
          if (!stock.report) throw loanError(409,`Persetujuan menunggu pemeriksaan fisik Gudang untuk ${item.name}.`);
          const allocations=await this.itemAllocations(item.itemId,loan.startsAt,loan.endsAt,now);
          const reserved=Math.max(0,...allocations.map(segment=>segment.recordedQuantity));
          if (item.quantity>stock.capacity-reserved) throw loanError(409,`Stok ${item.name} tidak mencukupi untuk langkah ini.`);
        }
      }
      await runStatement(this.db,'INSERT INTO riwayat_peminjaman_barang VALUES (?,?,?,?,?)',id,action,actor,now,reason||null);
      await runStatement(this.db,'UPDATE peminjaman SET status=?,id_admin=? WHERE id_peminjaman=?',to,actor,id);
      if (action==='approve') await notifyRole(this.db,'petugas',id,`Peminjaman barang disetujui: ${loan.number} telah disetujui Admin dan siap diproses Petugas Gudang.`,now);
      return {status:to};
    });
  }

  async resolvePreparationIssue(id,issueId,actor,input,assertAuthorized) {
    const outcome=input.outcome,note=typeof input.note==='string'?input.note.trim():'';
    if(!['lanjut','dibatalkan'].includes(outcome)||!note||note.length>300||/[\p{Cc}]/u.test(note))throw loanError(400,'Pilih tindak lanjut dan isi catatan untuk peminjam.');
    return inTransaction(this.db,async()=>{
      await assertAuthorized();
      const loan=await getRow(this.db,`SELECT p.status,p.kode_peminjaman AS number,p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt FROM peminjaman p
        JOIN alur_peminjaman_barang a USING(id_peminjaman) WHERE p.id_peminjaman=?${isPostgres(this.db)?' FOR UPDATE':''}`,id);
      if(!loan)throw loanError(404,'Pengajuan barang tidak ditemukan.');
      const issue=await getRow(this.db,`SELECT status FROM kendala_persiapan_barang WHERE id_kendala=? AND id_peminjaman=?${isPostgres(this.db)?' FOR UPDATE':''}`,issueId,id);
      if(!issue)throw loanError(404,'Laporan kendala persiapan tidak ditemukan.');
      if(issue.status!=='menunggu_admin')throw loanError(409,'Kendala ini sudah ditindaklanjuti Admin.');
      if(loan.status!=='disetujui')throw loanError(409,'Status pengajuan berubah. Muat ulang detail.');
      const now=new Date().toISOString();
      await runStatement(this.db,`UPDATE kendala_persiapan_barang SET status='ditindaklanjuti',id_admin=?,waktu_admin=?,hasil=?,catatan_admin=? WHERE id_kendala=?`,actor,now,outcome,note,issueId);
      if(outcome==='dibatalkan')await runStatement(this.db,"UPDATE peminjaman SET status='dibatalkan',id_admin=? WHERE id_peminjaman=?",actor,id);
      else {
        const items=await this.operations.items(id);
        for(const item of items) {
          const stock=await this.operations.stock(item.itemId);
          const allocations=await this.itemAllocations(item.itemId,loan.startsAt,loan.endsAt,now,id);
          const reserved=Math.max(0,...allocations.map(segment=>segment.recordedQuantity));
          if(item.quantity>stock.capacity-reserved)throw loanError(409,`Stok layak untuk ${item.name} belum cukup. Minta Gudang memperbarui pemeriksaan fisik setelah stok tersedia, lalu tindak lanjuti kembali atau batalkan pengajuan.`);
        }
      }
      await notifyRole(this.db,'petugas',id,`Kendala persiapan barang: ${loan.number} ditindaklanjuti Admin dengan hasil ${outcome==='lanjut'?'lanjut setelah stok layak dipastikan':'pengajuan dibatalkan'}.`,now);
      return {status:outcome==='dibatalkan'?'dibatalkan':loan.status};
    });
  }

  async queue(offset,limit,stage,search='',status='all') {
    if (!Object.hasOwn(warehouseStages,stage)) throw loanError(400,'Tahap logistik tidak dikenal.');
    const term=typeof search==='string'?search.trim():'';
    const statuses=['menunggu','disetujui','dipinjam','selesai','ditolak','dibatalkan'];
    if (term.length>80||/[\p{Cc}]/u.test(term)||!['all',...statuses].includes(status)) throw loanError(400,'Filter antrean tidak valid.');
    const asOf=new Date().toISOString(),conditions=[],values=[];
    if (term) {const pattern=`%${term.replace(/[\\%_]/g,'\\$&')}%`;conditions.push(`AND (p.kode_peminjaman LIKE ? ESCAPE '\' OR g.nama LIKE ? ESCAPE '\' OR EXISTS (SELECT 1 FROM detail_barang d JOIN barang b USING (id_barang) WHERE d.id_peminjaman=p.id_peminjaman AND (b.nama_barang LIKE ? ESCAPE '\' OR b.kode_barang LIKE ? ESCAPE '\'))`);values.push(pattern,pattern,pattern,pattern);}
    if (status!=='all') {conditions.push('AND p.status=?');values.push(status);}
    const where=`WHERE 1=1 ${warehouseStages[stage]} ${conditions.join(' ')}`;
    const totalRow=await getRow(this.db,`SELECT COUNT(*) AS total FROM alur_peminjaman_barang a JOIN peminjaman p USING (id_peminjaman) JOIN pengajuan_publik g USING (id_peminjaman) ${where}`,...values);
    const loans=await getRows(this.db,`SELECT p.id_peminjaman AS id,p.kode_peminjaman AS number,p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt,p.status,g.nama AS borrowerName,
      (SELECT COALESCE(MAX(id_operasi),0) FROM operasi_barang WHERE id_peminjaman=p.id_peminjaman) AS version,
      EXISTS (SELECT 1 FROM riwayat_peminjaman_barang WHERE id_peminjaman=p.id_peminjaman AND aksi='ready') AS ready,
      EXISTS (SELECT 1 FROM kendala_persiapan_barang WHERE id_peminjaman=p.id_peminjaman AND status='menunggu_admin') AS hasOpenIssue
      FROM alur_peminjaman_barang a JOIN peminjaman p USING (id_peminjaman) JOIN pengajuan_publik g USING (id_peminjaman)
      ${where} ORDER BY CASE p.status WHEN 'dipinjam' THEN 0 WHEN 'disetujui' THEN 1 WHEN 'menunggu' THEN 2 ELSE 3 END,p.id_peminjaman DESC LIMIT ? OFFSET ?`,...values,limit+1,offset);
    let summary;
    if (stage==='dashboard') {
      const row=await getRow(this.db,`SELECT
        COUNT(DISTINCT CASE WHEN p.status='disetujui' AND NOT EXISTS (SELECT 1 FROM riwayat_peminjaman_barang h WHERE h.id_peminjaman=p.id_peminjaman AND h.aksi='ready') THEN p.id_peminjaman END) AS needsPreparation,
        COUNT(DISTINCT CASE WHEN EXISTS (SELECT 1 FROM progres_barang v WHERE v.id_peminjaman=p.id_peminjaman AND v.prepared>v.handed) THEN p.id_peminjaman END) AS readyPickup,
        COUNT(DISTINCT CASE WHEN p.status='dipinjam' AND p.waktu_selesai>=? AND EXISTS (SELECT 1 FROM progres_barang v WHERE v.id_peminjaman=p.id_peminjaman AND v.handed>v.good+v.damaged+v.missing) THEN p.id_peminjaman END) AS borrowed,
        COUNT(DISTINCT CASE WHEN p.status='dipinjam' AND p.waktu_selesai<? AND EXISTS (SELECT 1 FROM progres_barang v WHERE v.id_peminjaman=p.id_peminjaman AND v.handed>v.good+v.damaged+v.missing) THEN p.id_peminjaman END) AS overdue
        FROM alur_peminjaman_barang a JOIN peminjaman p USING (id_peminjaman)`,asOf,asOf);
      summary={needsPreparation:Number(row.needsPreparation),readyPickup:Number(row.readyPickup),borrowed:Number(row.borrowed),overdue:Number(row.overdue)};
    }
    const page=loans.slice(0,limit);
    const enriched=await Promise.all(page.map(async loan=>({
      ...loan,id:Number(loan.id),version:Number(loan.version),ready:!!loan.ready,
      hasOpenIssue:!!loan.hasOpenIssue,items:await this.operations.items(Number(loan.id)),history:await this.operations.history(Number(loan.id)),
      issues:await this.operations.preparationIssues(Number(loan.id)),
    })));
    return {asOf,total:Number(totalRow.total),...(summary?{summary}:{}),conditionTracking:true,hasMore:loans.length>limit,loans:enriched};
  }
}
