import { readFileSync } from 'node:fs';
import { getRow,getRows,isPostgres } from './db.mjs';

const base = ['id_peminjaman','kode_peminjaman','id_peminjam','id_admin','waktu_mulai','waktu_selesai','keperluan','status'];
async function postgresLoanSchemaState(db) {
  if (isPostgres(db)) {
    const columns=await getRows(db,"SELECT column_name AS name FROM information_schema.columns WHERE table_schema=current_schema() AND table_name='peminjaman' ORDER BY ordinal_position");
    const names=columns.map(row=>row.name);
    const required=[...base,'dibuat_pada','request_key','request_hash'];
    if (required.every(name=>names.includes(name))) {
      const index=await getRow(db,"SELECT indexdef AS sql FROM pg_indexes WHERE schemaname=current_schema() AND indexname='peminjaman_request_unique'");
      return index?.sql?.includes('UNIQUE INDEX')&&index.sql.includes('(id_peminjam, request_key)')?'ready':'pending';
    }
    return 'pending';
  }
}

export function loanSchemaState(db) {
  if (isPostgres(db)) return postgresLoanSchemaState(db);
  const columns = db.prepare('PRAGMA table_info(peminjaman)').all().map(row=>row.name);
  if (JSON.stringify(columns) === JSON.stringify(base)) return 'pending';
  const index = db.prepare("SELECT sql FROM sqlite_schema WHERE name='peminjaman_request_unique'").get()?.sql;
  if (JSON.stringify(columns) === JSON.stringify([...base,'dibuat_pada','request_key','request_hash']) && index?.includes('UNIQUE INDEX') && index.includes('(id_peminjam, request_key)')) return 'ready';
  throw Error('Schema pengajuan berbeda dari profil yang didukung; perlu audit manual.');
}

// Pemanggil wajib mengelola transaksi dan backup. Tidak ada migrasi saat startup.
export function migrateLoanSchema(db) {
  if (isPostgres(db)) return Promise.reject(Error('Skema PostgreSQL dimigrasikan melalui database/schema.postgres.sql.'));
  if (loanSchemaState(db) === 'ready') return false;
  db.exec(readFileSync(new URL('../database/migrations/001-loan-submission.sql',import.meta.url),'utf8'));
  if (loanSchemaState(db) !== 'ready') throw Error('Verifikasi schema pengajuan gagal.');
  return true;
}
