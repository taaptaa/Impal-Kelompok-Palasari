import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { openPostgresDb,initializePostgres,getRow,runStatement } from '../backend/db.mjs';
import { PasswordHasher } from '../backend/auth.mjs';

const confirm='CREATE_EMPTY_POSTGRES_ACCOUNTS';
const roles=[
  {id:1,role:'student',peran:'mahasiswa',name:'SMARTLEND_STUDENT_NAME',email:'SMARTLEND_STUDENT_EMAIL',password:'SMARTLEND_STUDENT_PASSWORD'},
  {id:2,role:'admin',peran:'admin',name:'SMARTLEND_ADMIN_NAME',email:'SMARTLEND_ADMIN_EMAIL',password:'SMARTLEND_ADMIN_PASSWORD'},
  {id:3,role:'warehouse',peran:'petugas',name:'SMARTLEND_WAREHOUSE_NAME',email:'SMARTLEND_WAREHOUSE_EMAIL',password:'SMARTLEND_WAREHOUSE_PASSWORD'},
];

function accountValues(env) {
  if(env.SMARTLEND_PROVISION_CONFIRM!==confirm) throw new Error(`Set SMARTLEND_PROVISION_CONFIRM=${confirm} untuk membuat akun pertama.`);
  const emails=new Set();
  return roles.map(role=>{
    const name=env[role.name]?.trim(),email=env[role.email]?.trim().toLowerCase(),password=env[role.password];
    if(!name||name.length>100||/[\p{Cc}]/u.test(name))throw new Error(`${role.name} wajib diisi, maksimal 100 karakter.`);
    if(!email||email.length>100||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||emails.has(email))throw new Error('Email akun wajib valid dan tidak boleh sama.');
    if(typeof password!=='string'||password.length<12||password.length>200)throw new Error(`${role.password} wajib 12–200 karakter.`);
    emails.add(email);
    return {...role,name,email,password};
  });
}

export async function provisionPostgres(env=process.env) {
  if(!env.DATABASE_URL)throw new Error('DATABASE_URL belum diisi.');
  const accounts=accountValues(env),db=openPostgresDb(env.DATABASE_URL);
  try {
    await initializePostgres(db);
    await db.transaction(async()=>{
      const existing=await getRow(db,'SELECT COUNT(*) AS count FROM pengguna');
      if(Number(existing.count)!==0)throw new Error('Akun awal hanya boleh dibuat pada tabel pengguna yang masih kosong.');
      const hasher=new PasswordHasher();
      for(const account of accounts) await runStatement(db,
        'INSERT INTO pengguna(id_pengguna,nama,email,password_hash,peran,aktif) VALUES(?,?,?,?,?,1)',
        account.id,account.name,account.email,hasher.hash(account.password),account.peran);
      await runStatement(db,
        'INSERT INTO pengguna(id_pengguna,nama,email,password_hash,peran,aktif) VALUES(4,?,?,?,?,0)',
        'Layanan pengajuan publik','public-intake@smartlend.local',hasher.hash(randomBytes(32).toString('base64url')),'mahasiswa');
    });
  } finally { await db.close(); }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  provisionPostgres().then(()=>console.log('Akun mahasiswa, admin, petugas, dan layanan pengajuan publik berhasil dibuat. Password tidak dicetak.'))
    .catch(error=>{console.error(error.message?.startsWith('Set ')||error.message?.startsWith('SMARTLEND_')||error.message?.startsWith('Email')||error.message?.startsWith('DATABASE_URL')||error.message?.startsWith('Akun awal')?error.message:'Provisioning PostgreSQL gagal. Periksa DATABASE_URL dan log database.');process.exitCode=1;});
}
