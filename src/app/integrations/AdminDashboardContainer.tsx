import { useEffect, useRef, useState } from 'react';
import { getAdminLoans, getAdminLoanStats, getAdminLoan, getAdminReadiness, type DecisionReadiness, type SavedLoan } from '../api';
import { ItemLoanDecision } from './ItemLoanDecision';
import { RoomLoanDecision } from './RoomLoanDecision';
import { ReadOnlyAdminDashboard } from '../screens/AdminDashboard';
import type { AdminOverview, RemoteView } from '../components/loans/view-contracts';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { campusTime, loanStatusLabels } from '../components/LoanSummary';
import { toast } from 'sonner';
import { LoanFormDetails } from '../components/LoanFormDetails';
import { whatsappDecisionLink } from '../admin-whatsapp.mjs';
import { officialRoomTariff } from '../room-rental-tariffs.mjs';
import { StaffInventoryPanel } from './StaffInventoryPanel';
import { displayInventoryCode, displayInventoryName } from '../data/inventory-display';
import type { AdminScreen } from '../navigation';

const blockers:Record<string,string>={capacity_baseline_unverified:'Baseline stok layak pinjam belum diverifikasi.',facility_allocation_policy_unresolved:'Kebijakan alokasi fasilitas ruangan belum disepakati.',return_reconciliation_unverified:'Kondisi dan pengembalian belum direkonsiliasi.',allocation_completeness_unverified:'Kelengkapan alokasi belum terbukti.',legacy_time_zone_unverified:'Zona waktu transaksi legacy belum diverifikasi.',atomic_allocation_contract_missing:'Kontrak alokasi atomik belum diterapkan.',decision_audit_contract_missing:'Kontrak audit keputusan belum diterapkan.'};
export function AdminDashboardContainer({screen}:{screen:AdminScreen}) {
  const [status,setStatus]=useState('all'),[itemOffset,setItemOffset]=useState(0),[roomOffset,setRoomOffset]=useState(0),[limit,setLimit]=useState(10),[retry,setRetry]=useState(0);
  const key=`${status}:${itemOffset}:${roomOffset}:${limit}`;
  const previousQuery=useRef('');
  const [state,setState]=useState<{key:string;view:RemoteView<AdminOverview>}>({key:'',view:{state:'loading'}});
  const [gates,setGates]=useState<DecisionReadiness|null>(null);
  const [selected,setSelected]=useState<number|null>(null),[detailRetry,setDetailRetry]=useState(0);
  const detailKey=`${selected}:${detailRetry}`;
  const [detail,setDetail]=useState<{key:string;view:RemoteView<Awaited<ReturnType<typeof getAdminLoan>>>}>({key:'',view:{state:'loading'}});
  const [saving,setSaving]=useState(false);
  useEffect(()=>{
    const refresh=()=>{if(document.visibilityState==='visible')setRetry(value=>value+1);};
    const timer=window.setInterval(refresh,10_000);
    document.addEventListener('visibilitychange',refresh);
    return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};
  },[]);
  useEffect(()=>{
    const controller=new AbortController();let active=true;
    const filter=status==='all'?{}:{status:status as SavedLoan['status']};
    if(previousQuery.current!==key){previousQuery.current=key;setState({key,view:{state:'loading'}});setGates(null);}
    Promise.all([
      getAdminLoans({...filter,kind:'barang'},limit,itemOffset,controller.signal),
      getAdminLoans({...filter,kind:'ruangan'},limit,roomOffset,controller.signal),
      getAdminLoanStats(filter,controller.signal),getAdminReadiness(controller.signal),
    ]).then(([itemList,roomList,stats,decisions])=>{
      if(!active)return;
      setGates(decisions);
      const toRows=(loans:typeof itemList.loans)=>loans.map(loan=>({id:loan.id,number:loan.number,borrowerName:loan.borrower.name,startsAt:loan.startsAt,endsAt:loan.endsAt,status:loan.status,reason:loan.reason,itemSummary:[...loan.items.map(item=>`${displayInventoryCode(item.code)} · ${displayInventoryName(item.name)}: ${item.quantity} ${item.unit}`),...(loan.room?[`${loan.room.code} · ${loan.room.name}: ${loan.room.participants} peserta`]:[])].join('; ')||'Tidak ada detail barang atau ruangan',createdAt:loan.createdAt,totalTypes:loan.totalTypes,totalUnits:loan.totalUnits}));
      setState({key,view:{state:'ready',data:{statistics:{total:stats.total,waiting:stats.byStatus.menunggu,approved:stats.byStatus.disetujui,active:stats.byStatus.dipinjam,completed:stats.byStatus.selesai,rejected:stats.byStatus.ditolak,cancelled:stats.byStatus.dibatalkan},itemRequests:toRows(itemList.loans),roomRequests:toRows(roomList.loans),itemPagination:itemList.pagination,roomPagination:roomList.pagination,asOf:stats.asOf}}});
    }).catch(failure=>{if(active)setState({key,view:{state:'error',message:failure instanceof Error?failure.message:'Data Admin gagal dimuat.'}});});
    return()=>{active=false;controller.abort();};
  },[key,retry]);
  useEffect(()=>{
    if(selected===null)return;
    const controller=new AbortController();let active=true;
    setDetail({key:detailKey,view:{state:'loading'}});
    getAdminLoan(selected,controller.signal).then(data=>{if(active){setDetail({key:detailKey,view:{state:'ready',data}});setGates(data.decisions);}}).catch(failure=>{if(active)setDetail({key:detailKey,view:{state:'error',message:failure instanceof Error?failure.message:'Detail gagal dimuat.'}});});
    return()=>{active=false;controller.abort();};
  },[detailKey]);
  const detailView=detail.key===detailKey?detail.view:{state:'loading' as const};
  const workflow=detailView.state==='ready'?detailView.data.itemWorkflow:null;
  const roomWorkflow=detailView.state==='ready'?detailView.data.roomWorkflow:null;
  const roomDocuments=detailView.state==='ready'?detailView.data.roomDocuments:undefined;
  const loan=detailView.state==='ready'?detailView.data.loan:null;
  const decided=loan?.status==='disetujui'||loan?.status==='ditolak';
  const roomDecision=roomWorkflow?.decision;
  const canNotify=loan&&decided&&(!loan.room||!!roomDecision);
  const whatsappRoomTariff=loan?.room&&roomWorkflow?.requestMode==='public'
    ? roomDecision?.tariff??officialRoomTariff(loan.room)
    : roomDecision?.tariff;
  const whatsappLink=canNotify&&whatsappDecisionLink({
    phone:loan.details?.phone,
    number:loan.number,
    status:loan.status,
    rejectionReason:roomDecision?.reason??workflow?.events.find(event=>event.action==='reject')?.reason,
    room:loan.room&&roomWorkflow&&roomDecision ? {
      venueId:loan.room.venueId,code:loan.room.code,name:loan.room.name,requestMode:roomWorkflow.requestMode,
      period:`${campusTime(loan.startsAt)} – ${campusTime(loan.endsAt)}`,
      tariff:whatsappRoomTariff,paymentInstruction:roomDecision.paymentInstruction,
    } : undefined,
  });
  const notification=canNotify&&(whatsappLink
    ? <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <a href={whatsappLink} target="_blank" rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center rounded-lg border border-emerald-800 px-3 font-semibold text-emerald-900 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2">
        Siapkan Pesan WhatsApp
      </a>
      <span className="text-xs text-slate-600">{loan.room&&loan.status==='disetujui'
        ? roomWorkflow?.requestMode==='public'
          ? whatsappRoomTariff==null
            ? 'Draf memuat jadwal, Google Maps, nomor OVO, dan rekening SeaBank. Peminjam diminta menunggu nominal tarif sebelum membayar.'
            : 'Draf memuat jadwal, tarif per sekali pakai, nomor OVO, rekening SeaBank, dan Google Maps.'
          : 'Draf memuat jadwal dan lokasi Kantor Operasional di Google Maps. Tinjau, lalu kirim dari WhatsApp.'
        : 'Tinjau pesan, lalu tekan Kirim di WhatsApp.'}</span>
    </div>
    : <p className="text-xs text-slate-600">{loan.details?.phone
      ? 'Nomor telepon belum sesuai format WhatsApp. Gunakan nomor seluler Indonesia atau awali nomor internasional dengan +.'
      : 'Nomor telepon peminjam belum tercatat untuk WhatsApp.'}</p>);
  const refreshDecision=()=>{setDetailRetry(value=>value+1);setRetry(value=>value+1);};
  return <>
    <ReadOnlyAdminDashboard screen={screen} source={state.key===key?state.view:{state:'loading'}} filterStatus={status} onStatusChange={value=>{setStatus(value);setItemOffset(0);setRoomOffset(0);}} onPageChange={(kind,value)=>kind==='barang'?setItemOffset(value):setRoomOffset(value)} onPageSizeChange={value=>{setLimit(value);setItemOffset(0);setRoomOffset(0);}} onDetail={id=>{toast.dismiss();setSelected(id);}} onRetry={()=>setRetry(value=>value+1)} itemWorkflow={gates?.itemWorkflow||gates?.roomWorkflow} inventoryPanel={<StaffInventoryPanel/>} />
    {screen!=='admin-inventory'&&!gates?.itemWorkflow&&!gates?.roomWorkflow&&<section className="sl-admin-shell sl-admin-readiness" aria-label="Prasyarat keputusan Admin">
      <details>
        <summary>Prasyarat persetujuan dan penolakan</summary>
        {gates && <ul>{[...new Set([...gates.approval.blockers,...gates.rejection.blockers])].map(code=><li key={code}>{blockers[code]??code}</li>)}</ul>}
      </details>
    </section>}
    <Dialog open={selected!==null} onOpenChange={open=>{if(!open&&!saving)setSelected(null);}}><DialogContent className="bg-white rounded-2xl p-5 overflow-y-auto" style={{width:'min(760px, calc(100vw - 32px))',maxWidth:'none',maxHeight:'calc(100dvh - 32px)',overflowWrap:'anywhere'}} onOpenAutoFocus={event=>{event.preventDefault();document.querySelector<HTMLElement>('[data-admin-detail-title]')?.focus({preventScroll:true});}}>
      <DialogHeader><DialogTitle tabIndex={-1} data-admin-detail-title>Detail Pengajuan Admin</DialogTitle><DialogDescription>Tinjau data peminjam, jadwal, dan rincian pengajuan.</DialogDescription></DialogHeader>
      {detailView.state==='loading'&&<p role="status">Memuat detail...</p>}
      {detailView.state==='error'&&<div role="alert"><p>{detailView.message}</p><button type="button" onClick={()=>setDetailRetry(value=>value+1)} className="underline min-h-11">Coba Muat Detail Lagi</button></div>}
      {loan&&<article data-admin-receipt={loan.id} className="space-y-4 text-sm">
        <h3 className="font-bold text-lg">{loan.number}</h3><p>{loanStatusLabels[loan.status]}</p>
        <p>{loan.borrower.name} · {loan.borrower.email}</p><p>Diajukan: {campusTime(loan.createdAt)}</p>
        <p>{campusTime(loan.startsAt)} → {campusTime(loan.endsAt)}</p><p className="whitespace-pre-wrap">Keperluan: {loan.reason}</p>
        {loan.items.length > 0 && <>
          <ul className="divide-y">{loan.items.map(item=><li key={item.itemId} className="py-3">{displayInventoryCode(item.code)} — {displayInventoryName(item.name)}: {item.quantity} {item.unit}</li>)}</ul>
          <p>{loan.totalTypes} jenis barang · {loan.totalUnits} unit barang</p>
        </>}
        {loan.room&&<p><strong>Ruangan</strong> {loan.room.name} · {loan.room.participants} peserta
          {loan.room.requestMode && (loan.room.requestMode === 'student' ? ' · Pinjam Mahasiswa' : ' · Sewa Umum')}</p>}
        <p>Admin tercatat: {loan.admin?.name??'Belum tercatat'}.</p>
        {loan.borrower.type&&<p>Jenis peminjam: <strong>{loan.borrower.type==='student'?'Mahasiswa Tel-U':'Dosen/Pegawai Tel-U'}</strong></p>}
        <LoanFormDetails details={loan.details} borrowerType={loan.borrower.type} room={!!loan.room && !loan.items.length} phoneAction={!loan.room&&notification} />
        {!loan.room&&!loan.details&&notification}
      </article>}
      {workflow&&loan&&<ItemLoanDecision key={loan.id} loan={loan} workflow={workflow} onSaving={setSaving} onChanged={refreshDecision} />}
      {roomDocuments?.length && loan ? <section aria-label="Dokumen pengajuan ruangan" className="rounded-xl border border-slate-200 p-4 text-sm">
        <h3 className="font-semibold">Dokumen Peminjaman Ruangan</h3>
        <ul>{roomDocuments.map(file=><li key={file.kind}>
          <a className="inline-flex min-h-11 items-center text-red-800 underline" download href={`/api/admin/loans/${loan.id}/documents/${file.kind}`}>
            {file.kind==='identity'?'Unduh KTM':'Unduh proposal'} · {file.name}
          </a>
        </li>)}</ul>
      </section> : null}
      {roomWorkflow&&loan&&<RoomLoanDecision key={loan.id} loan={loan} workflow={roomWorkflow} notification={notification} onSaving={setSaving} onChanged={refreshDecision} />}
      {!workflow&&!roomWorkflow&&loan&&<div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm space-y-3">
        <p>Ketersediaan: <strong>Belum Diverifikasi</strong>.</p>
        <p id="admin-detail-decisions-blocked">Approval dan rejection: <strong>BLOCKED</strong>. Baseline kapasitas dan audit keputusan belum siap. Tidak ada perubahan status atau stok.</p>
        <div className="flex flex-wrap gap-3"><button type="button" disabled aria-describedby="admin-detail-decisions-blocked" className="min-h-11 px-4 rounded-xl border border-slate-300 text-slate-600 cursor-not-allowed">Setujui</button><button type="button" disabled aria-describedby="admin-detail-decisions-blocked" className="min-h-11 px-4 rounded-xl border border-slate-300 text-slate-600 cursor-not-allowed">Tolak</button></div>
      </div>}
      <button type="button" disabled={saving} onClick={()=>setSelected(null)} className="border border-slate-300 rounded-xl px-4 min-h-11 font-semibold">Tutup Detail Admin</button>
    </DialogContent></Dialog>
  </>;
}
