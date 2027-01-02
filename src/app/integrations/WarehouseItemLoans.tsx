import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Package, RefreshCw, Search } from 'lucide-react';
import { getWarehouseItemLoans, type WarehouseItemAction, type WarehouseItemLoan, type WarehouseItemLoanList } from '../api';
import { campusTime, loanStatusLabels } from '../components/LoanSummary';
import type { RemoteView } from '../components/loans/view-contracts';
import type { WarehouseItemStage } from '../navigation';
import { outstanding, remainingPickup, warehouseActionLabels, WarehouseOperationDialog } from './WarehouseOperationDialog';
import { WarehousePreparationIssueDialog } from './WarehousePreparationIssueDialog';
import { displayInventoryName } from '../data/inventory-display';

const stageTitles={dashboard:'Antrean yang perlu tindakan',prepare:'Barang perlu disiapkan',handoff:'Daftar serah terima',returns:'Pengembalian dan insiden'};
const eventLabels={ready:'Barang disiapkan',pickup:'Serah terima',return:'Pengembalian',loss:'Laporan kehilangan'};
const rowLabels={ready:'Periksa dan Siapkan',pickup:'Catat Serah Terima',return:'Catat Pengembalian',loss:'Laporkan Barang Hilang'};

function matchesStage(loan:WarehouseItemLoan,stage:WarehouseItemStage) {
  if(stage==='prepare')return loan.status==='disetujui'&&!loan.ready;
  if(stage==='handoff')return ['disetujui','dipinjam'].includes(loan.status)&&loan.ready&&!loan.hasOpenIssue&&loan.items.some(item=>remainingPickup(loan,item)>0);
  if(stage==='returns')return loan.status==='dipinjam'||loan.status==='selesai';
  return true;
}

export function WarehouseItemLoans({stage='dashboard'}:{stage?:WarehouseItemStage}) {
  const [view,setView]=useState<RemoteView<WarehouseItemLoanList|null>>({state:'loading'});
  const [lastData,setLastData]=useState<WarehouseItemLoanList|null>(null);
  const [offset,setOffset]=useState(0);
  const [revision,setRevision]=useState(0);
  const [search,setSearch]=useState('');
  const [status,setStatus]=useState('all');
  const [now,setNow]=useState(()=>new Date().toISOString());
  const [message,setMessage]=useState('');
  const [target,setTarget]=useState<{loan:WarehouseItemLoan;action:WarehouseItemAction;conditionTracking:boolean}|null>(null);
  const [issueTarget,setIssueTarget]=useState<WarehouseItemLoan|null>(null);
  const trigger=useRef<HTMLButtonElement|null>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const previousQuery=useRef('');

  useEffect(()=>{
    const id=window.setInterval(()=>setNow(new Date().toISOString()),15_000);
    return()=>window.clearInterval(id);
  },[]);
  useEffect(()=>{
    const refresh=()=>{if(document.visibilityState==='visible')setRevision(value=>value+1);};
    const timer=window.setInterval(refresh,10_000);
    document.addEventListener('visibilitychange',refresh);
    return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    const queryKey=`${stage}:${offset}:${search.trim()}:${status}`;
    if(previousQuery.current!==queryKey){previousQuery.current=queryKey;setView({state:'loading'});setLastData(null);}
    getWarehouseItemLoans(offset,stage,controller.signal,search.trim(),status).then(data=>{
      if(!controller.signal.aborted){setView({state:'ready',data});setLastData(data);}
    }).catch(failure=>{
      if(!controller.signal.aborted)setView({state:'error',message:failure instanceof Error?failure.message:'Antrean barang gagal dimuat.'});
    });
    return()=>controller.abort();
  },[offset,revision,stage,search,status]);
  const data=view.state==='ready'?view.data:lastData;
  const conditionTracking=data?.conditionTracking===true;
  const loans=data?.loans.filter(loan=>matchesStage(loan,stage))??[];
  if(view.state==='ready'&&!data)return null;

  return <section aria-labelledby="warehouse-items-title" className="sl-admin-queue sl-warehouse-rentals">
    <div className="sl-staff-section-heading">
      <div><h2 id="warehouse-items-title" ref={heading} tabIndex={-1}>{stageTitles[stage]}</h2>{data?.asOf&&<p className="sl-staff-muted">Data dibaca {campusTime(data.asOf)} · diperbarui otomatis tiap 10 detik</p>}</div>
      <button type="button" className="sl-staff-action" disabled={view.state==='loading'&&!data} onClick={()=>setRevision(value=>value+1)}><RefreshCw size={16} aria-hidden="true"/> Muat ulang</button>
    </div>
    <div className="sl-warehouse-filters">
      <label className="sl-staff-search"><span className="sr-only">Cari nomor pengajuan, nama peminjam, atau barang</span><Search size={16} aria-hidden="true"/><input value={search} maxLength={80} onChange={event=>{setSearch(event.target.value);setOffset(0);}} placeholder="Cari nomor, peminjam, atau barang…" /></label>
      <label><span className="sr-only">Filter status pengajuan barang</span><select value={status} onChange={event=>{setStatus(event.target.value);setOffset(0);}}><option value="all">Semua status</option>{Object.entries(loanStatusLabels).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
    </div>
    {message&&<p className="sl-logistics-success" role="status">{message}</p>}
    {view.state==='loading'&&<p role="status">Memuat antrean peminjaman barang…</p>}
    {view.state==='error'&&!data&&<p role="alert" className="text-red-800">{view.message}</p>}
    {view.state==='error'&&data&&<p role="status" className="sl-staff-stale-note">Pembaruan gagal: {view.message} Data di bawah adalah pembacaan terakhir.</p>}
    {data&&<>
      {stage==='dashboard'&&data.summary&&<dl className="sl-warehouse-summary" aria-label="Ringkasan pekerjaan barang">
        <div><dt>Perlu disiapkan</dt><dd>{data.summary.needsPreparation}</dd></div>
        <div><dt>Siap diambil</dt><dd>{data.summary.readyPickup}</dd></div>
        <div><dt>Sedang dipinjam</dt><dd>{data.summary.borrowed}</dd></div>
        <div><dt>Terlambat kembali</dt><dd>{data.summary.overdue}</dd></div>
      </dl>}
      {typeof data.total==='number'&&<p className="sl-admin-result-count">{data.total} pengajuan cocok dengan filter ini</p>}
      {!loans.length&&<p className="sl-staff-empty"><Package size={24} aria-hidden="true"/> Belum ada pengajuan pada tahap ini.</p>}
      <ul className="sl-warehouse-rental-list">
        {loans.map(loan=>{
          const needsPickup=matchesStage(loan,'handoff');
          const hasOutstanding=loan.status==='dipinjam'&&loan.items.some(item=>outstanding(loan,item)>0);
          const hasIncident=loan.items.some(item=>(item.damaged??0)+(item.missing??0)>0);
          const expired=now>=loan.endsAt;
          const actions:WarehouseItemAction[]=[];
          if((stage==='dashboard'||stage==='prepare')&&loan.status==='disetujui'&&!loan.ready&&!loan.hasOpenIssue)actions.push('ready');
          if((stage==='dashboard'||stage==='handoff')&&needsPickup)actions.push('pickup');
          if((stage==='dashboard'||stage==='returns')&&hasOutstanding)actions.push('return');
          if(actions.includes('return')&&conditionTracking)actions.push('loss');
          const status=loan.hasOpenIssue?'Tertahan · menunggu Admin':loan.status==='disetujui'?(loan.ready?'Siap Diambil':'Perlu Disiapkan'):loanStatusLabels[loan.status];
          return <li className="sl-warehouse-rental" data-warehouse-item-loan={loan.number} key={loan.id}>
            <div className="sl-warehouse-rental-heading">
              <span className="sl-warehouse-building"><Package size={20} aria-hidden="true"/></span>
              <div><p className="sl-staff-muted">{loan.number}</p><h3>{loan.borrowerName}</h3></div>
              <span className="sl-warehouse-status">{status}</span>
            </div>
            <dl className="sl-warehouse-schedule">
              <div><dt>Mulai</dt><dd>{campusTime(loan.startsAt)}</dd></div>
              <div><dt>Kembali</dt><dd>{campusTime(loan.endsAt)}</dd></div>
            </dl>
            <ul className="sl-logistics-items">
              {loan.items.map(item=><li key={item.itemId}>
                <strong>{displayInventoryName(item.name)}</strong> <span>· {item.quantity} {item.unit}</span>
                {conditionTracking&&loan.status==='disetujui'&&loan.ready&&<p className="sl-staff-muted">{item.prepared} {item.unit} siap diambil</p>}
                {conditionTracking&&['dipinjam','selesai'].includes(loan.status)&&<p className="sl-staff-muted">
                  Diserahkan {item.handed} · Kembali baik {item.good} · Rusak {item.damaged} · Hilang {item.missing} · Belum kembali {outstanding(loan,item)}
                </p>}
              </li>)}
            </ul>
            {hasIncident&&<p className="sl-logistics-incident">Ada insiden yang masih perlu ditindaklanjuti.</p>}
            {loan.issues?.length? <section className="sl-logistics-issue-history" aria-label="Riwayat kendala persiapan">
              <h4>Kendala persiapan</h4>
              {loan.issues.map(issue=><article key={issue.id}>
                <p><strong>{issue.status==='menunggu_admin'?'Menunggu tindak lanjut Admin':`Ditindaklanjuti Admin · ${issue.outcome==='lanjut'?'dilanjutkan':'dibatalkan'}`}</strong></p>
                <p className="sl-staff-muted">Dilaporkan {campusTime(issue.at)} oleh {issue.actor}</p>
                <ul>{issue.items.map(item=><li key={item.itemId}>
                  {displayInventoryName(item.name)}: {item.good} layak, {item.damaged} rusak, {item.shortfall} belum disiapkan.
                  {item.note&&<span> Catatan: {item.note}</span>}
                </li>)}</ul>
                {issue.resolution&&<p>Catatan Admin: {issue.resolution}{issue.adminActor?` · ${issue.adminActor}`:''}</p>}
              </article>)}
            </section>:null}
            {loan.hasOpenIssue&&<p className="sl-logistics-issue-notice" role="status"><AlertTriangle size={16} aria-hidden="true"/> Persiapan ditahan sampai Admin menindaklanjuti laporan.</p>}
            {conditionTracking&&loan.status==='dipinjam'&&needsPickup&&!hasOutstanding&&<p className="sl-staff-muted">Sebagian barang masih menunggu serah terima.</p>}
            {actions.length>0&&<div className="sl-logistics-row-actions">
              {actions.map(action=><button key={action} type="button" data-warehouse-action={action}
                className={`sl-staff-action${action==='loss'?'':' sl-logistics-primary'}`}
                disabled={(action==='ready'||action==='pickup')&&(expired||(action==='pickup'&&now<loan.startsAt))}
                onClick={event=>{trigger.current=event.currentTarget;setMessage('');setTarget({loan,action,conditionTracking});}}>
                {conditionTracking?rowLabels[action]:action==='return'?'Catat Pengembalian Lengkap':warehouseActionLabels[action]}
              </button>)}
            </div>}
            {conditionTracking&&(stage==='dashboard'||stage==='handoff'||(stage==='prepare'&&!loan.ready))&&loan.status==='disetujui'&&!loan.hasOpenIssue&&!loan.items.some(item=>item.handed>0)&&<div className="sl-logistics-row-actions">
              <button type="button" className="sl-staff-action" data-warehouse-action="preparation-issue"
                onClick={event=>{trigger.current=event.currentTarget;setMessage('');setIssueTarget(loan);}}>
                <AlertTriangle size={16} aria-hidden="true"/> Laporkan kendala persiapan
              </button>
            </div>}
            {(actions.includes('ready')||actions.includes('pickup'))&&expired&&<p className="sl-staff-muted">Jadwal pengambilan sudah berakhir.</p>}
            {actions.includes('pickup')&&!expired&&now<loan.startsAt&&<p className="sl-staff-muted">Serah terima tersedia saat jadwal dimulai.</p>}
            {loan.history&&loan.history.length>0&&<details className="sl-logistics-history">
              <summary>Riwayat Petugas</summary>
              <ol>{loan.history.map(event=><li key={event.id}>
                <strong>{eventLabels[event.action]}</strong>
                <p className="sl-staff-muted">{campusTime(event.at)} · {event.actor}</p>
                <ul>{event.items.map(item=><li key={item.name}>
                  {displayInventoryName(item.name)} · {event.action==='return'?`${item.quantity} baik, ${item.damaged} rusak`:`${item.quantity} unit`}
                  {item.note&&<p>{item.note}</p>}
                </li>)}</ul>
              </li>)}</ol>
            </details>}
          </li>;
        })}
      </ul>
      {(offset>0||data.hasMore)&&<div className="flex flex-wrap gap-3">
        <button type="button" className="sl-staff-action" disabled={offset===0} onClick={()=>setOffset(value=>Math.max(0,value-10))}>Sebelumnya</button>
        <button type="button" className="sl-staff-action" disabled={!data.hasMore} onClick={()=>setOffset(value=>value+10)}>Berikutnya</button>
      </div>}
    </>}
    {target&&<WarehouseOperationDialog {...target}
      onClose={()=>setTarget(null)}
      onRestoreFocus={()=>{if(trigger.current?.isConnected&&!trigger.current.disabled)trigger.current.focus({preventScroll:true});else heading.current?.focus({preventScroll:true});}}
      onSaved={value=>{window.dispatchEvent(new Event('smartlend:inventory-changed'));setTarget(null);setMessage(value);setOffset(0);setRevision(revision=>revision+1);}} />}
    {issueTarget&&<WarehousePreparationIssueDialog loan={issueTarget} onClose={()=>setIssueTarget(null)} onSaved={()=>{
      window.dispatchEvent(new Event('smartlend:inventory-changed'));setIssueTarget(null);setMessage('Kendala persiapan dicatat. Notifikasi dikirim kepada Admin.');setOffset(0);setRevision(value=>value+1);
    }} />}
  </section>;
}
