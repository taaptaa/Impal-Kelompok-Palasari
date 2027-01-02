import { DatabaseSync } from 'node:sqlite';
import { AsyncLocalStorage } from 'node:async_hooks';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';

export const root=fileURLToPath(new URL('../',import.meta.url));

export function openDb(path=process.env.DB_PATH) {
  if (!path) throw new Error('DB_PATH wajib diisi secara eksplisit; jangan gunakan database arsip/demo tanpa izin.');
  const db=new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
  db.exec(readFileSync(root+'database/schema.sqlite.sql','utf8'));
  return db;
}

function numberedPlaceholders(sql) {
  // PostgreSQL folds unquoted aliases to lowercase, unlike SQLite. Preserve
  // camelCase response fields used by the server and frontend.
  sql=sql.replace(/\bAS\s+([A-Za-z_][A-Za-z0-9_]*)\b/gi,(match,alias)=>alias!==alias.toLowerCase()&&alias!==alias.toUpperCase()?`AS "${alias}"`:match);
  let result='';
  let parameter=0;
  let quote='';
  let lineComment=false;
  let blockDepth=0;
  for (let i=0;i<sql.length;i++) {
    const char=sql[i],next=sql[i+1];
    if (lineComment) {
      result+=char;
      if (char==='\n') lineComment=false;
      continue;
    }
    if (blockDepth) {
      result+=char;
      if (char==='/'&&next==='*') { result+=next;i++;blockDepth++; }
      else if (char==='*'&&next==='/') { result+=next;i++;blockDepth--; }
      continue;
    }
    if (quote) {
      result+=char;
      if (char===quote) {
        if (next===quote) { result+=next;i++; }
        else quote='';
      } else if (char==='\\'&&next) { result+=next;i++; }
      continue;
    }
    if (char==='-'&&next==='-') { result+=char+next;i++;lineComment=true;continue; }
    if (char==='/'&&next==='*') { result+=char+next;i++;blockDepth=1;continue; }
    if (char==="'"||char==='"') { quote=char;result+=char;continue; }
    if (char==='?') { result+=`$${++parameter}`;continue; }
    result+=char;
  }
  return result;
}

export class PostgresDatabase {
  kind='postgres';
  #pool;
  #transactionContext=new AsyncLocalStorage();

  constructor(connectionString=process.env.DATABASE_URL,{max=Number(process.env.DB_POOL_SIZE||10)}={}) {
    if (typeof connectionString!=='string'||!connectionString.startsWith('postgres')) {
      throw new Error('DATABASE_URL wajib berupa alamat PostgreSQL yang dimulai dengan postgres:// atau postgresql://.');
    }
    if (!Number.isInteger(max)||max<1||max>50) throw new Error('DB_POOL_SIZE harus berupa bilangan bulat antara 1 dan 50.');
    this.#pool=new Pool({connectionString,max});
    this.#pool.on('error',error=>console.error('PostgreSQL pool error:',error.message));
  }

  query(sql,values=[]) {
    const client=this.#transactionContext.getStore();
    return (client||this.#pool).query(numberedPlaceholders(sql),values);
  }

  prepare(sql) {
    return {
      get:async(...values)=>(await this.query(sql,values)).rows[0],
      all:async(...values)=>(await this.query(sql,values)).rows,
      run:async(...values)=>{
        const result=await this.query(sql,values);
        const generatedId=result.rows[0] && Object.entries(result.rows[0]).find(([key])=>/^id(?:_|$)/i.test(key))?.[1];
        return {changes:result.rowCount,lastInsertRowid:generatedId==null?undefined:BigInt(generatedId)};
      },
    };
  }

  async exec(sql) { await this.query(sql); }

  async transaction(work,{readOnly=false}={}) {
    if (typeof work!=='function') throw new TypeError('Transaksi PostgreSQL membutuhkan callback.');
    const existing=this.#transactionContext.getStore();
    if (existing) return work(this);
    const client=await this.#pool.connect();
    try {
      await client.query(readOnly?'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY':'BEGIN');
      const value=await this.#transactionContext.run(client,()=>work(this));
      await client.query('COMMIT');
      return value;
    } catch(error) {
      try { await client.query('ROLLBACK'); } catch { /* Preserve the original failure. */ }
      throw error;
    } finally { client.release(); }
  }

  async close() { await this.#pool.end(); }
}

export function openPostgresDb(connectionString=process.env.DATABASE_URL,options) {
  return new PostgresDatabase(connectionString,options);
}

export async function initializePostgres(db) {
  if (db?.kind!=='postgres') throw new TypeError('initializePostgres hanya menerima koneksi PostgreSQL.');
  await db.exec(readFileSync(root+'database/schema.postgres.sql','utf8'));
}

export function isPostgres(db) { return db?.kind==='postgres'; }

export async function getRow(db,sql,...values) {
  if (isPostgres(db)) return (await db.query(sql,values)).rows[0];
  return db.prepare(sql).get(...values);
}

export async function getRows(db,sql,...values) {
  if (isPostgres(db)) return (await db.query(sql,values)).rows;
  return db.prepare(sql).all(...values);
}

export async function runStatement(db,sql,...values) {
  if (isPostgres(db)) {
    const result=await db.query(sql,values);
    const generatedId=result.rows[0] && Object.entries(result.rows[0]).find(([key])=>/^id(?:_|$)/i.test(key))?.[1];
    return {changes:result.rowCount,lastInsertRowid:generatedId==null?undefined:BigInt(generatedId),rows:result.rows};
  }
  return db.prepare(sql).run(...values);
}

const sqliteTransactionTails=new WeakMap();
const sqliteTransactionContexts=new WeakMap();

async function sqliteTransaction(db,begin,work) {
  let context=sqliteTransactionContexts.get(db);
  if (!context) { context=new AsyncLocalStorage();sqliteTransactionContexts.set(db,context); }
  if (context.getStore()) return work(db);
  const previous=sqliteTransactionTails.get(db)||Promise.resolve();
  let release;
  const tail=new Promise(resolve=>{release=resolve;});
  sqliteTransactionTails.set(db,tail);
  await previous;
  try {
    db.exec(begin);
    try {
      const result=await context.run(true,()=>work(db));
      db.exec('COMMIT');
      return result;
    } catch(error) {
      db.exec('ROLLBACK');
      throw error;
    }
  } finally {
    release();
    if (sqliteTransactionTails.get(db)===tail) sqliteTransactionTails.delete(db);
  }
}

export function inTransaction(db,work) {
  if (db?.kind==='postgres') return db.transaction(work);
  return sqliteTransaction(db,'BEGIN IMMEDIATE',work);
}

export function readTransaction(db,work) {
  if (db?.kind==='postgres') return db.transaction(work,{readOnly:true});
  return sqliteTransaction(db,'BEGIN',work);
}
