import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, RefreshCw, Search, X } from 'lucide-react';
import { BookingStatus, bookingStatus } from './BookingSchedule';
import { RemoteViewNotice } from './RemoteViewNotice';
import type { AdminRequestRow, AdminRequestsPanelProps } from './view-contracts';
import type { AdminPagination } from '../../api';
import { campusTime } from '../LoanSummary';

const metrics = [
  {key:'total',label:'Total Peminjaman'}, {key:'approved',label:'Disetujui'},
  {key:'active',label:'Sedang Dipinjam'}, {key:'completed',label:'Selesai'},
  {key:'rejected',label:'Ditolak'}, {key:'cancelled',label:'Dibatalkan'},
] as const;

const columns = [
  {key:'number',label:'Nomor',type:'string'}, {key:'borrowerName',label:'Peminjam',type:'string'},
  {key:'itemSummary',label:'Detail',type:'string'}, {key:'startsAt',label:'Mulai',type:'date'},
  {key:'status',label:'Status',type:'string'},
] as const;
type SortKey = typeof columns[number]['key'];
type RequestKind = 'barang'|'ruangan';

function highlight(value:string, query:string) {
  if(!query)return value;
  const at=value.toLocaleLowerCase('id').indexOf(query.toLocaleLowerCase('id'));
  return at<0?value:<>{value.slice(0,at)}<mark>{value.slice(at,at+query.length)}</mark>{value.slice(at+query.length)}</>;
}
function pageNumbers(current:number,total:number) {
  const pages=Array.from(new Set([1,total,current-1,current,current+1].filter(page=>page>=1&&page<=total))).sort((a,b)=>a-b);
  return pages.flatMap((page,index)=>index&&page-pages[index-1]>1?['…',page]:[page]);
}
function selectRows(requests:AdminRequestRow[],activeStatus:string,search:string,sort:{key:SortKey;direction:'ascending'|'descending'}|null) {
  const matching=requests.map((row,index)=>({row,index})).filter(({row})=>
    (activeStatus==='all'||row.status===activeStatus) && [...columns.map(column=>String(row[column.key]??'')),campusTime(row.startsAt),campusTime(row.endsAt),bookingStatus[row.status]??''].some(value=>value.toLocaleLowerCase('id').includes(search.toLocaleLowerCase('id'))));
  if(sort)matching.sort((a,b)=>{
    const left=a.row[sort.key],right=b.row[sort.key];
    const comparison=columns.find(column=>column.key===sort.key)?.type==='date'
      ? Date.parse(String(left))-Date.parse(String(right))
      : String(left??'').localeCompare(String(right??''),'id',{sensitivity:'base',numeric:true});
    return (sort.direction==='ascending'?comparison:-comparison)||a.index-b.index;
  });
  return matching.map(({row})=>row);
}

export function AdminRequestsPanel({source={state:'unconnected'},onRetry,filterStatus,onStatusChange,onPageChange,onPageSizeChange,onDetail,itemWorkflow}: AdminRequestsPanelProps) {
  const [query,setQuery] = useState('');
  const [search,setSearch] = useState('');
  const [status,setStatus] = useState('all');
  const [sort,setSort] = useState<{key:SortKey;direction:'ascending'|'descending'}|null>(null);
  useEffect(()=>{const timer=window.setTimeout(()=>setSearch(query.trim()),150);return()=>window.clearTimeout(timer);},[query]);
  const overview = source.state==='ready' ? source.data : null;
  const activeStatus=filterStatus??status;
  const itemRows=useMemo(()=>selectRows(overview?.itemRequests??[],activeStatus,search,sort),[overview,activeStatus,search,sort]);
  const roomRows=useMemo(()=>selectRows(overview?.roomRequests??[],activeStatus,search,sort),[overview,activeStatus,search,sort]);
  const toggleSort=(key:SortKey)=>setSort(previous=>previous?.key!==key?{key,direction:'ascending'}:previous.direction==='ascending'?{key,direction:'descending'}:null);

  function renderRequestSection(kind:RequestKind,label:string,rows:AdminRequestRow[],pagination?:AdminPagination) {
    if(!overview)return null;
    const rawRows=kind==='barang'?overview.itemRequests:overview.roomRequests;
    const currentPage=pagination?Math.floor(pagination.offset/pagination.limit)+1:1;
    const pageCount=pagination?Math.max(1,Math.ceil(pagination.total/pagination.limit)):1;
    const count=pagination?.total??rawRows.length;
    const resultText=search
      ? `${rows.length} hasil pada halaman ${currentPage}`
      : count ? `${pagination?pagination.offset+1:1}–${pagination?pagination.offset+rows.length:rows.length} dari ${count} pengajuan ${label.toLocaleLowerCase('id')}`
        : `0 pengajuan ${label.toLocaleLowerCase('id')}`;
    const emptyText=search
      ? `Tidak ada hasil yang cocok dengan “${search}” pada halaman ini.`
      : activeStatus!=='all'
        ? `Tidak ada pengajuan ${label.toLocaleLowerCase('id')} dengan status ${bookingStatus[activeStatus as keyof typeof bookingStatus]??activeStatus}.`
        : `Belum ada pengajuan ${label.toLocaleLowerCase('id')}.`;

    return <section key={kind} className="sl-admin-request-section" aria-labelledby={`admin-${kind}-heading`}>
      <div className="sl-admin-request-heading"><div><h3 id={`admin-${kind}-heading`}>Pengajuan {label.toLocaleLowerCase('id')}</h3><p>{kind==='barang'?'Permintaan peminjaman inventaris kampus.':'Permintaan peminjaman atau sewa ruangan kampus.'}</p></div><span>{count} pengajuan</span></div>
      <p className="sl-admin-result-count" role="status" aria-live="polite" aria-atomic="true">{resultText}</p>
      <div className="sl-admin-table-scroll" tabIndex={0} role="region" aria-label={`Tabel pengajuan ${label.toLocaleLowerCase('id')}, geser untuk melihat kolom lainnya`}>
        <table className="sl-admin-table" aria-label={`Pengajuan ${label.toLocaleLowerCase('id')} pada halaman ini`}>
          <thead><tr>{columns.map(column=>{
            const columnLabel=column.key==='itemSummary'?label:column.label;
            return <th key={column.key} scope="col" aria-sort={sort?.key===column.key?sort.direction:'none'}><button type="button" onClick={()=>toggleSort(column.key)} aria-label={`Urutkan menurut ${columnLabel}`}><span>{columnLabel}</span><span className="sl-admin-sort-caret" data-direction={sort?.key===column.key?sort.direction:'none'} aria-hidden="true">⌃</span></button></th>;
          })}<th scope="col">Tindakan</th></tr></thead>
          <tbody>{rows.length?rows.map(row=><tr key={row.id} data-admin-request={row.id}>
            <td className="sl-admin-table-number">{highlight(row.number,search)}</td>
            <td><span className="sl-admin-borrower-avatar" aria-hidden="true">{row.borrowerName.trim().split(/\s+/).slice(0,2).map(part=>part[0]?.toLocaleUpperCase('id')).join('')}</span>{highlight(row.borrowerName,search)}</td>
            <td className="sl-admin-table-summary">{highlight(row.itemSummary,search)}</td>
            <td>{highlight(campusTime(row.startsAt),search)}<small>hingga {campusTime(row.endsAt)}</small></td>
            <td><BookingStatus status={row.status} /></td>
            <td>{onDetail?<button type="button" data-admin-detail={row.id} onClick={()=>onDetail(row.id)} className="sl-staff-action">Detail <span className="sr-only">{row.number}</span><ArrowRight size={15} aria-hidden="true" /></button>:<span className="sl-staff-muted">—</span>}</td>
          </tr>):<tr><td colSpan={6} className="sl-admin-table-empty">{emptyText}</td></tr>}</tbody>
        </table>
      </div>
      {pagination&&<div className="sl-admin-table-footer"><label>Baris per halaman <select value={pagination.limit} onChange={event=>{setQuery('');setSearch('');onPageSizeChange?.(Number(event.target.value));}} disabled={!onPageSizeChange}>{[10,25,50].map(size=><option key={size} value={size}>{size}</option>)}</select></label><nav aria-label={`Halaman pengajuan ${label.toLocaleLowerCase('id')}`}><button type="button" onClick={()=>onPageChange?.(kind,Math.max(0,pagination.offset-pagination.limit))} disabled={!onPageChange||currentPage===1} aria-label="Halaman sebelumnya">‹</button>{pageNumbers(currentPage,pageCount).map((page,index)=>page==='…'?<span key={`gap-${index}`} aria-hidden="true">…</span>:<button key={page} type="button" aria-current={page===currentPage?'page':undefined} onClick={()=>onPageChange?.(kind,((page as number)-1)*pagination.limit)} disabled={!onPageChange}>{page}</button>)}<button type="button" onClick={()=>onPageChange?.(kind,pagination.offset+pagination.limit)} disabled={!onPageChange||currentPage===pageCount} aria-label="Halaman berikutnya">›</button></nav></div>}
    </section>;
  }

  return <section aria-label="Pengajuan dan statistik Admin" className="space-y-5">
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
    <div className="sl-admin-queue space-y-4">
      <div className="sl-staff-section-heading"><div><p className="sl-staff-eyebrow">Pekerjaan utama</p><h2>Antrean pengajuan</h2></div>{onRetry&&<button type="button" onClick={onRetry} disabled={source.state==='loading'} className="sl-staff-action"><RefreshCw size={16} aria-hidden="true" /> Muat Ulang Pengajuan</button>}</div>
      <RemoteViewNotice source={source} onRetry={onRetry} />
      <div className="sl-admin-filters">
        <label>Cari pada halaman ini<span className="sl-staff-search"><Search size={17} aria-hidden="true" /><input aria-label="Cari pengajuan pada halaman ini" type="search" value={query} onChange={e=>setQuery(e.target.value)} disabled={!overview} placeholder="Nomor, peminjam, barang, atau ruangan" />{query&&<button type="button" onClick={()=>{setQuery('');setSearch('');}} aria-label="Hapus pencarian"><X size={16} aria-hidden="true" /></button>}</span></label>
        <label>Status pengajuan<select aria-label="Status pengajuan" value={activeStatus} onChange={e=>{setQuery('');setSearch('');onStatusChange?onStatusChange(e.target.value):setStatus(e.target.value);}}><option value="all">Semua status</option>{Object.entries(bookingStatus).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      </div>
      {overview&&<div className="sl-admin-request-sections">
        {renderRequestSection('barang','Barang',itemRows,overview.itemPagination)}
        {renderRequestSection('ruangan','Ruangan',roomRows,overview.roomPagination)}
        {!itemWorkflow&&<p id="admin-approval-blocked" className="sl-admin-status-note">Persetujuan dan penolakan belum aktif. Ketersediaan barang belum diverifikasi.</p>}
        {overview.asOf&&<p className="text-xs text-slate-600">Statistik mengikuti filter status · {campusTime(overview.asOf)}</p>}
      </div>}
    </div>
  </section>;
}
