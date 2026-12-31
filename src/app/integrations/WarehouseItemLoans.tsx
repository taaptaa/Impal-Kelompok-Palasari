import { useEffect, useRef, useState } from 'react';
import { Package, RefreshCw } from 'lucide-react';
import { getWarehouseItemLoans, type WarehouseItemAction, type WarehouseItemLoan, type WarehouseItemLoanList } from '../api';
import { campusTime, loanStatusLabels } from '../components/LoanSummary';
import type { RemoteView } from '../components/loans/view-contracts';
import type { WarehouseStage } from '../navigation';
import { outstanding, remainingPickup, warehouseActionLabels, WarehouseOperationDialog } from './WarehouseOperationDialog';

const stageTitles={dashboard:'Antrean Peminjaman Barang',prepare:'Barang Perlu Disiapkan',handoff:'Daftar Serah Terima',returns:'Pengembalian dan Insiden'};
const eventLabels={ready:'Barang disiapkan',pickup:'Serah terima',return:'Pengembalian',loss:'Laporan kehilangan'};
const rowLabels={ready:'Periksa dan Siapkan',pickup:'Catat Serah Terima',return:'Catat Pengembalian',loss:'Laporkan Barang Hilang'};

function matchesStage(loan:WarehouseItemLoan,stage:WarehouseStage) {
  if(stage==='prepare')return loan.status==='disetujui'&&!loan.ready;
  if(stage==='handoff')return ['disetujui','dipinjam'].includes(loan.status)&&loan.ready&&loan.items.some(item=>remainingPickup(loan,item)>0);
  if(stage==='returns')return loan.status==='dipinjam'||loan.status==='selesai';
  return true;
}

export function WarehouseItemLoans({stage='dashboard'}:{stage?:WarehouseStage}) {
  const [view,setView]=useState<RemoteView<WarehouseItemLoanList|null>>({state:'loading'});
  const [offset,setOffset]=useState(0);
  const [revision,setRevision]=useState(0);
  const [now,setNow]=useState(()=>new Date().toISOString());
  const [message,setMessage]=useState('');
  const [target,setTarget]=useState<{loan:WarehouseItemLoan;action:WarehouseItemAction;conditionTracking:boolean}|null>(null);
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
    const queryKey=`${stage}:${offset}`;
    if(previousQuery.current!==queryKey){previousQuery.current=queryKey;setView({state:'loading'});}
    getWarehouseItemLoans(offset,stage,controller.signal).then(data=>{
      if(!controller.signal.aborted)setView({state:'ready',data});
    }).catch(failure=>{
      if(!controller.signal.aborted)setView({state:'error',message:failure instanceof Error?failure.message:'Antrean barang gagal dimuat.'});
    });
    return()=>controller.abort();
  },[offset,revision,stage]);
  const data=view.state==='ready'?view.data:null;
  const conditionTracking=data?.conditionTracking===true;
  const loans=data?.loans.filter(loan=>matchesStage(loan,stage))??[];
  if(view.state==='ready'&&!data)return null;

  return <section aria-labelledby="warehouse-items-title" className="sl-admin-queue sl-warehouse-rentals">
    <div className="sl-staff-section-heading">
      <h2 id="warehouse-items-title" ref={heading} tabIndex={-1}>{stageTitles[stage]}</h2>
      <button type="button" className="sl-staff-action" disabled={view.state==='loading'} onClick={()=>setRevision(value=>value+1)}><RefreshCw size={16} aria-hidden="true"/> Muat Ulang Barang</button>
    </div>
    {message&&<p className="sl-logistics-success" role="status">{message}</p>}
    {view.state==='loading'&&<p role="status">Memuat antrean peminjaman barang…</p>}
    {view.state==='error'&&<p role="alert" className="text-red-800">{view.message}</p>}
    {data&&<>
      {!loans.length&&<p className="sl-staff-empty"><Package size={24} aria-hidden="true"/> Belum ada pengajuan pada tahap ini.</p>}
      <ul className="sl-warehouse-rental-list">
        {loans.map(loan=>{
          const needsPickup=matchesStage(loan,'handoff');
          const hasOutstanding=loan.status==='dipinjam'&&loan.items.some(item=>outstanding(loan,item)>0);
          const hasIncident=loan.items.some(item=>(item.damaged??0)+(item.missing??0)>0);
          const expired=now>=loan.endsAt;
          const actions:WarehouseItemAction[]=[];
          if((stage==='dashboard'||stage==='prepare')&&loan.status==='disetujui'&&!loan.ready)actions.push('ready');
          if((stage==='dashboard'||stage==='handoff')&&needsPickup)actions.push('pickup');
          if((stage==='dashboard'||stage==='returns')&&hasOutstanding)actions.push('return');
          if(actions.includes('return')&&conditionTracking)actions.push('loss');
          const status=loan.status==='disetujui'?(loan.ready?'Siap Diambil':'Perlu Disiapkan'):loanStatusLabels[loan.status];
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
                <strong>{item.name}</strong> <span>· {item.quantity} {item.unit}</span>
                {conditionTracking&&loan.status==='disetujui'&&loan.ready&&<p className="sl-staff-muted">{item.prepared} {item.unit} siap diambil</p>}
                {conditionTracking&&['dipinjam','selesai'].includes(loan.status)&&<p className="sl-staff-muted">
                  Diserahkan {item.handed} · Kembali baik {item.good} · Rusak {item.damaged} · Hilang {item.missing} · Belum kembali {outstanding(loan,item)}
                </p>}
              </li>)}
            </ul>
            {hasIncident&&<p className="sl-logistics-incident">Ada insiden yang masih perlu ditindaklanjuti.</p>}
            {conditionTracking&&loan.status==='dipinjam'&&needsPickup&&!hasOutstanding&&<p className="sl-staff-muted">Sebagian barang masih menunggu serah terima.</p>}
            {actions.length>0&&<div className="sl-logistics-row-actions">
              {actions.map(action=><button key={action} type="button" data-warehouse-action={action}
                className={`sl-staff-action${action==='loss'?'':' sl-logistics-primary'}`}
                disabled={(action==='ready'||action==='pickup')&&(expired||(action==='pickup'&&now<loan.startsAt))}
                onClick={event=>{trigger.current=event.currentTarget;setMessage('');setTarget({loan,action,conditionTracking});}}>
                {conditionTracking?rowLabels[action]:action==='return'?'Catat Pengembalian Lengkap':warehouseActionLabels[action]}
              </button>)}
            </div>}
            {(actions.includes('ready')||actions.includes('pickup'))&&expired&&<p className="sl-staff-muted">Jadwal pengambilan sudah berakhir.</p>}
            {actions.includes('pickup')&&!expired&&now<loan.startsAt&&<p className="sl-staff-muted">Serah terima tersedia saat jadwal dimulai.</p>}
            {loan.history&&loan.history.length>0&&<details className="sl-logistics-history">
              <summary>Riwayat Petugas</summary>
              <ol>{loan.history.map(event=><li key={event.id}>
                <strong>{eventLabels[event.action]}</strong>
                <p className="sl-staff-muted">{campusTime(event.at)} · {event.actor}</p>
                <ul>{event.items.map(item=><li key={item.name}>
                  {item.name} · {event.action==='return'?`${item.quantity} baik, ${item.damaged} rusak`:`${item.quantity} unit`}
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
  </section>;
}
