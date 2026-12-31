import { createHash } from 'node:crypto';
import { loanError } from './loans.mjs';

export class WarehouseItemOperations {
  constructor(db) {
    this.db = db;
    db.exec(`
      CREATE TABLE operasi_barang (
        id_operasi INTEGER PRIMARY KEY,
        id_peminjaman INTEGER NOT NULL REFERENCES alur_peminjaman_barang(id_peminjaman),
        tipe TEXT NOT NULL CHECK (tipe IN ('ready','pickup','return','loss')),
        id_petugas INTEGER NOT NULL REFERENCES pengguna(id_pengguna),
        waktu TEXT NOT NULL,
        request_key TEXT NOT NULL UNIQUE,
        request_hash TEXT NOT NULL
      ) STRICT;
      CREATE INDEX operasi_barang_pinjaman ON operasi_barang(id_peminjaman, tipe);
      CREATE TABLE rincian_operasi_barang (
        id_operasi INTEGER NOT NULL REFERENCES operasi_barang(id_operasi),
        id_barang INTEGER NOT NULL REFERENCES barang(id_barang),
        jumlah INTEGER NOT NULL CHECK (jumlah >= 0),
        rusak INTEGER NOT NULL CHECK (rusak >= 0),
        catatan TEXT NOT NULL,
        PRIMARY KEY(id_operasi,id_barang),
        CHECK(jumlah+rusak>0)
      ) STRICT;
      CREATE INDEX rincian_operasi_barang_item ON rincian_operasi_barang(id_barang);
      CREATE VIEW progres_barang AS
        SELECT o.id_peminjaman,d.id_barang,
          SUM(CASE WHEN o.tipe='ready' THEN d.jumlah ELSE 0 END) AS prepared,
          SUM(CASE WHEN o.tipe='pickup' THEN d.jumlah ELSE 0 END) AS handed,
          SUM(CASE WHEN o.tipe='return' THEN d.jumlah ELSE 0 END) AS good,
          SUM(CASE WHEN o.tipe='return' THEN d.rusak ELSE 0 END) AS damaged,
          SUM(CASE WHEN o.tipe='loss' THEN d.jumlah ELSE 0 END) AS missing
        FROM operasi_barang o JOIN rincian_operasi_barang d USING (id_operasi)
        GROUP BY o.id_peminjaman,d.id_barang;
    `);
  }

  items(id) {
    return this.db.prepare(`SELECT d.id_barang AS itemId,b.nama_barang AS name,b.satuan AS unit,d.jumlah AS quantity,
      COALESCE(v.prepared,0) AS prepared,COALESCE(v.handed,0) AS handed,COALESCE(v.good,0) AS good,
      COALESCE(v.damaged,0) AS damaged,COALESCE(v.missing,0) AS missing
      FROM detail_barang d JOIN barang b USING (id_barang) LEFT JOIN progres_barang v USING (id_peminjaman,id_barang)
      WHERE d.id_peminjaman=? ORDER BY d.id_barang`).all(id);
  }

  history(id) {
    const details = this.db.prepare(`SELECT b.nama_barang AS name,d.jumlah AS quantity,d.rusak AS damaged,d.catatan AS note
      FROM rincian_operasi_barang d JOIN barang b USING (id_barang) WHERE id_operasi=? ORDER BY id_barang`);
    return this.db.prepare(`SELECT o.id_operasi AS id,o.tipe AS action,u.nama AS actor,o.waktu AS at
      FROM operasi_barang o JOIN pengguna u ON o.id_petugas=u.id_pengguna WHERE o.id_peminjaman=?
      ORDER BY o.id_operasi DESC`).all(id).map(event=>({...event,items:details.all(event.id)}));
  }

  stock(itemId) {
    const { total, unavailable }=this.db.prepare(`SELECT b.stok_total AS total,COALESCE(SUM(v.damaged+v.missing),0) AS unavailable
      FROM barang b LEFT JOIN progres_barang v USING (id_barang) WHERE b.id_barang=? GROUP BY b.id_barang`).get(itemId);
    return {capacity:Math.max(0,total-unavailable),stockTotal:total};
  }

  inventorySummary() {
    const rows=this.db.prepare(`SELECT b.id_barang AS itemId,b.kode_barang AS code,b.nama_barang AS name,b.satuan AS unit,
      b.stok_total AS stockTotal,COALESCE(SUM(v.damaged),0) AS damaged,COALESCE(SUM(v.missing),0) AS missing
      FROM barang b LEFT JOIN progres_barang v USING (id_barang)
      WHERE b.jenis='portabel' GROUP BY b.id_barang ORDER BY b.nama_barang COLLATE NOCASE,b.kode_barang`).all();
    return {
      verification:'unverified',
      asOf:new Date().toISOString(),
      items:rows.map(row=>{
        const serviceable=Math.max(0,row.stockTotal-row.damaged-row.missing);
        const borrowed=this.unitsOut(row.itemId);
        return {...row,borrowed,serviceable,available:Math.max(0,serviceable-borrowed)};
      }),
    };
  }

  unitsOut(itemId) {
    return this.db.prepare(`SELECT COALESCE(SUM(
      CASE WHEN a.id_peminjaman IS NULL THEN d.jumlah ELSE COALESCE(v.handed-v.good-v.damaged-v.missing,0) END
      ),0) AS used FROM detail_barang d JOIN peminjaman p USING (id_peminjaman)
      LEFT JOIN alur_peminjaman_barang a USING (id_peminjaman) LEFT JOIN progres_barang v USING (id_peminjaman,id_barang)
      WHERE d.id_barang=? AND p.status='dipinjam'`).get(itemId).used;
  }

  record(id, action, actor, input, assertAuthorized) {
    const requestKey = typeof input.requestKey==='string' ? input.requestKey.toLowerCase() : '';
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(requestKey) ||
        !Number.isSafeInteger(input.version)||input.version<0||
        !Array.isArray(input.items) || !input.items.length || input.items.length>100) {
      throw loanError(400,'Data operasi barang tidak lengkap.');
    }
    const rows = input.items.map(item=>{
      const itemId=item?.itemId, quantity=item?.quantity, damaged=item?.damaged??0;
      const note=typeof item?.note==='string'?item.note.trim():'';
      if (![itemId,quantity,damaged].every(Number.isSafeInteger) || itemId<1 || quantity<0 || damaged<0 ||
        (action!=='return'&&damaged!==0) || quantity+damaged<1 || note.length>200 ||
        ((action==='loss'||damaged>0)&&!note)) {
        throw loanError(400,'Periksa jumlah barang dan isi keterangan untuk barang rusak atau hilang.');
      }
      return {itemId,quantity,damaged,note};
    }).sort((left,right)=>left.itemId-right.itemId);
    if (new Set(rows.map(row=>row.itemId)).size!==rows.length) throw loanError(400,'Satu jenis barang hanya boleh dicatat sekali per tindakan.');
    const verified=input.verified===true;
    const fingerprint=createHash('sha256').update(JSON.stringify({id,action,actor,rows,verified,version:input.version})).digest('hex');

    this.db.exec('BEGIN IMMEDIATE');
    try {
      assertAuthorized();
      const loan=this.db.prepare(`SELECT p.status,p.waktu_mulai AS startsAt,p.waktu_selesai AS endsAt
        FROM peminjaman p JOIN alur_peminjaman_barang a USING (id_peminjaman) WHERE p.id_peminjaman=?`).get(id);
      if (!loan) throw loanError(404,'Pengajuan barang tidak ditemukan.');
      const prior=this.db.prepare('SELECT request_hash AS hash FROM operasi_barang WHERE request_key=?').get(requestKey);
      if (prior) {
        if (prior.hash!==fingerprint) throw loanError(409,'Tindakan ini sudah dipakai untuk data lain.');
        this.db.exec('COMMIT');
        return {status:loan.status};
      }
      const {version}=this.db.prepare('SELECT COALESCE(MAX(id_operasi),0) AS version FROM operasi_barang WHERE id_peminjaman=?').get(id);
      if (version!==input.version) throw loanError(409,'Data pengajuan berubah. Muat ulang sebelum mencatat tindakan.');
      const now=new Date().toISOString();
      const items=this.items(id);
      this.validateAction(action,loan,items,rows,verified,now);

      const inserted=this.db.prepare(`INSERT INTO operasi_barang(id_peminjaman,tipe,id_petugas,waktu,request_key,request_hash)
        VALUES (?,?,?,?,?,?)`).run(id,action,actor,now,requestKey,fingerprint);
      const insert=this.db.prepare('INSERT INTO rincian_operasi_barang VALUES (?,?,?,?,?)');
      for (const row of rows) insert.run(inserted.lastInsertRowid,row.itemId,row.quantity,row.damaged,row.note);
      if (action==='ready'||action==='pickup') {
        this.db.prepare('INSERT INTO riwayat_peminjaman_barang VALUES (?,?,?,?,NULL) ON CONFLICT DO NOTHING').run(id,action,actor,now);
      }

      let status=loan.status;
      if (action==='pickup') status='dipinjam';
      if (action==='return'&&this.items(id).every(item=>item.good===item.quantity)) {
        this.complete(id,actor,now);
        status='selesai';
      }
      if (status!==loan.status) this.db.prepare('UPDATE peminjaman SET status=? WHERE id_peminjaman=?').run(status,id);
      this.db.exec('COMMIT');
      return {status};
    } catch(error) { this.db.exec('ROLLBACK'); throw error; }
  }

  validateAction(action,loan,items,rows,verified,now) {
    if (action==='ready' && (loan.status!=='disetujui'||items.some(item=>item.prepared>0)||
      !verified||rows.length!==items.length||now>=loan.endsAt)) {
      throw loanError(409,'Petugas harus memeriksa seluruh barang yang disetujui sebelum jadwal berakhir.');
    }
    if (action==='pickup' && (!['disetujui','dipinjam'].includes(loan.status)||
      now<loan.startsAt||now>=loan.endsAt||!verified)) {
      throw loanError(409,'Serah terima tersedia dalam jadwal setelah peminjam diverifikasi.');
    }
    if (['return','loss'].includes(action) && loan.status!=='dipinjam') {
      throw loanError(409,'Barang harus tercatat diserahkan sebelum pengembalian atau laporan kehilangan.');
    }
    const byId=new Map(items.map(item=>[item.itemId,item]));
    for (const row of rows) {
      const item=byId.get(row.itemId);
      if (!item) throw loanError(400,'Barang tidak termasuk pengajuan ini.');
      if (action==='ready'||action==='pickup') {
        const physical=this.stock(item.itemId).capacity-this.unitsOut(item.itemId);
        const limit=action==='ready'?item.quantity:item.prepared-item.handed;
        if (row.quantity>physical||row.quantity>limit||(action==='ready'&&row.quantity!==limit)) {
          throw loanError(409,`Jumlah ${item.name} melebihi stok layak atau jumlah barang siap.`);
        }
      } else if (row.quantity+row.damaged>item.handed-item.good-item.damaged-item.missing) {
        throw loanError(409,`Jumlah ${item.name} melebihi unit yang masih tercatat di peminjam.`);
      }
    }
  }

  complete(id,actor,now) {
    this.db.prepare('INSERT INTO riwayat_peminjaman_barang VALUES (?,?,?,?,NULL)').run(id,'return',actor,now);
    const returnId=this.db.prepare('SELECT COALESCE(MAX(id_pengembalian),0)+1 AS id FROM pengembalian').get().id;
    this.db.prepare('INSERT INTO pengembalian VALUES (?,?,?,?,?,?)')
      .run(returnId,id,actor,now,'baik','Seluruh barang kembali lengkap dan dalam kondisi baik.');
    this.db.prepare('INSERT INTO detail_pengembalian SELECT ?,id_barang,jumlah,0,0 FROM detail_barang WHERE id_peminjaman=?').run(returnId,id);
  }
}
