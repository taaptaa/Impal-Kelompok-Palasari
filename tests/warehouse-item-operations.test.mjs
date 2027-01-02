import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { openDb } from '../backend/db.mjs';
import { ItemLoanWorkflow } from '../backend/item-loan-workflow.mjs';
import { setupDemoIntake } from '../backend/public-loans.mjs';

function fixture(t, quantity=3) {
  const db=openDb(':memory:');
  t.after(()=>db.close());
  setupDemoIntake(db);
  db.exec(`
    INSERT INTO pengguna(id_pengguna,nama,email,password_hash,peran,aktif)
      VALUES (5,'Petugas Uji','petugas@example.test','!','petugas',1);
    INSERT INTO barang VALUES (1,'PROJ','Proyektor','portabel','unit',5);
  `);
  const workflow=new ItemLoanWorkflow(db);
  const starts=new Date(Date.now()-3600000).toISOString();
  const ends=new Date(Date.now()+3600000).toISOString();
  db.prepare(`INSERT INTO peminjaman(id_peminjaman,kode_peminjaman,id_peminjam,waktu_mulai,waktu_selesai,keperluan,status)
    VALUES (1,'SL-1',4,?,?,'Uji','disetujui')`).run(starts,ends);
  db.prepare('INSERT INTO detail_barang VALUES (1,1,?)').run(quantity);
  db.exec(`INSERT INTO pengajuan_publik VALUES (1,'Peminjam Uji','peminjam@example.test');
    INSERT INTO alur_peminjaman_barang VALUES (1,'synthetic-hash');`);
  const operation=(action,items,overrides={})=>workflow.operations.record(1,action,5,{
    requestKey:randomUUID(),version:db.prepare('SELECT COALESCE(MAX(id_operasi),0) AS version FROM operasi_barang WHERE id_peminjaman=?').get(1).version,verified:true,items,...overrides,
  },()=>{});
  return {db,workflow,operation,starts,ends};
}

test('persiapan memerlukan pemeriksaan lengkap dan serah terima mencatat jumlah aktual', t=>{
  const {workflow,operation,starts,ends}=fixture(t);
  assert.equal(workflow.queue(0,10,'prepare').loans.length,1);
  assert.throws(()=>operation('ready',[{itemId:1,quantity:2}]),{status:409});
  assert.throws(()=>operation('ready',[{itemId:1,quantity:3}],{verified:false}),{status:409});
  operation('ready',[{itemId:1,quantity:3}]);
  assert.equal(workflow.queue(0,10,'prepare').loans.length,0);
  assert.equal(workflow.queue(0,10,'handoff').loans.length,1);
  assert.throws(()=>operation('pickup',[{itemId:1,quantity:1}],{verified:false}),{status:409});
  operation('pickup',[{itemId:1,quantity:2}]);
  assert.deepEqual(workflow.operations.items(1).map(({handed,prepared})=>({handed,prepared})),[{handed:2,prepared:3}]);
  assert.equal(workflow.itemAllocations(1,starts,ends,new Date().toISOString())[0].recordedQuantity,3);
  assert.equal(workflow.queue(0,10,'handoff').loans.length,1);
  operation('pickup',[{itemId:1,quantity:1}]);
  assert.equal(workflow.queue(0,10,'handoff').loans.length,0);
  assert.throws(()=>operation('pickup',[{itemId:1,quantity:1}]),{status:409});
});

test('pengembalian parsial, rusak, dan hilang tidak menduplikasi stok atau menutup insiden', t=>{
  const {db,workflow,operation,starts,ends}=fixture(t);
  operation('ready',[{itemId:1,quantity:3}]);
  operation('pickup',[{itemId:1,quantity:3}]);
  assert.throws(()=>operation('return',[{itemId:1,quantity:1,damaged:1}]),{status:400});
  const version=workflow.queue(0,10,'returns').loans[0].version;
  const requestKey=randomUUID();
  const audit=[{itemId:1,quantity:1,damaged:1,note:'Lensa perlu servis.'}];
  assert.equal(operation('return',audit,{version,requestKey}).status,'dipinjam');
  assert.equal(operation('return',audit,{version,requestKey}).status,'dipinjam');
  assert.throws(()=>operation('return',[{itemId:1,quantity:1}],{version,requestKey}),{status:409});
  assert.throws(()=>operation('return',[{itemId:1,quantity:1}],{version}),{status:409});
  assert.deepEqual(workflow.operations.stock(1),{capacity:4,stockTotal:5});
  assert.equal(workflow.itemAllocations(1,starts,ends,new Date().toISOString())[0].recordedQuantity,1);
  assert.throws(()=>operation('loss',[{itemId:1,quantity:2,note:'Hilang'}]),{status:409});
  operation('loss',[{itemId:1,quantity:1,note:'Belum ditemukan peminjam.'}]);
  assert.deepEqual(workflow.operations.stock(1),{capacity:3,stockTotal:5});
  assert.deepEqual(workflow.itemAllocations(1,starts,ends,new Date().toISOString()),[]);
  assert.equal(workflow.queue(0,10,'returns').loans[0].status,'dipinjam');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM pengembalian').get().n,0);
  assert.equal(workflow.operations.history(1).filter(event=>event.action==='return').length,1);
});

test('pengembalian baik bertahap selesai saat seluruh unit kembali', t=>{
  const {db,workflow,operation}=fixture(t,2);
  operation('ready',[{itemId:1,quantity:2}]);
  operation('pickup',[{itemId:1,quantity:2}]);
  assert.equal(operation('return',[{itemId:1,quantity:1}]).status,'dipinjam');
  assert.equal(operation('return',[{itemId:1,quantity:1}]).status,'selesai');
  assert.equal(db.prepare('SELECT jumlah_baik AS good FROM detail_pengembalian').get().good,2);
  assert.deepEqual(workflow.operations.stock(1),{capacity:5,stockTotal:5});
  assert.throws(()=>operation('return',[{itemId:1,quantity:1}]),{status:409});
});
