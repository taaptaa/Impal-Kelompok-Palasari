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
  return <section className="sl-admin-detail-card sl-admin-detail-decision" aria-label="Dokumen dan keputusan peminjaman barang">
    <header className="sl-admin-detail-card-heading"><h3>Dokumen dan keputusan</h3></header>
    <ul className="sl-admin-detail-file-list">{workflow.files.map(file=><li key={file.kind}><a href={`/api/admin/loans/${loan.id}/documents/${file.kind}`} download>{file.kind==='identity'?(loan.borrower.type==='staff'?'Unduh kartu pegawai':'Unduh KTM'):'Unduh proposal'}<span>{file.name}</span></a></li>)}</ul>
    {workflow.events.length>0&&<div className="sl-admin-detail-history"><h4>Riwayat pengajuan</h4><ul>{workflow.events.map(event=><li key={event.action}>
      <p>{eventLabels[event.action]} · {campusTime(event.at)}</p>
      {event.reason&&<p>Alasan: {event.reason}</p>}
    </li>)}</ul></div>}
    {loan.status==='menunggu'&&<div className="sl-admin-detail-actions">
      {message&&<p role="alert" className="sl-admin-detail-error-text">{message} <button type="button" onClick={onChanged}>Muat ulang detail</button></p>}
      {rejecting?<div className="space-y-3">
        <label className="block font-semibold" htmlFor="admin-rejection-reason">Alasan penolakan untuk peminjam</label>
        <input id="admin-rejection-reason" type="text" value={reason} onChange={event=>setReason(event.target.value)} maxLength={300} className="w-full rounded-lg border border-slate-300 p-3" />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="sl-staff-action" onClick={()=>setRejecting(false)} disabled={saving}>Batal</button>
          <button type="button" className="sl-admin-detail-approve" onClick={()=>void decide('reject')} disabled={saving||!reason.trim()}>Konfirmasi penolakan</button>
        </div>
      </div>:<>
        <p className="sl-admin-detail-action-note">Stok untuk periode pengajuan diperiksa saat disetujui.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="sl-admin-detail-approve" onClick={()=>void decide('approve')} disabled={saving}>Setujui pengajuan</button>
          <button type="button" className="sl-admin-detail-reject" onClick={()=>{setMessage('');setRejecting(true);}} disabled={saving}>Tolak</button>
        </div>
      </>}
    </div>}
  </section>;
}
