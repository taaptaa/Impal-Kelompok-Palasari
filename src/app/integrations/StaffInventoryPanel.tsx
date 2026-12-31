import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, PackageCheck, RefreshCw } from 'lucide-react';
import { getStaffInventorySnapshot, type StaffInventorySnapshot } from '../api';

const refreshEvery=10_000;
function displayTime(value:string) {
  return new Intl.DateTimeFormat('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date(value));
}

export function StaffInventoryPanel() {
  const [snapshot,setSnapshot]=useState<StaffInventorySnapshot|null>(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  const [refreshing,setRefreshing]=useState(false);
  const [revision,setRevision]=useState(0);
  const hasSnapshot=useRef(false);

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

  return <section aria-labelledby="staff-inventory-title" className="sl-admin-queue sl-staff-inventory-panel">
    <div className="sl-staff-section-heading">
      <div><p className="sl-staff-eyebrow">Pemantauan inventaris</p><h2 id="staff-inventory-title">Stok barang</h2></div>
      <button type="button" className="sl-staff-action" disabled={loading||refreshing} onClick={()=>setRevision(value=>value+1)}>
        <RefreshCw size={16} aria-hidden="true"/>{refreshing?'Memperbarui…':'Muat ulang stok'}
      </button>
    </div>
    <p className="mt-2 text-sm text-slate-600">Jumlah berubah otomatis mengikuti catatan serah terima, pengembalian, kerusakan, dan kehilangan.</p>
    {loading&&!snapshot&&<p role="status" className="mt-4 text-sm text-slate-600">Memuat stok inventaris…</p>}
    {error&&!snapshot&&<p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {error&&snapshot&&<p role="status" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Pembaruan otomatis gagal. Angka yang terlihat adalah pembacaan terakhir.</p>}
    {snapshot&&<>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-900"><AlertTriangle size={13} aria-hidden="true"/>Baseline belum diverifikasi</span>
        <span>Terakhir dibaca {displayTime(snapshot.asOf)} · pembaruan otomatis tiap 10 detik</span>
      </p>
      {!snapshot.items.length?<p className="sl-staff-empty mt-4"><PackageCheck size={22} aria-hidden="true"/>Belum ada barang portabel pada inventaris.</p>:
        <ul className="sl-staff-inventory-list mt-4">
          {snapshot.items.map(item=><li key={item.itemId} className="sl-staff-inventory-item" data-inventory-item={item.code}>
            <div className="sl-staff-inventory-item-heading"><div><h3>{item.name}</h3><p>{item.code}</p></div><strong data-inventory-available={item.available} className={item.available===0?'is-empty':''}>{item.available===0?'Habis':`${item.available} ${item.unit} di gudang`}</strong></div>
            <dl className="sl-staff-inventory-metrics">
              <div><dt>Stok tercatat</dt><dd>{item.stockTotal} {item.unit}</dd></div>
              <div><dt>Sedang dipinjam</dt><dd>{item.borrowed} {item.unit}</dd></div>
              <div><dt>Rusak</dt><dd>{item.damaged} {item.unit}</dd></div>
              <div><dt>Hilang</dt><dd>{item.missing} {item.unit}</dd></div>
              <div><dt>Layak menurut catatan</dt><dd>{item.serviceable} {item.unit}</dd></div>
            </dl>
          </li>)}
        </ul>}
      <p className="mt-4 text-xs leading-5 text-slate-600">Angka “di gudang” dihitung dari stok tercatat dikurangi unit rusak, hilang, dan yang masih dipinjam. Petugas tetap perlu mencocokkan angka dengan kondisi fisik sebelum memastikan ketersediaan.</p>
    </>}
  </section>;
}
