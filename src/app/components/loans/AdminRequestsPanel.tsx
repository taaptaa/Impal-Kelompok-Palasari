import { useState } from 'react';
import { ArrowRight, ClipboardList, RefreshCw, Search } from 'lucide-react';
import { BookingStatus, bookingStatus } from './BookingSchedule';
import { RemoteViewNotice } from './RemoteViewNotice';
import type { AdminRequestsPanelProps } from './view-contracts';
import { campusTime } from '../LoanSummary';

const metrics = [
  {key:'total',label:'Total Peminjaman'}, {key:'approved',label:'Disetujui'},
  {key:'active',label:'Sedang Dipinjam'}, {key:'completed',label:'Selesai'},
  {key:'rejected',label:'Ditolak'}, {key:'cancelled',label:'Dibatalkan'},
] as const;

export function AdminRequestsPanel({source={state:'unconnected'},onRetry,filterStatus,onStatusChange,onPageChange,onDetail,itemWorkflow}: AdminRequestsPanelProps) {
  const [query,setQuery] = useState('');
  const [status,setStatus] = useState('all');
  const overview = source.state==='ready' ? source.data : null;
  const activeStatus=filterStatus??status;
  const rows = overview?.requests.filter(row=>(activeStatus==='all'||row.status===activeStatus) && `${row.number} ${row.borrowerName} ${row.itemSummary}`.toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id'))) ?? [];
  return <section aria-label="Pengajuan dan statistik Admin" className="space-y-5">
    <div className="sl-admin-queue space-y-4">
      <div className="sl-staff-section-heading"><div><p className="sl-staff-eyebrow">Pekerjaan utama</p><h2>Antrean pengajuan</h2></div>{onRetry&&<button type="button" onClick={onRetry} disabled={source.state==='loading'} className="sl-staff-action"><RefreshCw size={16} aria-hidden="true" /> Muat Ulang Pengajuan</button>}</div>
      <RemoteViewNotice source={source} onRetry={onRetry} />
      <div className="sl-admin-filters">
        <label>Cari pada halaman ini<span className="sl-staff-search"><Search size={17} aria-hidden="true" /><input aria-label="Cari pengajuan" type="search" value={query} onChange={e=>setQuery(e.target.value)} disabled={!overview} placeholder="Nomor, peminjam, barang, atau ruangan" /></span></label>
        <label>Status pengajuan<select aria-label="Status pengajuan" value={activeStatus} onChange={e=>{setQuery('');onStatusChange?onStatusChange(e.target.value):setStatus(e.target.value);}}><option value="all">Semua status</option>{Object.entries(bookingStatus).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      </div>
      {overview && (rows.length ? <ul className="sl-admin-request-list">{rows.map(row=><li key={row.id} data-admin-request={row.id} className="sl-admin-request">
        <div className="sl-admin-request-summary">
          <div><h3>{row.number}</h3><BookingStatus status={row.status} /></div>
          <p><strong>{row.borrowerName}</strong> · {row.itemSummary}</p>
          <p className="sl-staff-muted">{campusTime(row.startsAt)} – {campusTime(row.endsAt)}</p>
          {!onDetail && <p>{row.reason}</p>}
        </div>
        {onDetail && <button type="button" data-admin-detail={row.id} onClick={()=>onDetail(row.id)} className="sl-staff-action">Detail {row.number}<ArrowRight size={15} aria-hidden="true" /></button>}
      </li>)}</ul> : <p role="status" className="sl-staff-empty"><ClipboardList size={24} aria-hidden="true" />{overview.requests.length ? 'Tidak ada pengajuan yang cocok dengan filter.' : 'Belum ada pengajuan dalam data yang dimuat.'}</p>)}
       {!itemWorkflow && <p id="admin-approval-blocked" className="sl-admin-status-note">Persetujuan dan penolakan belum aktif. Ketersediaan barang belum diverifikasi.</p>}
       {overview?.pagination && <div className="flex flex-wrap gap-3 items-center text-sm" aria-label="Halaman pengajuan"><p data-admin-pagination>{overview.pagination.total} pengajuan sesuai filter · halaman {Math.floor(overview.pagination.offset/overview.pagination.limit)+1}</p><button type="button" onClick={()=>{setQuery('');onPageChange?.(Math.max(0,overview.pagination!.offset-overview.pagination!.limit));}} disabled={!onPageChange||overview.pagination.offset===0} className="border rounded-lg px-3 min-h-11 disabled:opacity-40">Halaman Sebelumnya</button><button type="button" onClick={()=>{setQuery('');onPageChange?.(overview.pagination!.offset+overview.pagination!.limit);}} disabled={!onPageChange||!overview.pagination.hasMore} className="border rounded-lg px-3 min-h-11 disabled:opacity-40">Halaman Berikutnya</button></div>}
       {overview?.asOf && <p className="text-xs text-slate-600">Statistik mengikuti filter status · {campusTime(overview.asOf)}</p>}
    </div>
    <div className="sl-admin-stats" aria-label="Ringkasan status pengajuan">
      <div data-admin-stat="waiting" className="sl-admin-priority">
        <p>Menunggu Persetujuan</p>
        <strong aria-label={overview?.statistics.waiting==null?'Data belum dapat dibaca':undefined}>{overview?.statistics.waiting ?? '—'}</strong>
        {onStatusChange && <button type="button" aria-pressed={activeStatus==='menunggu'} onClick={() => {
          setQuery('');
          onStatusChange(activeStatus === 'menunggu' ? 'all' : 'menunggu');
        }}>{activeStatus === 'menunggu' ? 'Lihat semua status' : 'Lihat antrean'} <ArrowRight size={15} aria-hidden="true" /></button>}
      </div>
      <div className="sl-admin-metrics">{metrics.map(stat => <div key={stat.key} data-admin-stat={stat.key}>
        <p>{stat.label}</p><strong aria-label={overview?.statistics[stat.key]==null?'Data belum dapat dibaca':undefined}>{overview?.statistics[stat.key] ?? '—'}</strong>
      </div>)}</div>
    </div>
  </section>;
}
