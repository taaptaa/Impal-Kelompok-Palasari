import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openDb,openPostgresDb,initializePostgres,isPostgres,getRow,getRows,root } from './db.mjs';
import { AuthService } from './auth.mjs';
import { LoanService, loanError } from './loans.mjs';
import { LoanReadService, decisionReadiness } from './loan-reads.mjs';
import { loanFormOptions } from './loan-form.mjs';
import { demoVenueTargets, submitDemoLoan, submitDemoRoomRental } from './public-loans.mjs';
import { ItemLoanWorkflow,maxItemLoanBody } from './item-loan-workflow.mjs';
import { RoomLoanWorkflow } from './room-loan-workflow.mjs';
import { StaffNotificationService } from './notifications.mjs';
export function makeServer(db,origin='http://127.0.0.1:3000',{demoIntakeOwner,demoRooms,itemWorkflow,roomConfirmationSecret,demoStaffAccounts}={}) {
 const auth=new AuthService(db),loans=new LoanService(db),reads=new LoanReadService(db,!!demoIntakeOwner,itemWorkflow,demoIntakeOwner?demoVenueTargets:null),staffNotifications=new StaffNotificationService(db),dist=resolve(root,'dist');
 const roomWorkflow=demoIntakeOwner&&demoRooms instanceof Map?new RoomLoanWorkflow(db,demoRooms.values(),demoVenueTargets,{secret:roomConfirmationSecret}):null;
 let incomingUploads=0;
 return createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');
  const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data));};
  const token=(req.headers.cookie||'').match(/(?:^|;\s*)sid=([a-f0-9]{64})(?:;|$)/)?.[1] || '';
  const requestUrl=new URL(req.url,origin),path=requestUrl.pathname;
  try {
   if(path.startsWith('/api/')) {
    if(req.method==='GET'&&path==='/api/terras-rooms') {
     if(!(demoRooms instanceof Map))return send(404,{error:'Direktori ruang belum tersedia.'});
     return send(200,{rooms:await getRows(db,'SELECT id_referensi AS id, nama_ruangan AS name, gedung AS building, kapasitas AS capacity FROM referensi_ruangan_terras ORDER BY gedung,nama_ruangan')});
    }
    if(req.method==='GET'&&path==='/api/catalog') {
     const barang=await getRows(db,"SELECT id_barang, kode_barang, nama_barang, jenis, satuan, stok_total FROM barang WHERE jenis='portabel' ORDER BY id_barang");
     const ruangan=await getRows(db,'SELECT id_ruangan, kode_ruangan, nama_ruangan, kapasitas, lokasi, status_operasional FROM ruangan ORDER BY id_ruangan');
     const liveInventory=itemWorkflow?new Map((await itemWorkflow.operations.inventorySummary()).items.map(item=>[item.itemId,item])):null;
     const facilities=await getRows(db,`SELECT f.id_ruangan,b.id_barang,b.nama_barang,b.satuan,f.jumlah
      FROM fasilitas_ruangan f JOIN barang b USING (id_barang) WHERE b.jenis='tetap' ORDER BY b.nama_barang,b.id_barang`);
     const byRoom=new Map(ruangan.map(room=>[room.id_ruangan,room]));
     for (const {id_ruangan,...facility} of facilities) (byRoom.get(id_ruangan).fasilitas ??= []).push(facility);
     return send(200,{barang:liveInventory?barang.map(item=>{
      const inventory=liveInventory.get(item.id_barang);
      return inventory?{...item,inventory:{available:inventory.available,borrowed:inventory.borrowed,damaged:inventory.damaged,missing:inventory.missing,serviceable:inventory.serviceable,verification:'unverified'}}:item;
     }):barang,ruangan});
    }
    if(req.method==='GET'&&path==='/api/me') {const data=await auth.current(token);return send(data?200:401,data || {error:'Silakan login.'});}
      if(req.method==='GET'&&path==='/api/admin') {const data=await auth.current(token);return send(!data?401:data.user.role==='admin'?200:403,!data?{error:'Silakan login.'}:data.user.role==='admin'?{message:'Akses admin terverifikasi.'}:{error:'Akses ditolak.'});}
     const staffNotificationRead=path.match(/^\/api\/staff\/notifications\/([1-9]\d*)\/read$/);
     if(path==='/api/staff/notifications'||staffNotificationRead) {
      const session=await auth.current(token);
      if(!session)return send(401,{error:'Silakan login sebagai pengelola.'});
      if(!['admin','warehouse'].includes(session.user.role))return send(403,{error:'Akses ditolak.'});
      if(path==='/api/staff/notifications'&&req.method==='GET')return send(200,{notifications:await staffNotifications.list(Number(session.user.id))});
      if(staffNotificationRead&&req.method==='POST') {
       if(req.headers.origin!==origin||req.headers['x-csrf-token']!==session.csrf)return send(403,{error:'Permintaan tidak diizinkan.'});
       const read=await staffNotifications.markRead(Number(session.user.id),Number(staffNotificationRead[1]));
       return read?send(200,{ok:true}):send(404,{error:'Notifikasi tidak ditemukan.'});
      }
      return send(405,{error:'Metode tidak diizinkan.'});
     }
     if(path==='/api/staff/inventory') {
      if(req.method!=='GET')return send(405,{error:'Metode tidak diizinkan.'});
      const session=await auth.current(token);
      if(!session)return send(401,{error:'Silakan masuk sebagai pengelola.'});
      if(!['admin','warehouse'].includes(session.user.role))return send(403,{error:'Akses ditolak.'});
      if(!itemWorkflow)return send(404,{error:'Ringkasan inventaris belum tersedia.'});
      return send(200,await itemWorkflow.operations.inventorySummary());
     }
     if(path==='/api/schedule') {
      if(req.method!=='GET')return send(405,{error:'Metode tidak diizinkan.'});
      return send(200,await reads.schedule(requestUrl.searchParams));
     }
     const adminLoanPath=path==='/api/admin/loans'||path.startsWith('/api/admin/loans/');
     const decision=path.match(/^\/api\/admin\/loans\/([1-9]\d*)\/(approve|reject)$/);
     const adminIssueResolution=path.match(/^\/api\/admin\/loans\/([1-9]\d*)\/preparation-issues\/([0-9a-f-]{36})\/resolve$/);
     const roomConfirmationAdmin=path.match(/^\/api\/admin\/loans\/([1-9]\d*)\/room-confirmation\/(reissue|review)$/);
     const roomConfirmationPublic=path==='/api/public/room-rental-confirmations/verify'||path==='/api/public/room-rental-confirmations/submit';
     const adminDocument=path.match(/^\/api\/admin\/loans\/([1-9]\d*)\/documents\/(identity|proposal)$/);
     const warehouseAction=path.match(/^\/api\/warehouse\/item-loans\/([1-9]\d*)\/(ready|pickup|return|loss)$/);
     const warehouseIssue=path.match(/^\/api\/warehouse\/item-loans\/([1-9]\d*)\/preparation-issue$/);
     const warehouseInventoryCheck=path.match(/^\/api\/warehouse\/inventory\/([1-9]\d*)\/verify$/);
     const warehouseMutation=warehouseAction||warehouseIssue||warehouseInventoryCheck;
     const roomHandoverAction=path.match(/^\/api\/warehouse\/room-rentals\/([1-9]\d*)\/(handover|return)$/);
      const warehouseQueue=path==='/api/warehouse/item-loans';
     const adminReadiness=()=>({...decisionReadiness(),...(itemWorkflow?{itemWorkflow:true}:{}),...(roomWorkflow?{roomWorkflow:true}:{})});
     const assertStaff=async(role,mutation=false)=>{
      const session=await auth.current(token);
      if(!session)throw loanError(401,'Silakan login.');
      if(session.user.role!==role)throw loanError(403,'Akses ditolak.');
      if(mutation&&req.headers['x-csrf-token']!==session.csrf)throw loanError(403,'CSRF tidak valid.');
      return Number(session.user.id);
     };
     if (warehouseQueue||warehouseMutation) {
      await assertStaff('warehouse',!!warehouseMutation);
      if (!itemWorkflow) return send(404,{error:'Alur peminjaman barang belum aktif.'});
      if (warehouseQueue && req.method==='GET') {
       const offset=Number(requestUrl.searchParams.get('offset')??'0');
       if (!Number.isSafeInteger(offset)||offset<0||offset>1_000_000) return send(400,{error:'Halaman tidak valid.'});
       for(const key of requestUrl.searchParams.keys())if(!['offset','stage','q','status'].includes(key)||requestUrl.searchParams.getAll(key).length!==1)return send(400,{error:'Filter antrean tidak valid.'});
       return send(200,await itemWorkflow.queue(offset,10,requestUrl.searchParams.get('stage')??'dashboard',requestUrl.searchParams.get('q')??'',requestUrl.searchParams.get('status')??'all'));
      }
      if (!warehouseMutation||req.method!=='POST') return send(405,{error:'Metode tidak diizinkan.'});
     }
     let adminSession;
     if(adminLoanPath) {
      adminSession=await auth.current(token);
      if(!adminSession)return send(401,{error:'Silakan login.'});
      if(adminSession.user.role!=='admin')return send(403,{error:'Akses ditolak.'});
      if(req.method==='GET'&&path==='/api/admin/loans')return send(200,await reads.list(requestUrl.searchParams));
      if(req.method==='GET'&&path==='/api/admin/loans/stats')return send(200,await reads.stats(requestUrl.searchParams));
      if(req.method==='GET'&&path==='/api/admin/loans/readiness')return send(200,{decisions:adminReadiness()});
      if (req.method==='GET'&&adminDocument&&itemWorkflow) {
       const {type,data}=await itemWorkflow.file(Number(adminDocument[1]),adminDocument[2]);
       const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf'}[type];
       res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':`attachment; filename="${adminDocument[2]}.${extension}"`});
       return res.end(data);
      }
      if(req.method==='GET'&&/^\/api\/admin\/loans\/[1-9]\d*$/.test(path)) {
       const id=Number(path.split('/').pop());
       const result=await reads.detail(id);
       const [roomDetails,itemDetails,roomDocuments]=await Promise.all([
        roomWorkflow&&result.loan.room?roomWorkflow.adminDetails(id):null,
        itemWorkflow?itemWorkflow.adminDetails(id):null,
        itemWorkflow&&result.loan.room?itemWorkflow.listFiles(id):null,
       ]);
       return send(200,{...result,decisions:adminReadiness(),...(roomDetails?{roomWorkflow:roomDetails}:{}),...(itemWorkflow?{itemWorkflow:itemDetails,...(result.loan.room?{roomDocuments}:{})}:{})});
      }
      if(!decision&&!roomConfirmationAdmin&&!adminIssueResolution)return send(404,{error:'Endpoint tidak ditemukan.'});
      if(req.method!=='POST')return send(405,{error:'Metode tidak diizinkan.'});
      if(req.headers['x-csrf-token']!==adminSession.csrf)return send(403,{error:'CSRF tidak valid.'});
     }
     const publicRoomRental=path==='/api/public-room-rentals';
     if (roomConfirmationPublic && !roomWorkflow) return send(404,{error:'Konfirmasi sewa ruangan belum tersedia.'});
     if (roomConfirmationPublic && req.method!=='POST') return send(405,{error:'Metode tidak diizinkan.'});
     const roomRentalEnabled=!!demoIntakeOwner && demoRooms instanceof Map;
     if (publicRoomRental && !roomRentalEnabled) return send(404,{error:'Layanan pengajuan ruangan belum tersedia.'});
     if (publicRoomRental && req.method==='GET') return send(200,{enabled:true,studentDocuments:!!itemWorkflow,sharedVenues:!!itemWorkflow});
     if (path==='/api/warehouse/room-rentals') {
       const session=await auth.current(token);
       if (!session) return send(401,{error:'Silakan login.'});
       if (session.user.role!=='warehouse') return send(403,{error:'Akses ditolak.'});
       if (req.method!=='GET') return send(405,{error:'Metode tidak diizinkan.'});
       if (!roomRentalEnabled) return send(404,{error:'Simulasi sewa ruangan belum aktif.'});
       const result=await reads.demoRoomRentals(requestUrl.searchParams,[...demoRooms.values()],[...demoVenueTargets.keys()]);
       const loans=await Promise.all(result.loans.map(async loan=>({...loan,roomHandover:await roomWorkflow.roomHandoverDetails(loan.id)})));
       return send(200,{...result,loans});
     }
     if(roomHandoverAction) {
       await assertStaff('warehouse',req.method==='POST');
       if(!roomWorkflow)return send(404,{error:'Serah terima ruangan belum tersedia.'});
       if(req.method!=='POST')return send(405,{error:'Metode tidak diizinkan.'});
     }
     const publicIntake=path==='/api/public-loans';
     if (path==='/api/public-loans/status'&&req.method==='GET'&&itemWorkflow) {
      return send(200,await itemWorkflow.status(req.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1]));
     }
     if (publicIntake && !demoIntakeOwner) return send(404,{error:'Pengajuan publik demo belum aktif.'});
     if (publicIntake && req.method==='GET') return send(200,{
      enabled:true,...(itemWorkflow?{documents:true}:{}),...(demoStaffAccounts?{staffAccounts:demoStaffAccounts}:{}),
     });
     const loanPath=path==='/api/loans'||path.startsWith('/api/loans/');
     let loanSession;
     if(loanPath) {
      loanSession=await auth.current(token);
      if(!loanSession)return send(401,{error:'Silakan login.'});
       if(loanSession.user.role!=='student')return send(403,{error:'Pengajuan mahasiswa memerlukan role Mahasiswa.'});
       if(req.method==='GET'&&path==='/api/loans/form-options')return send(200,await loanFormOptions(db));
      if(req.method==='GET'&&path==='/api/loans/mine')return send(200,{loans:await loans.mine(Number(loanSession.user.id))});
      if(req.method==='GET'&&/^\/api\/loans\/\d+$/.test(path))return send(200,{loan:await loans.detail(Number(loanSession.user.id),Number(path.split('/').pop()))});
      if(req.method==='POST'&&path==='/api/loans'&&req.headers['x-csrf-token']!==loanSession.csrf)return send(403,{error:'CSRF tidak valid.'});
     }
    if(req.method!=='POST') return send(404,{error:'Endpoint tidak ditemukan.'});
    if(req.headers.origin!==origin || !(req.headers['content-type']||'').startsWith('application/json')) return send(403,{error:'Origin atau format permintaan tidak diizinkan.'});
     const uploading=!!((publicIntake||publicRoomRental)&&itemWorkflow);
     const bodyLimit=uploading?maxItemLoanBody:warehouseMutation?131072:loanPath||publicIntake||publicRoomRental?16384:roomHandoverAction?8192:4096;
     if (Number(req.headers['content-length'])>bodyLimit) return send(413,{error:'Permintaan terlalu besar.'});
     if (uploading&&incomingUploads>=3) return send(429,{error:'Unggahan sedang penuh. Coba lagi sebentar.'});
     let input;
     if (uploading) incomingUploads++;
     try {
      const chunks=[];let bytes=0;
      for await(const chunk of req){bytes+=chunk.length;if(bytes>bodyLimit)return send(413,{error:'Permintaan terlalu besar.'});chunks.push(chunk);}
      try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return send(400,{error:'JSON tidak valid.'});}
     } finally { if (uploading) incomingUploads--; }
     if(!input||typeof input!=='object'||Array.isArray(input))return send(400,{error:'Payload harus berupa objek.'});
     if (publicRoomRental) {
      const result=await submitDemoRoomRental(loans,demoIntakeOwner,demoRooms,req.headers['idempotency-key'],input,itemWorkflow);
      return send(result.replayed?200:201,result);
     }
     if (publicIntake) {
      const result=await submitDemoLoan(loans,demoIntakeOwner,req.headers['idempotency-key'],input,itemWorkflow);
      return send(result.replayed?200:201,result);
     }
     if(roomHandoverAction) {
      const actor=await assertStaff('warehouse',true);
      return send(200,await roomWorkflow.recordHandover(Number(roomHandoverAction[1]),roomHandoverAction[2],actor,input,()=>assertStaff('warehouse',true)));
     }
     if (warehouseAction) {
      const actor=await assertStaff('warehouse',true);
      return send(200,await itemWorkflow.operations.record(Number(warehouseAction[1]),warehouseAction[2],actor,input,()=>assertStaff('warehouse',true)));
     }
     if (warehouseInventoryCheck) {
      const actor=await assertStaff('warehouse',true);
      return send(200,await itemWorkflow.operations.recordInventoryCheck(Number(warehouseInventoryCheck[1]),actor,input,()=>assertStaff('warehouse',true)));
     }
     if (warehouseIssue) {
      const actor=await assertStaff('warehouse',true);
      return send(200,await itemWorkflow.operations.recordPreparationIssue(Number(warehouseIssue[1]),actor,input,()=>assertStaff('warehouse',true)));
     }
     // Pembacaan stream body mengandung await: sesi/role dapat dicabut ketika upload.
     // Periksa ulang tepat sebelum perubahan database; jangan gunakan snapshot sesi lama.
     if(loanPath||adminLoanPath) {
      const current=await auth.current(token),role=adminLoanPath?'admin':'student';
      if(!current)return send(401,{error:'Silakan login.'});
      if(current.user.role!==role)return send(403,{error:'Akses ditolak.'});
      if(req.headers['x-csrf-token']!==current.csrf)return send(403,{error:'CSRF tidak valid.'});
      if(adminLoanPath) {
       const id=Number(decision?.[1] ?? roomConfirmationAdmin?.[1] ?? adminIssueResolution?.[1]);
       const itemDetails=decision&&itemWorkflow?await itemWorkflow.adminDetails(id):null;
       const roomRequest=decision&&roomWorkflow?await roomWorkflow.request(id):null;
       const workflow=decision?(itemDetails?itemWorkflow:roomRequest?roomWorkflow:null):null;
       if(decision&&workflow) {
        return send(200,await workflow.change(id,decision[2],Number(current.user.id),input,()=>assertStaff('admin',true)));
       }
       if(adminIssueResolution&&itemWorkflow) {
        return send(200,await itemWorkflow.resolvePreparationIssue(id,adminIssueResolution[2],Number(current.user.id),input,()=>assertStaff('admin',true)));
       }
       if(roomConfirmationAdmin&&roomWorkflow) {
        if(roomConfirmationAdmin[2]==='reissue') {
         const issued=await roomWorkflow.confirmations.reissue(Number(roomConfirmationAdmin[1]),Number(current.user.id),input.reason,()=>assertStaff('admin',true));
         return send(200,issued);
        }
        const result=await roomWorkflow.confirmations.review(Number(roomConfirmationAdmin[1]),Number(current.user.id),input.action,input.note,()=>assertStaff('admin',true));
        return send(200,result);
       }
       if(roomConfirmationAdmin)return send(404,{error:'Pengajuan sewa ruangan tidak ditemukan.'});
       const blocked=decisionReadiness()[decision?.[2]==='approve'?'approval':'rejection'];
       return send(503,{error:'Keputusan belum diaktifkan; prasyarat perlu disepakati dan diverifikasi.',...blocked});
      }
      loanSession=current;
     }
     if(roomConfirmationPublic) {
      const result=path.endsWith('/verify')
       ? await roomWorkflow.confirmations.verify(input,req.socket.remoteAddress)
       : await roomWorkflow.confirmations.submit(input,req.socket.remoteAddress);
      return send(200,result);
     }
    const cookie=`Path=/; HttpOnly; SameSite=Strict${origin.startsWith('https:')?'; Secure':''}`;
    if(path==='/api/login'){ const result=await auth.login(input.email,input.password,input.role,token);res.setHeader('Set-Cookie',`sid=${result.token}; Max-Age=3600; ${cookie}`);return send(200,{user:result.user,csrf:result.csrf}); }
     if(path==='/api/logout'){const current=await auth.current(token);if(!current)return send(401,{error:'Silakan login.'});if(req.headers['x-csrf-token']!==current.csrf)return send(403,{error:'CSRF tidak valid.'});await auth.logout(token);res.setHeader('Set-Cookie',`sid=; Max-Age=0; ${cookie}`);return send(200,{ok:true});}
      if(path==='/api/loans'){
       const assertAuthorized=async()=>{
        const current=await auth.current(token);
        if(!current||current.user.id!==loanSession.user.id)throw loanError(401,'Silakan login.');
        if(current.user.role!=='student')throw loanError(403,'Akses ditolak.');
        if(req.headers['x-csrf-token']!==current.csrf)throw loanError(403,'CSRF tidak valid.');
       };
       const result=await loans.create(Number(loanSession.user.id),req.headers['idempotency-key'],input,assertAuthorized);
       return send(result.replayed?200:201,result);
      }
    return send(404,{error:'Endpoint tidak ditemukan.'});
   }
   if(req.method!=='GET')return send(405,{error:'Metode tidak diizinkan.'});
   const file=resolve(dist,'.'+decodeURIComponent(path));if(!file.startsWith(dist+sep)&&file!==dist)return send(403,{error:'Akses ditolak.'});
   let data; let extension=extname(file);try{data=await readFile(file);}catch{data=await readFile(dist+'/index.html');extension='.html';}
   res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml'})[extension]||'application/octet-stream'});res.end(data);
   }catch(e){send(e.status||([5,6].includes(e.errcode)?503:500),{error:e.status?e.message:'Kesalahan internal server.',...(e.status&&e.fields?{fields:e.fields}:{})});}
 });
}
export async function startServer(env=process.env) {
 const port=Number(env.PORT||3000),host=env.HOST||'0.0.0.0';
 if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT harus berupa angka antara 1 dan 65535.');
 let origin;
 try {
  const parsedOrigin=new URL(env.APP_ORIGIN||env.RENDER_EXTERNAL_URL||`http://127.0.0.1:${port}`);
  if(!['http:','https:'].includes(parsedOrigin.protocol))throw new Error();
  origin=parsedOrigin.origin;
 } catch { throw new Error('APP_ORIGIN harus berupa alamat HTTP atau HTTPS yang valid.'); }
 let db,closePromise=null,closeDatabase=()=>Promise.resolve();
 try {
  if(env.DATABASE_URL) {
   db=openPostgresDb(env.DATABASE_URL);
   await initializePostgres(db);
  } else {
   if(!env.DB_PATH)throw new Error('DATABASE_URL PostgreSQL wajib di hosting. Untuk server lokal persisten, isi DB_PATH.');
   db=openDb(env.DB_PATH);
  }
  const activeDb=db;
  closeDatabase=()=>{
   if(closePromise)return closePromise;
   if(db!==activeDb)return Promise.resolve();
   db=null;
   closePromise=Promise.resolve(activeDb.close?.());
   return closePromise;
  };
  if(isPostgres(db)&&(!env.APP_SECRET||env.APP_SECRET.length<32))throw new Error('APP_SECRET harus disetel sebagai rahasia minimal 32 karakter di hosting.');
  const itemWorkflow=isPostgres(db)?new ItemLoanWorkflow(db,{secret:env.APP_SECRET}):undefined;
  const publicOwner=isPostgres(db)?await getRow(db,"SELECT id_pengguna FROM pengguna WHERE id_pengguna=4 AND email='public-intake@smartlend.local' AND aktif=0"):null;
  let demoRooms;
  if(publicOwner) {
   demoRooms=new Map();
   if(env.PUBLIC_ROOM_IDS_JSON) {
    let configured;
    try { configured=JSON.parse(env.PUBLIC_ROOM_IDS_JSON); } catch { throw new Error('PUBLIC_ROOM_IDS_JSON harus berupa objek JSON berisi nama ruang dan id ruangan.'); }
    if(!configured||typeof configured!=='object'||Array.isArray(configured)||Object.entries(configured).some(([key,value])=>!key||key.length>80||!Number.isSafeInteger(value)||value<1)) throw new Error('PUBLIC_ROOM_IDS_JSON harus memetakan nama ruang ke id ruangan positif.');
    demoRooms=new Map(Object.entries(configured));
   }
  }
  const server=makeServer(db,origin,{itemWorkflow,roomConfirmationSecret:env.APP_SECRET,demoIntakeOwner:publicOwner?Number(publicOwner.id_pengguna):undefined,demoRooms});
  server.once('close',()=>{void closeDatabase();});
  server.once('error',()=>{void closeDatabase();});
  await new Promise((resolveListen,reject)=>{
   server.once('error',reject);
   server.listen(port,host,resolveListen);
  });
  console.log(`SmartLend mendengarkan pada ${host}:${port} (${origin})`);
  return server;
 } catch(error) {
  if(db){const failedDb=db;db=null;await failedDb.close?.();}
  else await closeDatabase();
  throw error;
 }
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 startServer().catch(error=>{console.error(error.message);process.exitCode=1;});
}
