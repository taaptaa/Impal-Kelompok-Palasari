import type { User, UserRole } from './types';
import type { WarehouseItemStage } from './navigation';
import type { VenueId } from './data/campus-venues';
import { checkedAdminList, checkedAdminLoan, checkedDecisions, checkedStats, checkedSchedule, scheduleChunks, mergeSegments } from './loan-read-models.mjs';
import { ACKNOWLEDGEMENT_VERSION, ACKNOWLEDGEMENT_TEXT, FORM_LIMITS, validSavedFormDetails, type FormDetailsInput, type SavedFormDetails } from './loan-form-validation.mjs';
export type { FormDetailsInput, SavedFormDetails } from './loan-form-validation.mjs';

export class ApiError extends Error {
  constructor(message: string, public status: number, public fields: Record<string,string> = {}) { super(message); }
}

async function jsonResponse(response: Response) {
  const data = await response.json().catch(() => null);
  if (!data) throw new Error('Server API tidak dapat dihubungi atau respons tidak valid.');
  if (!response.ok) throw new ApiError(data.error || 'Server tidak dapat memproses permintaan.',response.status,data.fields);
  return data;
}

function verifiedSession(data: unknown): { user: User; csrf: string } {
  const session = data as { user?: User; csrf?: string } | null;
  const user = session?.user;
  if (!user || typeof user.id !== 'string' || !user.id || typeof user.name !== 'string' || typeof user.email !== 'string'
    || !['student', 'admin', 'warehouse'].includes(user.role) || typeof session?.csrf !== 'string' || !session.csrf) {
    throw new Error('Respons sesi backend tidak valid. Akses belum diberikan.');
  }
  return { user, csrf: session.csrf };
}

export async function currentSession(): Promise<{ user: User; csrf: string } | null> {
  const response = await fetch('/api/me', { credentials: 'same-origin' });
  if (response.status === 401) return null;
  return verifiedSession(await jsonResponse(response));
}

export async function login(email: string, password: string, role: UserRole): Promise<User> {
  const response = await fetch('/api/login', {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, role }),
  });
  return verifiedSession(await jsonResponse(response)).user;
}

export async function logout(): Promise<void> {
  const session = await currentSession();
  if (!session) return;
  const response = await fetch('/api/logout', {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': session.csrf },
    body: '{}',
  });
  await jsonResponse(response);
}

export interface CatalogItem {
  id_barang: number;
  kode_barang: string;
  nama_barang: string;
  jenis: 'portabel' | 'tetap';
  satuan: string;
  stok_total: number;
  inventory?: {available:number;borrowed:number;damaged:number;missing:number;serviceable:number;verification:'unverified'};
}

export interface CatalogRoom {
  id_ruangan: number;
  kode_ruangan: string;
  nama_ruangan: string;
  kapasitas: number;
  lokasi: string;
  status_operasional: 'aktif' | 'perawatan';
  fasilitas?: { id_barang: number; nama_barang: string; satuan: string; jumlah: number }[];
}

export async function getCatalog(signal?:AbortSignal): Promise<{ barang: CatalogItem[]; ruangan: CatalogRoom[] }> {
  return jsonResponse(await fetch('/api/catalog',{credentials:'same-origin',signal}));
}

export interface LoanInput {
  items: { itemId: number; quantity: number }[];
  startsAt: string;
  endsAt: string;
  reason: string;
  details?: FormDetailsInput;
}
export interface SavedLoan {
  id: number;
  number: string;
  startsAt: string;
  endsAt: string;
  reason: string;
  status: 'menunggu' | 'disetujui' | 'ditolak' | 'dipinjam' | 'selesai' | 'dibatalkan';
  createdAt: string | null;
  borrower: { name: string; email: string; role: 'student' | 'public'; type?: 'student' | 'staff' };
  items: { itemId: number; code: string; name: string; unit: string; quantity: number }[];
  totalTypes: number;
  totalUnits: number;
  details?: SavedFormDetails;
  trackingToken?: string;
}
function verifiedLoan(loan: SavedLoan): SavedLoan {
  if (!loan || !Number.isSafeInteger(loan.id) || loan.id<1 || typeof loan.number!=='string' || !loan.number || !Array.isArray(loan.items) || !loan.borrower || !['menunggu','disetujui','ditolak','dipinjam','selesai','dibatalkan'].includes(loan.status)) throw new Error('Respons pengajuan tidak valid. Periksa Peminjaman Saya sebelum mencoba lagi.');
  if(loan.details!==undefined&&!validSavedFormDetails(loan.details))throw new Error('Respons field tambahan tidak valid. Periksa Peminjaman Saya.');
  return loan;
}
export interface LoanFormOptions {contract:'loan-form-v1';additionalFields:boolean;state:'ready'|'BLOCKED';reason:string|null;limits:typeof FORM_LIMITS;acknowledgement:{version:string;text:string;legalTerms:false};documents:{state:'BLOCKED'}}
export const legacyFormOptions:LoanFormOptions={contract:'loan-form-v1',additionalFields:false,state:'BLOCKED',reason:'backend_not_updated',limits:FORM_LIMITS,acknowledgement:{version:ACKNOWLEDGEMENT_VERSION,text:ACKNOWLEDGEMENT_TEXT,legalTerms:false},documents:{state:'BLOCKED'}};
export async function getLoanFormOptions(signal?:AbortSignal):Promise<LoanFormOptions> {
  const response=await fetch('/api/loans/form-options',{credentials:'same-origin',signal});
  // A running older backend supports the unchanged base form, not the extension.
  if(response.status===404)return legacyFormOptions;
  const data=await jsonResponse(response);
  if(data?.contract!=='loan-form-v1'||typeof data.additionalFields!=='boolean'||data.state!==(data.additionalFields?'ready':'BLOCKED')||data.acknowledgement?.version!==ACKNOWLEDGEMENT_VERSION||data.acknowledgement?.text!==ACKNOWLEDGEMENT_TEXT||data.acknowledgement?.legalTerms!==false||data.documents?.state!=='BLOCKED'||Object.entries(FORM_LIMITS).some(([key,value])=>data.limits?.[key]!==value))throw new Error('Kontrak form tambahan tidak valid; field tidak diaktifkan.');
  return data;
}
export async function createLoan(input: LoanInput, key: string, expectedUserId: string): Promise<SavedLoan> {
  const session = await currentSession();
  if (!session) throw new ApiError('Sesi berakhir. Silakan login kembali.',401);
  if (session.user.role!=='student' || session.user.id!==expectedUserId) throw new ApiError('Identitas sesi berubah. Muat ulang halaman dan periksa akun Anda.',403);
  const data = await jsonResponse(await fetch('/api/loans',{
    method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':session.csrf,'Idempotency-Key':key},body:JSON.stringify(input),
  }));
  return verifiedLoan(data.loan);
}
export interface DemoStaffAccount {
  role:'admin'|'warehouse';
  label:string;
  email:string;
  password:string;
}
export async function getPublicIntakeOptions(signal: AbortSignal): Promise<{enabled:boolean;documents:boolean;staffAccounts?:DemoStaffAccount[]}> {
  const response = await fetch('/api/public-loans', { signal });
  if (!response.ok) return {enabled:false,documents:false};
  const result=await response.json();
  const staffAccounts=Array.isArray(result.staffAccounts)
    ? result.staffAccounts.filter((account:unknown):account is DemoStaffAccount=>{
      if(!account||typeof account!=='object')return false;
      const {role,label,email,password}=account as Partial<DemoStaffAccount>;
      return (role==='admin'||role==='warehouse')&&typeof label==='string'&&typeof email==='string'&&typeof password==='string';
    })
    : undefined;
  return {enabled:result.enabled===true,documents:result.documents===true,staffAccounts};
}
export type LoanDocuments = Partial<Record<'identity'|'proposal',File>>;
const uploadTypes:Record<string,string>={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
export const loanDocumentType=(file:File)=>file.type||uploadTypes[file.name.split('.').at(-1)?.toLowerCase()??'']||'';
async function encodeDocument(file:File) {
  const base64=await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result).split(',')[1]);
    reader.onerror=()=>reject(new Error('Dokumen gagal dibaca. Pilih file kembali.'));
    reader.readAsDataURL(file);
  });
  return {name:file.name,type:loanDocumentType(file),base64};
}
export type ItemBorrowerType = 'student' | 'staff';
export async function createPublicLoan(input: LoanInput, borrower: { name: string; email: string; type: ItemBorrowerType }, key: string, files?:LoanDocuments): Promise<SavedLoan> {
  const documents=files?Object.fromEntries(await Promise.all(Object.entries(files).map(async ([kind,file])=>[kind,await encodeDocument(file)]))):undefined;
  const response = await fetch('/api/public-loans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ ...input, borrower, documents }),
  });
  return verifiedLoan((await jsonResponse(response)).loan);
}
export interface PublicLoanStatus {
  number:string;
  status:SavedLoan['status'];
  ready:boolean;
  reason:string|null;
}
export async function getPublicLoanStatus(token:string,signal?:AbortSignal):Promise<PublicLoanStatus> {
  return jsonResponse(await fetch('/api/public-loans/status',{headers:{Authorization:`Bearer ${token}`},signal}));
}
export interface DemoRoomRentalInput extends Pick<LoanInput, 'details'> {
  venue: VenueId;
  roomCode?: string;
  mode: 'public' | 'student';
  participants: number;
  startsAt: string;
  endsAt: string;
  reason: string;
  borrower: { name: string; email: string };
}
export async function getRoomRentalDemo(signal: AbortSignal) {
  const response = await fetch('/api/public-room-rentals', { signal });
  if (!response.ok) return {enabled:false,studentDocuments:false,sharedVenues:false};
  const options=await response.json();
  return {enabled:options.enabled===true,studentDocuments:options.studentDocuments===true,sharedVenues:options.sharedVenues===true};
}
export async function createDemoRoomRental(input: DemoRoomRentalInput, key: string, files?:LoanDocuments): Promise<SavedLoan> {
  const documents=files?Object.fromEntries(await Promise.all(Object.entries(files).map(async ([kind,file])=>[kind,await encodeDocument(file)]))):undefined;
  const response = await fetch('/api/public-room-rentals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({...input,documents}),
  });
  return verifiedLoan((await jsonResponse(response)).loan);
}
export async function getMyLoans(): Promise<SavedLoan[]> {
  const data = await jsonResponse(await fetch('/api/loans/mine',{credentials:'same-origin'}));
  if (!Array.isArray(data.loans)) throw new Error('Daftar pengajuan tidak valid.');
  return data.loans.map(verifiedLoan);
}
export async function getLoan(id: number): Promise<SavedLoan> {
  const data = await jsonResponse(await fetch(`/api/loans/${id}`,{credentials:'same-origin'}));
  return verifiedLoan(data.loan);
}

export interface DecisionGate { state:'BLOCKED'; code:string; blockers:string[] }
export interface DecisionReadiness { approval:DecisionGate; rejection:DecisionGate; itemWorkflow?:boolean; roomWorkflow?:boolean }
export interface ItemLoanAdminDetails {
  files:{kind:'identity'|'proposal';name:string}[];
  events:{action:'approve'|'reject'|'ready'|'pickup'|'return';at:string;reason:string|null}[];
  inventory:(StaffInventoryItem&{requested:number;availableForPeriod:number})[];
  issues:PreparationIssue[];
}
export interface RoomLoanAdminDetails {
  requestMode:'public'|'student';
  decision:{action:'approve'|'reject';at:string;reason:string|null;tariff:number|null;paymentInstruction:string|null}|null;
}
export type WarehouseItemLoan = Pick<SavedLoan,'id'|'number'|'status'|'startsAt'|'endsAt'> & {
  borrowerName:string;ready:boolean;hasOpenIssue?:boolean;items:WarehouseItem[];version?:number;issues?:PreparationIssue[];
  history?:{id:number;action:WarehouseItemAction;at:string;actor:string;items:{name:string;quantity:number;damaged:number;note:string}[]}[];
};
export type WarehouseItem = Pick<SavedLoan['items'][number],'itemId'|'name'|'quantity'|'unit'> &
  Partial<{prepared:number;handed:number;good:number;damaged:number;missing:number}>;
export interface WarehouseItemLoanSummary {needsPreparation:number;readyPickup:number;borrowed:number;overdue:number}
export interface WarehouseItemLoanList {loans:WarehouseItemLoan[];hasMore:boolean;total?:number;conditionTracking?:boolean;asOf?:string;summary?:WarehouseItemLoanSummary}
export interface StaffInventoryItem {
  itemId:number;code:string;name:string;unit:string;stockTotal:number;borrowed:number;
  damaged:number;missing:number;serviceable:number;available:number;
  verification:'checked'|'ledger_only';
  report:{id:string;at:string;staffId:number;staffName:string;good:number;damaged:number;missing:number;borrowed:number;note:string}|null;
}
export interface StaffInventorySnapshot {verification:'warehouse_records';asOf:string;items:StaffInventoryItem[]}
export type WarehouseItemAction='ready'|'pickup'|'return'|'loss';
export interface WarehouseActionInput {
  requestKey:string;
  version:number;
  verified:boolean;
  items:{itemId:number;quantity:number;damaged:number;note:string}[];
}
export interface InventoryCheckInput {requestKey:string;good:number;damaged:number;note:string}
export interface PreparationIssue {
  id:string;at:string;status:'menunggu_admin'|'ditindaklanjuti';actor:string;outcome:'lanjut'|'dibatalkan'|null;
  resolution:string|null;resolvedAt:string|null;adminActor:string|null;
  items:{itemId:number;name:string;unit:string;requested:number;good:number;damaged:number;shortfall:number;note:string}[];
}
export interface PreparationIssueInput {
  requestKey:string;items:{itemId:number;good:number;damaged:number;note:string}[];
}
export interface AdminLoan extends Omit<SavedLoan,'borrower'> {
  borrower:{id:number;name:string;email:string;role:UserRole|'public'};
  admin:{id:number;name:string}|null;
  room:{roomId:number|null;venueId?:VenueId;code:string;name:string;participants:number;requestMode?:'public'|'student'|null}|null;
}
export interface AdminPagination { total:number; limit:number; offset:number; hasMore:boolean }
export interface StaffNotification {
  id:number;loanId:number;number:string;title:string;message:string;createdAt:string;read:boolean;
}
export interface WarehouseRoomRental extends Pick<SavedLoan, 'id' | 'number' | 'startsAt' | 'endsAt' | 'reason' | 'status'> {
  borrowerName: string;
  borrowerPhone?: string | null;
  room: NonNullable<AdminLoan['room']>;
  roomHandover?: RoomHandoverDetails;
}
export interface RoomHandoverRecord {
  stage:'serah'|'kembali';
  at:string;
  condition:'baik'|'perlu_diperiksa'|'belum_dapat_dipastikan';
  facilities:'lengkap'|'perlu_diperiksa'|'belum_dapat_dipastikan';
  notes:string|null;
  staffName:string;
}
export interface RoomHandoverDetails {handover:RoomHandoverRecord|null;returned:RoomHandoverRecord|null}
export type RoomHandoverAction='handover'|'return';
export interface RoomHandoverInput {
  verified:boolean;
  condition:RoomHandoverRecord['condition'];
  facilities:RoomHandoverRecord['facilities'];
  notes:string;
}
export interface WarehouseRoomRentalList { loans: WarehouseRoomRental[]; pagination: AdminPagination; asOf?:string }
export interface AdminLoanList { loans:AdminLoan[]; pagination:AdminPagination; asOf:string }
export interface AdminLoanStats {
  total:number;
  byStatus:Record<SavedLoan['status'],number>;
  itemUnitsByStatus:Record<SavedLoan['status'],number>;
  roomLoansByStatus:Record<SavedLoan['status'],number>;
  decisions:DecisionReadiness;
  asOf:string;
}
export interface AdminReadFilter { status?:SavedLoan['status'];kind?:'barang'|'ruangan';itemId?:number;startsAt?:string;endsAt?:string }
export interface ScheduleResource { type:'item'|'room';id:number }
export interface SchedulePeriod { startsAt:string;endsAt:string }
export interface RecordedSegment extends SchedulePeriod { recordedQuantity:number }
export interface ScheduleAllocationItem { itemId:number;name:string;unit:string;quantity:number }
export interface ScheduleAllocation extends SchedulePeriod {
  reference:string;
  status:'disetujui'|'dipinjam';
  items:ScheduleAllocationItem[];
}
export interface ScheduleResponse {
  resource:ScheduleResource & {code:string;name:string;unit?:string;operationalStatus?:string};
  period:SchedulePeriod;
  interval:'[startsAt,endsAt)';scope:'direct_details_only';timeBasis:'sqlite_utc_legacy_unverified';
  segments:RecordedSegment[];
  borrowedQuantityPendingReconciliation:number;
  availability:{verification:'unverified';availableQuantity:null;blockers:string[]};
  inventory?:{capacity:number;stockTotal?:number;borrowed?:number;available?:number};
  allocations?:ScheduleAllocation[];
  asOf:string;
}
function query(values:Record<string,string|number|undefined>) {
  return new URLSearchParams(Object.entries(values).filter(([,value])=>value!==undefined).map(([key,value])=>[key,String(value)])).toString();
}
async function readJson(path:string,signal?:AbortSignal) {
  return jsonResponse(await fetch(path,{credentials:'same-origin',signal}));
}
export async function getWarehouseRoomRentals(offset: number, signal: AbortSignal, limit=100): Promise<WarehouseRoomRentalList | null> {
  try {
    return await readJson('/api/warehouse/room-rentals?' + query({limit, offset}), signal);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
export const processRoomHandover=(id:number,action:RoomHandoverAction,input:RoomHandoverInput)=>
  updateItemLoan(`/api/warehouse/room-rentals/${id}/${action}`,'warehouse',input);
export async function getAdminLoans(filter:AdminReadFilter,limit=10,offset=0,signal?:AbortSignal):Promise<AdminLoanList> {
  return checkedAdminList(await readJson('/api/admin/loans?'+query({...filter,limit,offset}),signal));
}
export async function getAdminLoanStats(filter:AdminReadFilter,signal?:AbortSignal):Promise<AdminLoanStats> {
  return checkedStats(await readJson('/api/admin/loans/stats?'+query({...filter}),signal));
}
export async function getAdminReadiness(signal?:AbortSignal):Promise<DecisionReadiness> {
  return checkedDecisions((await readJson('/api/admin/loans/readiness',signal)).decisions);
}
function checkedItemLoanDetails(value:unknown):ItemLoanAdminDetails|null|undefined {
  if(value===undefined||value===null)return value;
  if(typeof value!=='object'||Array.isArray(value))throw new Error('Rincian pengajuan barang dari server tidak valid. Muat ulang detail.');
  const data=value as Partial<ItemLoanAdminDetails>;
  if(!Array.isArray(data.files)||!Array.isArray(data.events)||!Array.isArray(data.inventory)||
    (data.issues!==undefined&&!Array.isArray(data.issues))) {
    throw new Error('Rincian pengajuan barang belum lengkap. Muat ulang detail.');
  }
  return {...data,issues:data.issues??[]} as ItemLoanAdminDetails;
}
export async function getAdminLoan(id:number,signal?:AbortSignal):Promise<{loan:AdminLoan;decisions:DecisionReadiness;asOf:string;itemWorkflow?:ItemLoanAdminDetails|null;roomWorkflow?:RoomLoanAdminDetails|null;roomDocuments?:ItemLoanAdminDetails['files']}> {
  const data=await readJson(`/api/admin/loans/${id}`,signal);
  return {loan:checkedAdminLoan(data.loan),decisions:checkedDecisions(data.decisions),asOf:data.asOf,itemWorkflow:checkedItemLoanDetails(data.itemWorkflow),roomWorkflow:data.roomWorkflow,roomDocuments:data.roomDocuments};
}
export async function getStaffNotifications(signal?:AbortSignal):Promise<StaffNotification[]> {
  const data=await readJson('/api/staff/notifications',signal);
  if(!Array.isArray(data.notifications))throw new Error('Daftar notifikasi pengelola tidak valid.');
  return data.notifications.map((notification:StaffNotification)=>{
    if(!notification||!Number.isSafeInteger(notification.id)||notification.id<1||!Number.isSafeInteger(notification.loanId)||notification.loanId<1||
      typeof notification.number!=='string'||typeof notification.title!=='string'||typeof notification.message!=='string'||
      typeof notification.createdAt!=='string'||!Number.isFinite(Date.parse(notification.createdAt))||typeof notification.read!=='boolean') {
      throw new Error('Rincian notifikasi pengelola tidak valid.');
    }
    return notification;
  });
}
export async function markStaffNotificationRead(id:number):Promise<void> {
  if(!Number.isSafeInteger(id)||id<1)throw new Error('Notifikasi tidak valid.');
  const session=await currentSession();
  if(!session||!['admin','warehouse'].includes(session.user.role))throw new ApiError('Sesi pengelola berakhir. Silakan masuk kembali.',401);
  await jsonResponse(await fetch(`/api/staff/notifications/${id}/read`,{
    method:'POST',credentials:'same-origin',headers:{'X-CSRF-Token':session.csrf},
  }));
}
async function updateItemLoan(path:string,role:'admin'|'warehouse',input:object) {
  const session=await currentSession();
  if(!session)throw new ApiError('Sesi berakhir. Silakan masuk kembali.',401);
  if(session.user.role!==role)throw new ApiError('Peran akun sudah berubah.',403);
  return jsonResponse(await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':session.csrf},body:JSON.stringify(input)}));
}
export const decideItemLoan=(id:number,action:'approve'|'reject',reason:string,options:{reasonType?:'other'|'inventory';reportIds?:string[]}={})=>
  updateItemLoan(`/api/admin/loans/${id}/${action}`,'admin',{reason,...options});
export const decideRoomLoan=(id:number,action:'approve'|'reject',input:{reason?:string;tariff?:number;paymentInstruction?:string})=>
  updateItemLoan(`/api/admin/loans/${id}/${action}`,'admin',input);
export const processItemLoan=(id:number,action:WarehouseItemAction,input?:WarehouseActionInput)=>
  updateItemLoan(`/api/warehouse/item-loans/${id}/${action}`,'warehouse',input??{});
export const recordInventoryCheck=(itemId:number,input:InventoryCheckInput)=>(
  updateItemLoan(`/api/warehouse/inventory/${itemId}/verify`,'warehouse',input)
);
export const reportPreparationIssue=(id:number,input:PreparationIssueInput)=>(
  updateItemLoan(`/api/warehouse/item-loans/${id}/preparation-issue`,'warehouse',input)
);
export const resolvePreparationIssue=(id:number,issueId:string,input:{outcome:'lanjut'|'dibatalkan';note:string})=>(
  updateItemLoan(`/api/admin/loans/${id}/preparation-issues/${encodeURIComponent(issueId)}/resolve`,'admin',input)
);
export async function getWarehouseItemLoans(offset:number,stage:WarehouseItemStage,signal:AbortSignal,search='',status='all'):Promise<WarehouseItemLoanList|null> {
  try { return await readJson('/api/warehouse/item-loans?'+query({offset,stage,q:search||undefined,status:status==='all'?undefined:status}),signal); }
  catch(error) { if(error instanceof ApiError&&error.status===404)return null; throw error; }
}
export async function getStaffInventorySnapshot(signal?:AbortSignal):Promise<StaffInventorySnapshot> {
  const data=await readJson('/api/staff/inventory',signal);
  if(data?.verification!=='warehouse_records'||typeof data.asOf!=='string'||!Number.isFinite(Date.parse(data.asOf))||!Array.isArray(data.items))throw new Error('Ringkasan stok dari server tidak valid.');
  for(const item of data.items) {
    if(!item||![item.itemId,item.stockTotal,item.borrowed,item.damaged,item.missing,item.serviceable,item.available].every(value=>Number.isSafeInteger(value)&&value>=0)||
      !['code','name','unit'].every(key=>typeof item[key]==='string')||item.serviceable>item.stockTotal||item.available>item.serviceable||
      !['checked','ledger_only'].includes(item.verification)||
      (item.report!==null&&(!item.report||typeof item.report.id!=='string'||typeof item.report.staffName!=='string'||!Number.isFinite(Date.parse(item.report.at))||
        ![item.report.good,item.report.damaged,item.report.missing,item.report.borrowed].every(value=>Number.isSafeInteger(value)&&value>=0))))throw new Error('Rincian stok dari server tidak valid.');
  }
  return data as StaffInventorySnapshot;
}
export function availableQuantity(item:CatalogItem) {
  return item.inventory?.available ?? item.stok_total;
}
export async function getSchedule(resource:ScheduleResource,period:SchedulePeriod,signal?:AbortSignal):Promise<ScheduleResponse> {
  const parts=await Promise.all(scheduleChunks(period.startsAt,period.endsAt).map(async chunk=>{
    const suffix=query({...chunk,[resource.type==='item'?'itemId':'roomId']:resource.id});
    return checkedSchedule(await readJson('/api/schedule?'+suffix,signal),resource,chunk);
  }));
  // Each part is a separate read snapshot. Do not sum the reconciliation indicator.
  const inventory=parts[0].inventory;
  if(parts.some(part=>part.inventory?.capacity!==inventory?.capacity||part.inventory?.stockTotal!==inventory?.stockTotal||part.inventory?.borrowed!==inventory?.borrowed||part.inventory?.available!==inventory?.available))throw new Error('Stok berubah saat kalender dimuat. Muat ulang jadwal.');
  const allocationsByReference=new Map<string,ScheduleAllocation>();
  for(const allocation of parts.flatMap(part=>part.allocations??[])) {
    const prior=allocationsByReference.get(allocation.reference);
    if(prior&&JSON.stringify(prior)!==JSON.stringify(allocation))throw new Error('Jadwal berubah saat kalender dimuat. Muat ulang jadwal.');
    allocationsByReference.set(allocation.reference,allocation);
  }
  const allocations=parts.some(part=>part.allocations!==undefined)
    ?[...allocationsByReference.values()].sort((left,right)=>left.startsAt.localeCompare(right.startsAt)||left.endsAt.localeCompare(right.endsAt))
    :undefined;
  const hasAllocationDetails=parts.some(part=>part.allocations!==undefined);
  return {...parts[0],period,segments:mergeSegments(parts),...(hasAllocationDetails?{allocations:allocations??[]}:{}),borrowedQuantityPendingReconciliation:Math.max(...parts.map(part=>part.borrowedQuantityPendingReconciliation)),asOf:parts.map(part=>part.asOf).sort()[0]};
}
