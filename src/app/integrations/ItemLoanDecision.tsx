import { useRef, useState, type FormEvent } from 'react';
import { AlertTriangle, ClipboardCheck, PackageCheck } from 'lucide-react';
import { toast } from 'sonner';
import { decideItemLoan, resolvePreparationIssue, type AdminLoan, type ItemLoanAdminDetails, type PreparationIssue } from '../api';
import { campusTime } from '../components/LoanSummary';
import { whatsappPreparationIssueLink } from '../admin-whatsapp.mjs';

const eventLabels={approve:'Disetujui',reject:'Ditolak',ready:'Siap diambil',pickup:'Diserahkan',return:'Dikembalikan'};

function PreparationIssueReview({issue,loan,phone,onSaving,onChanged,saving}:{
  issue:PreparationIssue;loan:AdminLoan;phone?:string|null;onSaving:(value:boolean)=>void;onChanged:()=>void;saving:boolean;
}) {
  const [outcome,setOutcome]=useState<'lanjut'|'dibatalkan'>('lanjut');
  const [note,setNote]=useState('');
  const [message,setMessage]=useState('');
  const busy=useRef(false);
  const whatsappLink=issue.status==='ditindaklanjuti'&&issue.outcome
    ?whatsappPreparationIssueLink({phone,number:loan.number,outcome:issue.outcome,note:issue.resolution??'',items:issue.items})
    :null;
  async function submit(event:FormEvent) {
    event.preventDefault();
    if(busy.current||!note.trim())return;
    busy.current=true;onSaving(true);setMessage('');
    try {
      await resolvePreparationIssue(loan.id,issue.id,{outcome,note:note.trim()});
      toast.success(outcome==='lanjut'?'Kendala ditindaklanjuti.':'Pengajuan dibatalkan.');
      onChanged();
    } catch(error) {
      setMessage(error instanceof Error?error.message:'Tindak lanjut belum tersimpan.');
    } finally {busy.current=false;onSaving(false);}
  }
  return <article className="sl-admin-detail-issue" data-preparation-issue={issue.id}>
    <header><div><h4>Kendala persiapan barang</h4><p>Dilaporkan {campusTime(issue.at)} oleh {issue.actor}</p></div>
      <span className={`sl-admin-detail-issue-status${issue.status==='menunggu_admin'?' is-pending':''}`}>{issue.status==='menunggu_admin'?'Menunggu Admin':'Sudah ditindaklanjuti'}</span>
    </header>
    <ul>{issue.items.map(item=><li key={item.itemId}>
      <strong>{item.name}</strong><span>Diminta {item.requested} · layak {item.good} · rusak {item.damaged} · belum tersedia {item.shortfall}</span>
      {item.note&&<p>Catatan Gudang: {item.note}</p>}
    </li>)}</ul>
    {issue.status==='menunggu_admin'?<form className="sl-admin-detail-issue-form" onSubmit={submit}>
      <label htmlFor={`issue-outcome-${issue.id}`}>Tindak lanjut</label>
      <select id={`issue-outcome-${issue.id}`} value={outcome} onChange={event=>setOutcome(event.target.value as 'lanjut'|'dibatalkan')} disabled={saving}>
        <option value="lanjut">Lanjutkan setelah stok layak mencukupi</option>
        <option value="dibatalkan">Batalkan pengajuan</option>
      </select>
      <p className="sl-admin-detail-action-note">Perubahan jadwal belum tersedia di pengajuan ini. Untuk jadwal baru, batalkan lalu minta peminjam mengajukan kembali.</p>
      <label htmlFor={`issue-note-${issue.id}`}>Catatan tindak lanjut untuk peminjam *</label>
      <textarea id={`issue-note-${issue.id}`} value={note} onChange={event=>setNote(event.target.value)} maxLength={300} rows={3} required disabled={saving}
        placeholder="Contoh: Gudang akan menyiapkan unit pengganti; pengambilan menunggu konfirmasi Petugas." />
      <p className="sl-admin-detail-action-note">Setelah disimpan, draf WhatsApp berisi kondisi barang dan tindak lanjut akan tersedia untuk ditinjau dan dikirim oleh Admin.</p>
      {message&&<p role="alert" className="sl-admin-detail-error-text">{message}</p>}
      <button type="submit" className="sl-admin-detail-approve" disabled={saving||!note.trim()}>{saving?'Menyimpan…':'Simpan tindak lanjut'}</button>
    </form>:<div className="sl-admin-detail-issue-resolution">
      <p><strong>Hasil:</strong> {issue.outcome==='lanjut'?'Pengajuan dilanjutkan':'Pengajuan dibatalkan'}</p>
      {issue.resolution&&<p><strong>Catatan Admin:</strong> {issue.resolution}</p>}
      <p className="sl-admin-detail-action-note">Ditindaklanjuti {issue.resolvedAt?campusTime(issue.resolvedAt):''}{issue.adminActor?` oleh ${issue.adminActor}`:''}.</p>
      {whatsappLink?<a className="sl-admin-detail-whatsapp" href={whatsappLink} target="_blank" rel="noopener noreferrer">Siapkan pesan WhatsApp untuk peminjam</a>
        :<p className="sl-admin-detail-action-note">Draf WhatsApp belum tersedia karena nomor telepon peminjam tidak tercatat dengan format yang dapat digunakan.</p>}
      {whatsappLink&&<p className="sl-admin-detail-action-note">Tinjau isi draf dan kirim dari WhatsApp; SmartLend tidak mengirimkannya otomatis.</p>}
    </div>}
  </article>;
}

export function ItemLoanDecision({loan,workflow,phone,onSaving,onChanged}:{
  loan:AdminLoan;workflow:ItemLoanAdminDetails;phone?:string|null;onSaving:(value:boolean)=>void;onChanged:()=>void;
}) {
  const [rejecting,setRejecting]=useState(false);
  const [reason,setReason]=useState('');
  const [reasonType,setReasonType]=useState<'other'|'inventory'>('other');
  const [reportIds,setReportIds]=useState<string[]>([]);
  const [message,setMessage]=useState('');
  const [saving,setSaving]=useState(false);
  const busy=useRef(false);
  const reportCandidates=workflow.inventory.filter(item=>item.report&&(item.damaged>0||item.missing>0||item.available<item.requested));
  const canApprove=workflow.inventory.length>0&&workflow.inventory.every(item=>item.report&&item.availableForPeriod>=item.requested);
  async function decide(action:'approve'|'reject') {
    if(busy.current)return;
    busy.current=true;setSaving(true);onSaving(true);setMessage('');
    try {
      await decideItemLoan(loan.id,action,reason,{reasonType,reportIds});
      toast.success(action==='approve'?'Pengajuan barang disetujui.':'Penolakan pengajuan tersimpan.');
      onChanged();
    } catch (error) {
      setMessage(error instanceof Error?error.message:'Keputusan gagal disimpan.');
    } finally {busy.current=false;setSaving(false);onSaving(false);}
  }
  return <section className="sl-admin-detail-card sl-admin-detail-decision" aria-label="Dokumen dan keputusan peminjaman barang">
    <header className="sl-admin-detail-card-heading"><h3>Dokumen dan keputusan</h3></header>
    <ul className="sl-admin-detail-file-list">{workflow.files.map(file=><li key={file.kind}><a href={`/api/admin/loans/${loan.id}/documents/${file.kind}`} download>{file.kind==='identity'?(loan.borrower.type==='staff'?'Unduh kartu pegawai':'Unduh KTM'):'Unduh proposal'}<span>{file.name}</span></a></li>)}</ul>
    {workflow.inventory.length>0&&<section className="sl-admin-detail-stock-evidence" aria-label="Laporan inventaris Gudang">
      <h4><ClipboardCheck size={17} aria-hidden="true"/> Dasar stok dan pemeriksaan Gudang</h4>
      <p>Persetujuan hanya dapat diberikan jika setiap barang punya pemeriksaan fisik dan stok layak cukup untuk jadwal ini.</p>
      <ul>{workflow.inventory.map(item=><li key={item.itemId}>
        <div><strong>{item.name}</strong><span>Diminta {item.requested} {item.unit}</span></div>
        {item.report?<>
          <p>{item.report.staffName} · diperiksa {campusTime(item.report.at)}</p>
          <p>{item.serviceable} layak · {item.damaged} rusak · {item.missing} belum ditemukan · {item.availableForPeriod} tersedia pada jadwal ini</p>
          {item.report.note&&<p>Catatan Gudang: {item.report.note}</p>}
          <span className={`sl-admin-detail-issue-status${item.availableForPeriod>=item.requested?'':' is-pending'}`}>
            {item.availableForPeriod>=item.requested?'Stok cukup':'Stok belum cukup'}
          </span>
        </>:<p className="sl-admin-detail-evidence-missing"><AlertTriangle size={15} aria-hidden="true"/>Belum ada pemeriksaan fisik Gudang.</p>}
      </li>)}</ul>
    </section>}
    {workflow.events.length>0&&<div className="sl-admin-detail-history"><h4>Riwayat pengajuan</h4><ul>{workflow.events.map(event=><li key={event.action}>
      <p>{eventLabels[event.action]} · {campusTime(event.at)}</p>
      {event.reason&&<p>Alasan: {event.reason}</p>}
    </li>)}</ul></div>}
    {workflow.issues.length>0&&<section className="sl-admin-detail-issues" aria-label="Laporan kendala persiapan dari Gudang">
      <h4><AlertTriangle size={17} aria-hidden="true"/> Kendala persiapan dari Gudang</h4>
      <p>Persetujuan awal sudah tercatat. Laporan ini menahan penyiapan dan membutuhkan tindak lanjut Admin.</p>
      {workflow.issues.map(issue=><PreparationIssueReview key={issue.id} issue={issue} loan={loan} phone={phone} saving={saving} onSaving={setSaving} onChanged={onChanged}/>)}
    </section>}
    {loan.status==='menunggu'&&<div className="sl-admin-detail-actions">
      {message&&<p role="alert" className="sl-admin-detail-error-text">{message} <button type="button" onClick={onChanged}>Muat ulang detail</button></p>}
      {rejecting?<form className="sl-admin-detail-rejection-form" onSubmit={event=>{event.preventDefault();void decide('reject');}}>
        <h4>Alasan penolakan</h4>
        <fieldset><legend>Pilih dasar yang sesuai</legend>
          <label><input type="radio" name={`reject-source-${loan.id}`} value="other" checked={reasonType==='other'} onChange={()=>{setReasonType('other');setReportIds([]);}}/> Alasan lain, berdasarkan data pengajuan</label>
          <label><input type="radio" name={`reject-source-${loan.id}`} value="inventory" checked={reasonType==='inventory'} onChange={()=>setReasonType('inventory')}/> Kondisi/jumlah barang, berdasarkan laporan Gudang</label>
        </fieldset>
        {reasonType==='inventory'&&<fieldset className="sl-admin-detail-report-picker"><legend>Pilih laporan Gudang yang menjadi dasar *</legend>
          {reportCandidates.length?reportCandidates.map(item=><label key={item.itemId}>
            <input type="checkbox" checked={!!item.report&&reportIds.includes(item.report.id)} onChange={event=>{
              if(!item.report)return;
              setReportIds(current=>event.target.checked?[...new Set([...current,item.report!.id])]:current.filter(id=>id!==item.report!.id));
            }}/>
            <span><strong>{item.name}</strong> · {item.serviceable} layak, {item.damaged} rusak, {item.missing} belum ditemukan, {item.available} tersedia<br/>
              Diperiksa {item.report?campusTime(item.report.at):''} oleh {item.report?.staffName}</span>
          </label>):<p>Belum ada laporan terbaru yang mencatat kerusakan, unit belum ditemukan, atau stok layak yang kurang.</p>}
        </fieldset>}
        <label className="block font-semibold" htmlFor={`admin-rejection-reason-${loan.id}`}>Catatan yang disampaikan ke peminjam</label>
        <input id={`admin-rejection-reason-${loan.id}`} type="text" value={reason} onChange={event=>setReason(event.target.value)} maxLength={300} className="sl-admin-detail-input" required />
        <p className="sl-admin-detail-action-note">Jika alasan menyebut barang rusak, hilang, atau jumlah layak kurang, pilih dan tautkan laporan Gudang.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="sl-staff-action" onClick={()=>setRejecting(false)} disabled={saving}>Batal</button>
          <button type="submit" className="sl-admin-detail-approve" disabled={saving||!reason.trim()||(reasonType==='inventory'&&!reportIds.length)}>Konfirmasi penolakan</button>
        </div>
      </form>:<>
        <p className="sl-admin-detail-action-note">Keputusan memakai jumlah layak dan laporan fisik Gudang yang tercatat. Jadwal juga diperiksa sebelum persetujuan.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="sl-admin-detail-approve" onClick={()=>void decide('approve')} disabled={saving||!canApprove}>
            <PackageCheck size={16} aria-hidden="true"/> Setujui pengajuan
          </button>
          <button type="button" className="sl-admin-detail-reject" onClick={()=>{setMessage('');setRejecting(true);}} disabled={saving}>Tolak</button>
        </div>
        {!canApprove&&<p className="sl-admin-detail-evidence-missing" role="status"><AlertTriangle size={15} aria-hidden="true"/>Persetujuan menunggu laporan fisik lengkap dan stok layak yang cukup untuk jadwal.</p>}
      </>}
    </div>}
  </section>;
}
