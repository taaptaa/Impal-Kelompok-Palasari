import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { decideItemLoan, type AdminLoan, type ItemLoanAdminDetails } from '../api';
import { campusTime } from '../components/LoanSummary';

const eventLabels={approve:'Disetujui',reject:'Ditolak',ready:'Siap diambil',pickup:'Diserahkan',return:'Dikembalikan'};

export function ItemLoanDecision({loan,workflow,onSaving,onChanged}:{
  loan:AdminLoan;workflow:ItemLoanAdminDetails;onSaving:(value:boolean)=>void;onChanged:()=>void;
}) {
  const [rejecting,setRejecting]=useState(false);
  const [reason,setReason]=useState('');
  const [message,setMessage]=useState('');
  const [saving,setSaving]=useState(false);
  const busy=useRef(false);
  async function decide(action:'approve'|'reject') {
    if(busy.current)return;
    busy.current=true;setSaving(true);onSaving(true);setMessage('');
    try {
      await decideItemLoan(loan.id,action,reason);
      toast.success(action==='approve'?'Pengajuan barang disetujui.':'Penolakan pengajuan tersimpan.');
      onChanged();
    } catch (error) {
      setMessage(error instanceof Error?error.message:'Keputusan gagal disimpan.');
    } finally {busy.current=false;setSaving(false);onSaving(false);}
  }
  return <section className="rounded-xl border border-slate-200 p-4 space-y-3 text-sm" aria-label="Dokumen dan keputusan peminjaman barang">
    <h3 className="font-semibold">Dokumen Pengajuan</h3>
    <ul>{workflow.files.map(file=><li key={file.kind}><a className="inline-flex min-h-11 items-center text-red-800 underline" href={`/api/admin/loans/${loan.id}/documents/${file.kind}`} download>{file.kind==='identity'?(loan.borrower.type==='staff'?'Unduh Kartu Pegawai':'Unduh KTM'):'Unduh proposal'} · {file.name}</a></li>)}</ul>
    {workflow.events.length>0&&<div><h3 className="font-semibold">Riwayat Pengajuan</h3><ul className="space-y-2 mt-2">{workflow.events.map(event=><li key={event.action}>
      <p>{eventLabels[event.action]} · {campusTime(event.at)}</p>
      {event.reason&&<p>Alasan: {event.reason}</p>}
    </li>)}</ul></div>}
    {loan.status==='menunggu'&&<div className="border-t border-slate-200 pt-3 space-y-3">
      {message&&<p role="alert" className="text-red-800">{message} <button type="button" className="underline" onClick={onChanged}>Muat ulang detail</button></p>}
      {rejecting?<div className="space-y-3">
        <label className="block font-semibold" htmlFor="admin-rejection-reason">Alasan penolakan untuk peminjam</label>
        <input id="admin-rejection-reason" type="text" value={reason} onChange={event=>setReason(event.target.value)} maxLength={300} className="w-full rounded-lg border border-slate-300 p-3" />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="sl-staff-action" onClick={()=>setRejecting(false)} disabled={saving}>Batal</button>
          <button type="button" className="min-h-11 rounded-lg bg-red-800 px-4 font-semibold text-white disabled:opacity-50" onClick={()=>void decide('reject')} disabled={saving||!reason.trim()}>Konfirmasi Penolakan</button>
        </div>
      </div>:<>
        <p>Stok pada periode pengajuan diperiksa saat Anda menyetujui.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="min-h-11 rounded-lg bg-emerald-800 px-4 font-semibold text-white disabled:opacity-50" onClick={()=>void decide('approve')} disabled={saving}>Setujui</button>
          <button type="button" className="sl-staff-action" onClick={()=>{setMessage('');setRejecting(true);}} disabled={saving}>Tolak</button>
        </div>
      </>}
    </div>}
  </section>;
}
