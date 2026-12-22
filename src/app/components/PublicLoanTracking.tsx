import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, RefreshCw, XCircle } from 'lucide-react';
import { getPublicLoanStatus, type PublicLoanStatus } from '../api';
import { loanStatusLabels } from './LoanSummary';

const messages = {
  menunggu:'Pengajuan Anda sedang ditinjau oleh Admin.',
  disetujui:'Pengajuan Anda disetujui. Pantau status kesiapan sebelum mengambil barang.',
  ditolak:'Pengajuan Anda tidak disetujui.',
  dipinjam:'Barang sudah diserahkan kepada peminjam.',
  selesai:'Pengembalian barang sudah tercatat.',
  dibatalkan:'Pengajuan Anda dibatalkan.',
};

export function PublicLoanTracking({token,onClose}: {token:string;onClose:()=>void}) {
  const [status,setStatus]=useState<PublicLoanStatus>();
  const [error,setError]=useState('');
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    getPublicLoanStatus(token,controller.signal).then(result=>{
      if(!controller.signal.aborted){setStatus(result);setError('');}
    }).catch(failure=>{
      if(!controller.signal.aborted)setError(failure instanceof Error?failure.message:'Status pengajuan gagal dimuat.');
    });
    return()=>controller.abort();
  },[token,refresh]);
  const [feedback,setFeedback]=useState('');
  const rejected=status?.status==='ditolak';
  const completed=status?.status==='selesai'||status?.status==='disetujui';
  const Icon=rejected?XCircle:completed?CheckCircle2:ClipboardList;
  const shareLink=new URL(window.location.pathname+window.location.search+`#pengajuan/${token}`,window.location.origin).href;

  return <section className="sl-shell py-4" aria-label="Status pengajuan barang">
    <div className="sl-loan-tracking" data-loan-status={status?.status}>
      <div className="sl-tracking-icon"><Icon size={24} aria-hidden="true"/></div>
      <div className="min-w-0 space-y-2">
        <div aria-live="polite">
          <h2 className="text-lg font-bold">{status ? `Pengajuan ${status.number}` : 'Status Pengajuan'}</h2>
          {status&&<><p className="font-semibold">{status.status==='disetujui'&&status.ready?'Siap Diambil':loanStatusLabels[status.status]}</p>
            <p>{status.status==='disetujui'&&status.ready?'Barang sudah siap diambil sesuai jadwal peminjaman.':messages[status.status]}</p>
            {rejected&&status.reason&&<p className="mt-2"><strong>Alasan penolakan</strong><br/>{status.reason}</p>}
          </>}
          {error?<p role="alert">{error}</p>:!status&&<p>Memuat status pengajuan…</p>}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <button type="button" onClick={()=>setRefresh(value=>value+1)} className="inline-flex min-h-11 items-center gap-2 font-semibold"><RefreshCw size={16} aria-hidden="true"/> Perbarui Status</button>
          <button type="button" className="min-h-11 font-semibold underline" onClick={async()=>{
            try{await navigator.clipboard.writeText(shareLink);setFeedback('Tautan pribadi disalin.');}
            catch{setFeedback('Salin tautan pribadi dari bilah alamat.');}
          }}>Salin Tautan Status</button>
          <button type="button" onClick={onClose} className="min-h-11 underline">Tutup</button>
        </div>
        <p className="text-xs">Simpan tautan pribadi ini untuk memeriksa status pengajuan.</p>
        {feedback&&<p role="status" className="text-xs">{feedback}</p>}
      </div>
    </div>
  </section>;
}
