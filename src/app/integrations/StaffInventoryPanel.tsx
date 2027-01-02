import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, ClipboardCheck, PackageCheck, RefreshCw, Search } from 'lucide-react';
import { getStaffInventorySnapshot, type StaffInventoryItem, type StaffInventorySnapshot } from '../api';
import { displayInventoryCode, displayInventoryName } from '../data/inventory-display';
import { WarehouseInventoryCheckDialog } from './WarehouseInventoryCheckDialog';

const refreshEvery=10_000;
type InventoryMode='summary'|'inventory';
type InventoryFilter='all'|'available'|'low'|'empty';
function displayTime(value:string) {
  return new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date(value))+' WIB';
}
function stockState(item:StaffInventoryItem):Exclude<InventoryFilter,'all'> {
  if(item.available===0)return 'empty';
  if(item.available<=2)return 'low';
  return 'available';
}
const stateLabel:Record<Exclude<InventoryFilter,'all'>,string>={available:'Tersedia',low:'Sisa ≤ 2',empty:'Habis'};

export function StaffInventoryPanel({mode='inventory',onNavigate,allowVerification=false}:{mode?:InventoryMode;onNavigate?:()=>void;allowVerification?:boolean}) {
  const [snapshot,setSnapshot]=useState<StaffInventorySnapshot|null>(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  const [refreshing,setRefreshing]=useState(false);
  const [revision,setRevision]=useState(0);
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState<InventoryFilter>('all');
  const [checking,setChecking]=useState<StaffInventoryItem|null>(null);
  const hasSnapshot=useRef(false);
  const summary=mode==='summary';

  useEffect(()=>{
    let active=true;
    let timer=0;
    let controller:AbortController|undefined;
    const refresh=async()=>{
      if(!active)return;
      if(document.visibilityState==='hidden'){
        timer=window.setTimeout(refresh,refreshEvery);
        return;
      }
      controller?.abort();
      controller=new AbortController();
      if(hasSnapshot.current)setRefreshing(true);else setLoading(true);
      try {
        const value=await getStaffInventorySnapshot(controller.signal);
        if(active&&!controller.signal.aborted){hasSnapshot.current=true;setSnapshot(value);setError('');}
      } catch(failure) {
        if(active&&!controller.signal.aborted)setError(failure instanceof Error?failure.message:'Ringkasan stok gagal dimuat.');
      } finally {
        if(active&&!controller.signal.aborted){setLoading(false);setRefreshing(false);timer=window.setTimeout(refresh,refreshEvery);}
      }
    };
    const onVisibility=()=>{
      if(document.visibilityState==='visible'){
        window.clearTimeout(timer);
        void refresh();
      }
    };
    const onInventoryChanged=()=>{window.clearTimeout(timer);void refresh();};
    void refresh();
    document.addEventListener('visibilitychange',onVisibility);
    window.addEventListener('smartlend:inventory-changed',onInventoryChanged);
    return()=>{active=false;window.clearTimeout(timer);controller?.abort();document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('smartlend:inventory-changed',onInventoryChanged);};
  },[revision]);

  const items=useMemo(()=>{
    const rows=snapshot?.items??[];
    const term=search.trim().toLocaleLowerCase('id-ID');
    return rows.filter(item=>(!term||`${displayInventoryName(item.name)} ${displayInventoryCode(item.code)}`.toLocaleLowerCase('id-ID').includes(term))&&(filter==='all'||stockState(item)===filter))
      .sort((a,b)=>a.name.localeCompare(b.name,'id-ID')||a.code.localeCompare(b.code,'id-ID'));
  },[snapshot,search,filter]);
  const shown=summary?items.slice(0,5):items;

  return <section aria-labelledby="staff-inventory-title" className={`sl-admin-queue sl-staff-inventory-panel${summary?' is-summary':''}`}>
    <div className="sl-staff-section-heading">
      <div><p className="sl-staff-eyebrow">{summary?'Ringkasan stok gudang':'Catatan inventaris'}</p><h2 id="staff-inventory-title">{summary?'Stok tercatat':'Inventaris barang'}</h2></div>
      <div className="sl-inventory-heading-actions">
        {summary&&onNavigate&&<button type="button" className="sl-staff-action" onClick={onNavigate}>Lihat semua inventaris <ArrowRight size={16} aria-hidden="true"/></button>}
        <button type="button" className="sl-staff-action" disabled={loading||refreshing} onClick={()=>setRevision(value=>value+1)}>
          <RefreshCw size={16} aria-hidden="true"/>{refreshing?'Memperbarui…':'Muat ulang'}
        </button>
      </div>
    </div>
    {!summary&&<div className="sl-inventory-filters">
      <label className="sl-staff-search"><span className="sr-only">Cari nama atau kode barang</span><Search size={16} aria-hidden="true"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Cari nama atau kode barang" /></label>
      <label><span className="sr-only">Filter ketersediaan menurut catatan</span><select value={filter} onChange={event=>setFilter(event.target.value as InventoryFilter)}>
        <option value="all">Semua status</option><option value="available">Tersedia</option><option value="low">Sisa ≤ 2</option><option value="empty">Habis</option>
      </select></label>
    </div>}
    <p className="sl-inventory-explainer">Stok layak dihitung dari pemeriksaan fisik Gudang dan transaksi setelahnya. Tanpa laporan fisik, angka masih mengikuti catatan lama; Admin belum dapat menyetujui pengajuan untuk barang tersebut.</p>
    {loading&&!snapshot&&<p role="status" className="mt-4 text-sm text-slate-600">Memuat stok inventaris…</p>}
    {error&&!snapshot&&<p role="alert" className="sl-staff-load-error">{error}</p>}
    {error&&snapshot&&<p role="status" className="sl-staff-stale-note">Pembaruan gagal: {error} Data di bawah adalah pembacaan terakhir.</p>}
    {snapshot&&<>
      <p className="sl-inventory-meta"><span><AlertTriangle size={14} aria-hidden="true"/>Pemeriksaan dicatat per barang</span><span>Data dibaca {displayTime(snapshot.asOf)} · diperbarui tiap 10 detik</span>{!summary&&<span>{items.length} barang ditampilkan</span>}</p>
      {!items.length?<p className="sl-staff-empty"><PackageCheck size={22} aria-hidden="true"/>{search||filter!=='all'?'Tidak ada barang yang cocok dengan filter.':'Belum ada barang portabel pada inventaris.'}</p>:
        <>
          <div className="sl-inventory-table-wrap">
            <table className="sl-inventory-table"><caption className="sr-only">Stok barang yang tercatat dalam SmartLend</caption>
              <thead><tr><th scope="col">Barang</th><th scope="col">Kode</th><th scope="col">Total</th><th scope="col">Dipinjam</th>{!summary&&<><th scope="col">Rusak</th><th scope="col">Belum ditemukan</th><th scope="col">Layak</th></>}<th scope="col">Pemeriksaan fisik</th><th scope="col">Tersedia menurut catatan</th>{!summary&&<th scope="col">Indikator</th>}{allowVerification&&!summary&&<th scope="col">Tindakan</th>}</tr></thead>
              <tbody>{shown.map(item=><tr key={item.itemId}>
                <th scope="row">{displayInventoryName(item.name)}</th><td>{displayInventoryCode(item.code)}</td><td>{item.stockTotal} {item.unit}</td><td>{item.borrowed} {item.unit}</td>
                {!summary&&<><td>{item.damaged} {item.unit}</td><td>{item.missing} {item.unit}</td><td>{item.serviceable} {item.unit}</td></>}
                <td>{item.report?<>Diperiksa {displayTime(item.report.at)}<br/><span className="sl-staff-muted">{item.report.staffName}</span></>:'Belum ada laporan fisik'}</td>
                <td><strong className={item.available===0?'is-empty':''}>{item.available===0?'Habis':`${item.available} ${item.unit}`}</strong></td>
                {!summary&&<td><span className={`sl-inventory-status is-${stockState(item)}`}>{stateLabel[stockState(item)]}</span></td>}
                {allowVerification&&!summary&&<td><button type="button" className="sl-staff-action" onClick={()=>setChecking(item)}>{item.report?'Periksa ulang':'Catat pemeriksaan'}</button></td>}
              </tr>)}</tbody>
            </table>
          </div>
          <ul className="sl-inventory-mobile-list" aria-label="Inventaris barang">
            {shown.map(item=><li key={item.itemId}>
              <div><h3>{displayInventoryName(item.name)}</h3><p>{displayInventoryCode(item.code)} · {item.unit}</p></div>
              <strong className={item.available===0?'is-empty':''}>{item.available===0?'Habis':`${item.available} tersedia`}</strong>
              <dl><div><dt>Total</dt><dd>{item.stockTotal}</dd></div><div><dt>Dipinjam</dt><dd>{item.borrowed}</dd></div>
                {!summary&&<><div><dt>Rusak</dt><dd>{item.damaged}</dd></div><div><dt>Hilang</dt><dd>{item.missing}</dd></div><div><dt>Layak</dt><dd>{item.serviceable}</dd></div></>}
              </dl>
              <p className="sl-staff-muted">{item.report?`Pemeriksaan ${displayTime(item.report.at)} oleh ${item.report.staffName}`:'Belum ada laporan pemeriksaan fisik'}</p>
              {allowVerification&&!summary&&<button type="button" className="sl-staff-action" onClick={()=>setChecking(item)}><ClipboardCheck size={15} aria-hidden="true"/>{item.report?'Periksa ulang':'Catat pemeriksaan'}</button>}
            </li>)}
          </ul>
        </>}
      <p className="sl-inventory-footnote">Laporan menunjukkan jumlah layak, rusak, dan belum ditemukan saat pemeriksaan. Perubahan setelahnya dihitung dari serah terima, pengembalian, dan kendala persiapan yang dicatat.</p>
    </>}
    {checking&&<WarehouseInventoryCheckDialog item={checking} onClose={()=>setChecking(null)} onSaved={()=>{setChecking(null);window.dispatchEvent(new Event('smartlend:inventory-changed'));setRevision(value=>value+1);}}/>}
  </section>;
}
