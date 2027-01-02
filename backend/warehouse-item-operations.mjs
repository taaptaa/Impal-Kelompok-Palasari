import { createHash,randomUUID } from 'node:crypto';
import { loanError } from './loans.mjs';
import { notifyRole } from './notifications.mjs';
import { getRow,getRows,inTransaction,isPostgres,runStatement } from './db.mjs';

export class WarehouseItemOperations {
  constructor(db) {
    this.db=db;
    if (!isPostgres(db)) db.exec(`
      CREATE TABLE operasi_barang (id_operasi INTEGER PRIMARY KEY,id_peminjaman INTEGER NOT NULL REFERENCES alur_peminjaman_barang(id_peminjaman),tipe TEXT NOT NULL CHECK(tipe IN ('ready','pickup','return','loss')),id_petugas INTEGER NOT NULL REFERENCES pengguna(id_pengguna),waktu TEXT NOT NULL,request_key TEXT NOT NULL UNIQUE,request_hash TEXT NOT NULL) STRICT;
      CREATE INDEX operasi_barang_pinjaman ON operasi_barang(id_peminjaman,tipe);
      CREATE TABLE rincian_operasi_barang (id_operasi INTEGER NOT NULL REFERENCES operasi_barang(id_operasi),id_barang INTEGER NOT NULL REFERENCES barang(id_barang),jumlah INTEGER NOT NULL CHECK(jumlah>=0),rusak INTEGER NOT NULL CHECK(rusak>=0),catatan TEXT NOT NULL,PRIMARY KEY(id_operasi,id_barang),CHECK(jumlah+rusak>0)) STRICT;
      CREATE INDEX rincian_operasi_barang_item ON rincian_operasi_barang(id_barang);
      CREATE VIEW progres_barang AS SELECT o.id_peminjaman,d.id_barang,
        SUM(CASE WHEN o.tipe='ready' THEN d.jumlah ELSE 0 END) AS prepared,
        SUM(CASE WHEN o.tipe='pickup' THEN d.jumlah ELSE 0 END) AS handed,
        SUM(CASE WHEN o.tipe='return' THEN d.jumlah ELSE 0 END) AS good,
        SUM(CASE WHEN o.tipe='return' THEN d.rusak ELSE 0 END) AS damaged,
        SUM(CASE WHEN o.tipe='loss' THEN d.jumlah ELSE 0 END) AS missing
        FROM operasi_barang o JOIN rincian_operasi_barang d USING(id_operasi) GROUP BY o.id_peminjaman,d.id_barang;
    `);
    this.schemaReady=isPostgres(db)?Promise.resolve():db.exec(`
      CREATE TABLE IF NOT EXISTS pemeriksaan_fisik_barang (
        id_pemeriksaan TEXT PRIMARY KEY,
        id_barang INTEGER NOT NULL REFERENCES barang(id_barang),
        id_petugas INTEGER NOT NULL REFERENCES pengguna(id_pengguna),
        waktu TEXT NOT NULL,
        jumlah_layak INTEGER NOT NULL CHECK (jumlah_layak>=0),
        jumlah_rusak INTEGER NOT NULL CHECK (jumlah_rusak>=0),
        jumlah_tidak_ditemukan INTEGER NOT NULL CHECK (jumlah_tidak_ditemukan>=0),
        jumlah_dipinjam INTEGER NOT NULL CHECK (jumlah_dipinjam>=0),
        catatan TEXT NOT NULL,
        request_key TEXT NOT NULL UNIQUE,
        request_hash TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS pemeriksaan_fisik_barang_latest ON pemeriksaan_fisik_barang(id_barang,waktu DESC);
      CREATE TABLE IF NOT EXISTS kendala_persiapan_barang (
        id_kendala TEXT PRIMARY KEY,
        id_peminjaman INTEGER NOT NULL REFERENCES alur_peminjaman_barang(id_peminjaman),
        id_petugas INTEGER NOT NULL REFERENCES pengguna(id_pengguna),
        waktu TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('menunggu_admin','ditindaklanjuti')),
        id_admin INTEGER REFERENCES pengguna(id_pengguna),
        waktu_admin TEXT,
        hasil TEXT CHECK (hasil IS NULL OR hasil IN ('lanjut','dibatalkan')),
        catatan_admin TEXT,
        request_key TEXT NOT NULL UNIQUE,
        request_hash TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS kendala_persiapan_barang_loan ON kendala_persiapan_barang(id_peminjaman,waktu DESC);
      CREATE TABLE IF NOT EXISTS rincian_kendala_persiapan_barang (
        id_kendala TEXT NOT NULL REFERENCES kendala_persiapan_barang(id_kendala),
        id_barang INTEGER NOT NULL REFERENCES barang(id_barang),
        jumlah_diminta INTEGER NOT NULL CHECK (jumlah_diminta>0),
        jumlah_layak INTEGER NOT NULL CHECK (jumlah_layak>=0),
        jumlah_rusak INTEGER NOT NULL CHECK (jumlah_rusak>=0),
        catatan TEXT NOT NULL,
        PRIMARY KEY (id_kendala,id_barang),
        CHECK (jumlah_layak+jumlah_rusak<=jumlah_diminta)
      );
    `);
  }

  async items(id) {
    await this.schemaReady;
    return (await getRows(this.db,`SELECT d.id_barang AS itemId,b.nama_barang AS name,b.satuan AS unit,d.jumlah AS quantity,
      COALESCE(v.prepared,0) AS prepared,COALESCE(v.handed,0) AS handed,COALESCE(v.good,0) AS good,
      COALESCE(v.damaged,0) AS damaged,COALESCE(v.missing,0) AS missing
      FROM detail_barang d JOIN barang b USING (id_barang) LEFT JOIN progres_barang v USING (id_peminjaman,id_barang)
      WHERE d.id_peminjaman=? ORDER BY d.id_barang`,id)).map(item=>Object.fromEntries(Object.entries(item).map(([key,value])=>[key,typeof value==='number'?value:Number.isFinite(Number(value))?Number(value):value])));
  }

  async history(id) {
    await this.schemaReady;
    const events=await getRows(this.db,`SELECT o.id_operasi AS id,o.tipe AS action,u.nama AS actor,o.waktu AS at
      FROM operasi_barang o JOIN pengguna u ON o.id_petugas=u.id_pengguna WHERE o.id_peminjaman=? ORDER BY o.id_operasi DESC`,id);
    return Promise.all(events.map(async event=>({...event,items:await getRows(this.db,`SELECT b.nama_barang AS name,d.jumlah AS quantity,d.rusak AS damaged,d.catatan AS note
      FROM rincian_operasi_barang d JOIN barang b USING (id_barang) WHERE id_operasi=? ORDER BY id_barang`,event.id)})));
  }

  async stock(itemId) {
    await this.schemaReady;
    const row=await getRow(this.db,`SELECT b.stok_total AS total,COALESCE(SUM(v.damaged),0) AS damaged,COALESCE(SUM(v.missing),0) AS missing
      FROM barang b LEFT JOIN progres_barang v USING (id_barang) WHERE b.id_barang=? GROUP BY b.id_barang`,itemId);
    if (!row) return {capacity:0,stockTotal:0};
    const total=Number(row.total),borrowed=await this.unitsOut(itemId);
    const report=await getRow(this.db,`SELECT id_pemeriksaan AS id,waktu AS at,id_petugas AS staffId,jumlah_layak AS good,
      jumlah_rusak AS damaged,jumlah_tidak_ditemukan AS missing,jumlah_dipinjam AS borrowed,catatan AS note
      FROM pemeriksaan_fisik_barang WHERE id_barang=? ORDER BY waktu DESC,id_pemeriksaan DESC LIMIT 1`,itemId);
    if (!report) {
      const issues=await getRow(this.db,`SELECT COALESCE(SUM(d.jumlah_rusak),0) AS damaged,
          COALESCE(SUM(d.jumlah_diminta-d.jumlah_layak-d.jumlah_rusak),0) AS missing
        FROM rincian_kendala_persiapan_barang d JOIN kendala_persiapan_barang k USING (id_kendala)
        WHERE d.id_barang=?`,itemId);
      const damaged=Number(row.damaged||0)+Number(issues?.damaged||0),missing=Number(row.missing||0)+Number(issues?.missing||0);
      return {capacity:Math.max(0,total-damaged-missing),stockTotal:total,borrowed,damaged,missing,available:Math.max(0,total-damaged-missing-borrowed),report:null};
    }
    const changes=await this.conditionChangesSince(itemId,report.at);
    const serviceable=Math.max(0,Number(report.good)+Number(report.borrowed)-changes.damaged-changes.missing);
    return {
      capacity:serviceable,stockTotal:total,borrowed,
      damaged:Math.max(0,Number(report.damaged)+changes.damaged),
      missing:Math.max(0,Number(report.missing)+changes.missing),
      available:Math.max(0,serviceable-borrowed),
      report:{...report,staffId:Number(report.staffId),good:Number(report.good),damaged:Number(report.damaged)+changes.damaged,
        missing:Number(report.missing)+changes.missing,borrowed:Number(report.borrowed),note:report.note||''},
    };
  }

  async inventorySummary() {
    await this.schemaReady;
    const rows=await getRows(this.db,`SELECT b.id_barang AS itemId,b.kode_barang AS code,b.nama_barang AS name,b.satuan AS unit,
      b.stok_total AS stockTotal
      FROM barang b WHERE b.jenis='portabel' ORDER BY lower(b.nama_barang),b.kode_barang`);
    const items=await Promise.all(rows.map(async row=>{
      const stock=await this.stock(Number(row.itemId)),borrowed=stock.borrowed??await this.unitsOut(Number(row.itemId));
      const serviceable=stock.capacity,missing=stock.missing??0,damaged=stock.damaged??Math.max(0,Number(row.stockTotal)-serviceable-missing);
      const verifier=stock.report?await getRow(this.db,'SELECT nama AS name FROM pengguna WHERE id_pengguna=?',stock.report.staffId):null;
      return {...row,stockTotal:Number(row.stockTotal),damaged,missing,borrowed,serviceable,available:Math.max(0,serviceable-borrowed),
        verification:stock.report?'checked':'ledger_only',report:stock.report?{...stock.report,staffName:verifier?.name??'Petugas Gudang'}:null};
    }));
    return {verification:'warehouse_records',asOf:new Date().toISOString(),items};
  }

  async conditionChangesSince(itemId,at) {
    const operations=await getRow(this.db,`SELECT
      COALESCE(SUM(CASE WHEN o.tipe='return' THEN d.rusak ELSE 0 END),0) AS damaged,
      COALESCE(SUM(CASE WHEN o.tipe='loss' THEN d.jumlah ELSE 0 END),0) AS missing
      FROM operasi_barang o JOIN rincian_operasi_barang d USING (id_operasi)
      WHERE d.id_barang=? AND o.waktu>?`,itemId,at);
    const issues=await getRow(this.db,`SELECT COALESCE(SUM(d.jumlah_rusak),0) AS damaged,
        COALESCE(SUM(d.jumlah_diminta-d.jumlah_layak-d.jumlah_rusak),0) AS missing
      FROM rincian_kendala_persiapan_barang d JOIN kendala_persiapan_barang k USING (id_kendala)
      WHERE d.id_barang=? AND k.waktu>?`,itemId,at);
    return {damaged:Number(operations?.damaged||0)+Number(issues?.damaged||0),missing:Number(operations?.missing||0)+Number(issues?.missing||0)};
  }

  async recordInventoryCheck(itemId,actor,input,assertAuthorized) {
    await this.schemaReady;
    const requestKey=typeof input.requestKey==='string'?input.requestKey.toLowerCase():'';
    const good=input.good,damaged=input.damaged,note=typeof input.note==='string'?input.note.trim():'';
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(requestKey)||
      !Number.isSafeInteger(itemId)||itemId<1||!Number.isSafeInteger(good)||good<0||!Number.isSafeInteger(damaged)||damaged<0||note.length>200) {
      throw loanError(400,'Periksa jumlah dan catatan pemeriksaan inventaris.');
    }
    const fingerprint=createHash('sha256').update(JSON.stringify({itemId,actor,good,damaged,note})).digest('hex');
    return inTransaction(this.db,async()=>{
      await assertAuthorized();
      const item=await getRow(this.db,`SELECT stok_total AS total FROM barang WHERE id_barang=? AND jenis='portabel'${isPostgres(this.db)?' FOR UPDATE':''}`,itemId);
      if (!item) throw loanError(404,'Barang inventaris tidak ditemukan.');
      const prior=await getRow(this.db,'SELECT request_hash AS hash FROM pemeriksaan_fisik_barang WHERE request_key=?',requestKey);
      if (prior) {
        if(prior.hash!==fingerprint)throw loanError(409,'Kunci pemeriksaan sudah dipakai untuk data lain.');
        return this.stock(itemId);
      }
      const borrowed=await this.unitsOut(itemId),expected=Math.max(0,Number(item.total)-borrowed);
      if (good+damaged>expected) throw loanError(409,`Jumlah layak dan rusak melebihi ${expected} unit yang perlu diperiksa.`);
      const missing=expected-good-damaged;
      if ((damaged>0||missing>0)&&!note) throw loanError(400,'Isi catatan untuk unit rusak atau belum ditemukan.');
      const now=new Date().toISOString();
      await runStatement(this.db,`INSERT INTO pemeriksaan_fisik_barang
        (id_pemeriksaan,id_barang,id_petugas,waktu,jumlah_layak,jumlah_rusak,jumlah_tidak_ditemukan,jumlah_dipinjam,catatan,request_key,request_hash)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)`,randomUUID(),itemId,actor,now,good,damaged,missing,borrowed,note,requestKey,fingerprint);
      return this.stock(itemId);
    });
  }

  async recordPreparationIssue(id,actor,input,assertAuthorized) {
    await this.schemaReady;
    const requestKey=typeof input.requestKey==='string'?input.requestKey.toLowerCase():'';
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[0-9a-f]{12}$/.test(requestKey)||
      !Array.isArray(input.items)||!input.items.length||input.items.length>100) throw loanError(400,'Rincian kendala persiapan belum lengkap.');
    const rows=input.items.map(item=>({itemId:item?.itemId,good:item?.good,damaged:item?.damaged,note:typeof item?.note==='string'?item.note.trim():''}))
      .sort((left,right)=>left.itemId-right.itemId);
    if (rows.some(row=>!Number.isSafeInteger(row.itemId)||row.itemId<1||!Number.isSafeInteger(row.good)||row.good<0||!Number.isSafeInteger(row.damaged)||row.damaged<0||row.note.length>200)) {
      throw loanError(400,'Periksa jumlah layak, rusak, dan catatan kendala.');
    }
    if (new Set(rows.map(row=>row.itemId)).size!==rows.length) throw loanError(400,'Satu barang hanya boleh dicatat sekali per laporan.');
    const fingerprint=createHash('sha256').update(JSON.stringify({id,actor,rows})).digest('hex');
    return inTransaction(this.db,async()=>{
      await assertAuthorized();
      const loan=await getRow(this.db,`SELECT p.status,p.kode_peminjaman AS number FROM peminjaman p
        JOIN alur_peminjaman_barang a USING (id_peminjaman) WHERE p.id_peminjaman=?${isPostgres(this.db)?' FOR UPDATE':''}`,id);
      if (!loan) throw loanError(404,'Pengajuan barang tidak ditemukan.');
      const prior=await getRow(this.db,'SELECT id_kendala AS id,request_hash AS hash FROM kendala_persiapan_barang WHERE request_key=?',requestKey);
      if (prior) {
        if(prior.hash!==fingerprint)throw loanError(409,'Kunci laporan sudah dipakai untuk data lain.');
        return this.preparationIssues(id);
      }
      if(loan.status!=='disetujui')throw loanError(409,'Kendala persiapan hanya dapat dicatat untuk pengajuan yang disetujui.');
      if(await getRow(this.db,"SELECT 1 FROM operasi_barang WHERE id_peminjaman=? AND tipe='pickup'",id))throw loanError(409,'Kendala persiapan hanya dapat dicatat sebelum serah terima dimulai.');
      if(await getRow(this.db,"SELECT 1 FROM kendala_persiapan_barang WHERE id_peminjaman=? AND status='menunggu_admin'",id))throw loanError(409,'Kendala sebelumnya masih menunggu tindak lanjut Admin.');
      const requested=await this.items(id),byId=new Map(requested.map(item=>[item.itemId,item]));
      if(rows.length!==requested.length||rows.some(row=>!byId.has(row.itemId)))throw loanError(400,'Laporan harus mencakup seluruh barang dalam pengajuan.');
      if(!rows.some(row=>row.good+row.damaged<byId.get(row.itemId).quantity))throw loanError(400,'Semua unit layak disiapkan. Gunakan tindakan Tandai Siap Diambil.');
      for(const row of rows) {
        const quantity=byId.get(row.itemId).quantity;
        if(row.good+row.damaged>quantity)throw loanError(400,`Jumlah ${byId.get(row.itemId).name} melebihi jumlah yang diajukan.`);
        if((row.good+row.damaged<quantity||row.damaged>0)&&!row.note)throw loanError(400,`Isi catatan kendala untuk ${byId.get(row.itemId).name}.`);
      }
      const issueId=randomUUID(),now=new Date().toISOString();
      await runStatement(this.db,`INSERT INTO kendala_persiapan_barang
        (id_kendala,id_peminjaman,id_petugas,waktu,status,request_key,request_hash) VALUES (?,?,?,?,'menunggu_admin',?,?)`,issueId,id,actor,now,requestKey,fingerprint);
      for(const row of rows)await runStatement(this.db,`INSERT INTO rincian_kendala_persiapan_barang
        (id_kendala,id_barang,jumlah_diminta,jumlah_layak,jumlah_rusak,catatan) VALUES (?,?,?,?,?,?)`,issueId,row.itemId,byId.get(row.itemId).quantity,row.good,row.damaged,row.note);
      await notifyRole(this.db,'admin',id,`Kendala persiapan barang: ${loan.number} menunggu tindak lanjut Admin.`,now);
      return this.preparationIssues(id);
    });
  }

  async preparationIssues(id) {
    await this.schemaReady;
    const issues=await getRows(this.db,`SELECT k.id_kendala AS id,k.waktu AS at,k.status,k.hasil AS outcome,k.catatan_admin AS resolution,
      k.waktu_admin AS resolvedAt,u.nama AS actor,a.nama AS adminActor
      FROM kendala_persiapan_barang k JOIN pengguna u ON u.id_pengguna=k.id_petugas
      LEFT JOIN pengguna a ON a.id_pengguna=k.id_admin WHERE k.id_peminjaman=? ORDER BY k.waktu`,id);
    return Promise.all(issues.map(async issue=>({...issue,items:await getRows(this.db,`SELECT d.id_barang AS itemId,b.nama_barang AS name,b.satuan AS unit,
      d.jumlah_diminta AS requested,d.jumlah_layak AS good,d.jumlah_rusak AS damaged,
      d.jumlah_diminta-d.jumlah_layak-d.jumlah_rusak AS shortfall,d.catatan AS note
      FROM rincian_kendala_persiapan_barang d JOIN barang b USING(id_barang) WHERE d.id_kendala=? ORDER BY d.id_barang`,issue.id)})));
  }

  async unitsOut(itemId) {
    await this.schemaReady;
    const row=await getRow(this.db,`SELECT COALESCE(SUM(CASE WHEN a.id_peminjaman IS NULL THEN d.jumlah ELSE COALESCE(v.handed-v.good-v.damaged-v.missing,0) END),0) AS used
      FROM detail_barang d JOIN peminjaman p USING (id_peminjaman)
      LEFT JOIN alur_peminjaman_barang a USING (id_peminjaman) LEFT JOIN progres_barang v USING (id_peminjaman,id_barang)
      WHERE d.id_barang=? AND p.status='dipinjam'`,itemId);
    return Number(row?.used||0);
  }

  async record(id,action,actor,input,assertAuthorized) {
    await this.schemaReady;
    const requestKey=typeof input.requestKey==='string'?input.requestKey.toLowerCase():'';
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(requestKey)||!Number.isSafeInteger(input.version)||input.version<0||!Array.isArray(input.items)||!input.items.length||input.items.length>100) throw loanError(400,'Data operasi barang tidak lengkap.');
    const rows=input.items.map(item=>{
      const itemId=item?.itemId,quantity=item?.quantity,damaged=item?.damaged??0,note=typeof item?.note==='string'?item.note.trim():'';
      if (![itemId,quantity,damaged].every(Number.isSafeInteger)||itemId<1||quantity<0||damaged<0||(action!=='return'&&damaged!==0)||quantity+damaged<1||note.length>200||((action==='loss'||damaged>0)&&!note)) throw loanError(400,'Periksa jumlah barang dan isi keterangan untuk barang rusak atau hilang.');
      return {itemId,quantity,damaged,note};
    }).sort((left,right)=>left.itemId-right.itemId);
    if (new Set(rows.map(row=>row.itemId)).size!==rows.length) throw loanError(400,'Satu jenis barang hanya boleh dicatat sekali per tindakan.');
    const verified=input.verified===true,fingerprint=createHash('sha256').update(JSON.stringify({id,action,actor,rows,verified,version:input.version})).digest('hex');

    return inTransaction(this.db,async()=>{
      await assertAuthorized();
      const loan=await getRow(this.db,`SELECT p.status,p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt FROM peminjaman p
        JOIN alur_peminjaman_barang a USING (id_peminjaman) WHERE p.id_peminjaman=?${isPostgres(this.db)?' FOR UPDATE':''}`,id);
      if (!loan) throw loanError(404,'Pengajuan barang tidak ditemukan.');
      if(['ready','pickup'].includes(action)&&await getRow(this.db,"SELECT 1 FROM kendala_persiapan_barang WHERE id_peminjaman=? AND status='menunggu_admin'",id)) {
        throw loanError(409,'Tindakan Gudang ditahan sampai Admin menindaklanjuti laporan kendala.');
      }
      const prior=await getRow(this.db,'SELECT request_hash AS hash FROM operasi_barang WHERE request_key=?',requestKey);
      if (prior) {if (prior.hash!==fingerprint) throw loanError(409,'Tindakan ini sudah dipakai untuk data lain.');return {status:loan.status};}
      if (isPostgres(this.db)) for (const row of rows) await getRow(this.db,'SELECT id_barang FROM barang WHERE id_barang=? FOR UPDATE',row.itemId);
      const versionRow=await getRow(this.db,'SELECT COALESCE(MAX(id_operasi),0) AS version FROM operasi_barang WHERE id_peminjaman=?',id);
      if (Number(versionRow.version)!==input.version) throw loanError(409,'Data pengajuan berubah. Muat ulang sebelum mencatat tindakan.');
      const now=new Date().toISOString(),items=await this.items(id);
      await this.validateAction(action,loan,items,rows,verified,now);

      let operationId;
      if (isPostgres(this.db)) {
        const inserted=await getRow(this.db,`INSERT INTO operasi_barang(id_peminjaman,tipe,id_petugas,waktu,request_key,request_hash)
          VALUES (?,?,?,?,?,?) RETURNING id_operasi`,id,action,actor,now,requestKey,fingerprint);
        operationId=Number(inserted.id_operasi);
      } else {
        const inserted=await runStatement(this.db,`INSERT INTO operasi_barang(id_peminjaman,tipe,id_petugas,waktu,request_key,request_hash) VALUES (?,?,?,?,?,?)`,id,action,actor,now,requestKey,fingerprint);
        operationId=Number(inserted.lastInsertRowid);
      }
      for (const row of rows) await runStatement(this.db,'INSERT INTO rincian_operasi_barang VALUES (?,?,?,?,?)',operationId,row.itemId,row.quantity,row.damaged,row.note);
      if (action==='ready'||action==='pickup') await runStatement(this.db,'INSERT INTO riwayat_peminjaman_barang VALUES (?,?,?,?,NULL) ON CONFLICT DO NOTHING',id,action,actor,now);
      let status=loan.status;
      if (action==='pickup') status='dipinjam';
      if (action==='return'&&(await this.items(id)).every(item=>item.good===item.quantity)) {await this.complete(id,actor,now);status='selesai';}
      if (status!==loan.status) await runStatement(this.db,'UPDATE peminjaman SET status=? WHERE id_peminjaman=?',status,id);
      return {status};
    });
  }

  async validateAction(action,loan,items,rows,verified,now) {
    if (action==='ready'&&(loan.status!=='disetujui'||items.some(item=>item.prepared>0)||!verified||rows.length!==items.length||now>=loan.endsAt)) throw loanError(409,'Petugas harus memeriksa seluruh barang yang disetujui sebelum jadwal berakhir.');
    if (action==='pickup'&&(!['disetujui','dipinjam'].includes(loan.status)||now<loan.startsAt||now>=loan.endsAt||!verified)) throw loanError(409,'Serah terima tersedia dalam jadwal setelah peminjam diverifikasi.');
    if (['return','loss'].includes(action)&&loan.status!=='dipinjam') throw loanError(409,'Barang harus tercatat diserahkan sebelum pengembalian atau laporan kehilangan.');
    const byId=new Map(items.map(item=>[item.itemId,item]));
    for (const row of rows) {
      const item=byId.get(row.itemId);
      if (!item) throw loanError(400,'Barang tidak termasuk pengajuan ini.');
      if (action==='ready'||action==='pickup') {
        const stock=await this.stock(item.itemId),out=await this.unitsOut(item.itemId),physical=stock.capacity-out,limit=action==='ready'?item.quantity:item.prepared-item.handed;
        if (row.quantity>physical||row.quantity>limit||(action==='ready'&&row.quantity!==limit)) throw loanError(409,`Jumlah ${item.name} melebihi stok layak atau jumlah barang siap.`);
      } else if (row.quantity+row.damaged>item.handed-item.good-item.damaged-item.missing) throw loanError(409,`Jumlah ${item.name} melebihi unit yang masih tercatat di peminjam.`);
    }
  }

  async complete(id,actor,now) {
    await runStatement(this.db,'INSERT INTO riwayat_peminjaman_barang VALUES (?,?,?,?,NULL)',id,'return',actor,now);
    let returnId;
    if (isPostgres(this.db)) returnId=Number((await getRow(this.db,`INSERT INTO pengembalian(id_peminjaman,id_petugas,waktu_kembali,kondisi_akhir,catatan)
      VALUES (?,?,?,?,?) RETURNING id_pengembalian`,id,actor,now,'baik','Seluruh barang kembali lengkap dan dalam kondisi baik.')).id_pengembalian);
    else {
      returnId=Number((await getRow(this.db,'SELECT COALESCE(MAX(id_pengembalian),0)+1 AS id FROM pengembalian')).id);
      await runStatement(this.db,'INSERT INTO pengembalian VALUES (?,?,?,?,?,?)',returnId,id,actor,now,'baik','Seluruh barang kembali lengkap dan dalam kondisi baik.');
    }
    await runStatement(this.db,'INSERT INTO detail_pengembalian SELECT ?,id_barang,jumlah,0,0 FROM detail_barang WHERE id_peminjaman=?',returnId,id);
  }
}
