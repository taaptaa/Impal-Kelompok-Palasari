import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { openDb } from '../backend/db.mjs';
import { migrateLoanSchema } from '../backend/loan-schema.mjs';
import { seed } from '../backend/seed.mjs';
import { makeServer } from '../backend/server.mjs';
import { setupDemoIntake, setupDemoRoomRentals } from '../backend/public-loans.mjs';
import { ItemLoanWorkflow } from '../backend/item-loan-workflow.mjs';
import { appendInventory, originalInventory } from './add-test-inventory.mjs';
import { demoStaff } from '../src/app/data/demo-staff.mjs';

const port = Number(process.env.PORT || 4181);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT harus berupa angka antara 1 dan 65535.');
  process.exit(1);
}
if (!existsSync(new URL('../dist/index.html', import.meta.url))) {
  console.error('Jalankan npm run build sebelum memulai demo.');
  process.exit(1);
}

const passwords = {
  student: randomBytes(18).toString('base64url'),
  ...Object.fromEntries(demoStaff.map(({role, password}) => [role, password])),
};
const db = openDb(':memory:');
seed(db, passwords);
// The demo database is memory-only; remove test markers from its visible sample records.
db.prepare("UPDATE pengguna SET nama=trim(replace(nama,' Uji','')) WHERE nama LIKE '% Uji'").run();

const insertItem = db.prepare('INSERT INTO barang(id_barang,kode_barang,nama_barang,jenis,satuan,stok_total) VALUES(?,?,?,?,?,?)');
for (const [index, [code, name, stock]] of originalInventory.entries()) {
  insertItem.run(index + 1, code, name, 'portabel', 'unit', stock);
}
appendInventory(db);
db.prepare(`UPDATE barang
  SET kode_barang=substr(kode_barang,5), nama_barang=trim(substr(nama_barang,1,length(nama_barang)-6))
  WHERE kode_barang LIKE 'UJI-%' AND nama_barang LIKE '% (Uji)'`).run();
db.prepare('INSERT INTO ruangan VALUES(?,?,?,?,?,?)')
  .run(1, 'RM-01', 'Ruang Rapat', 12, 'Lokasi belum ditentukan', 'aktif');
db.exec('BEGIN');
migrateLoanSchema(db);
db.exec(readFileSync(new URL('../database/migrations/003-loan-form.sql', import.meta.url), 'utf8'));
db.exec('COMMIT');

const origin = `http://127.0.0.1:${port}`;
const server = makeServer(db, origin, {
  demoIntakeOwner: setupDemoIntake(db),
  demoRooms: setupDemoRoomRentals(db),
  itemWorkflow: new ItemLoanWorkflow(db),
  demoStaffAccounts: demoStaff,
});
server.once('error', error => {
  db.close();
  const message = error.code === 'EADDRINUSE'
    ? `Port ${port} sedang digunakan. Buka ${origin} jika SmartLend sudah berjalan.`
    : `Demo gagal dimulai: ${error.message}`;
  console.error(message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log(`SmartLend demo: ${origin}`);
  console.log('Data dan akun demo dibuat ulang setiap server dijalankan.');
  for (const { label, email, password } of demoStaff) {
    console.log(`${label}: ${email} / ${password}`);
  }
});
