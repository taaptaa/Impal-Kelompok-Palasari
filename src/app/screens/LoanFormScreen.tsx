import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, CalendarDays, Check, ClipboardList, FileUp, ShieldCheck, X } from 'lucide-react';
import type { User } from '../types';
import { ApiError, availableQuantity, createLoan, createPublicLoan, getPublicIntakeOptions, getLoanFormOptions, legacyFormOptions, loanDocumentType, type LoanFormOptions, type LoanDocuments, type CatalogItem, type LoanInput, type SavedLoan, type FormDetailsInput } from '../api';
import { jakartaToUtc, REASON_MAX, validateLoan } from '../loan-validation.mjs';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { campusTime } from '../components/LoanSummary';
import { LoanPeriodPicker } from '../components/loans/LoanPeriodPicker';
import { BookingSchedule } from '../components/loans/BookingSchedule';
import { ScheduleContainer } from '../integrations/ScheduleContainer';
import type { BookingScheduleProps } from '../components/loans/view-contracts';
import { CartSummary } from '../components/CartSummary';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { emptyFormDetails, normalizeFormDetails, validateFormDetails, FORM_LIMITS, ITEM_LOAN_CONSENT_TEXT, ACKNOWLEDGEMENT_VERSION } from '../loan-form-validation.mjs';
import { civilDate } from '../components/loans/calendar-dates.mjs';
import { PolicyDocument } from '../components/PolicyDocument';
import { useLanguage } from '../i18n/LanguageProvider';
import { itemLoanTerms } from '../item-loan-terms';

export interface LoanFormDraft {
  start: string;
  end: string;
  reason: string;
  attempt: { key: string; input: LoanInput } | null;
  details?:FormDetailsInput;
  borrower?: { name: string; email: string };
  documents?: LoanDocuments;
}
export const emptyLoanDraft = (): LoanFormDraft => ({start:'',end:'',reason:'',attempt:null,details:emptyFormDetails()});
const WIZARD_KEY = 'wizard-state';
const wizardSteps = ['Informasi', 'Jadwal', 'Dokumen', 'Tinjau'] as const;
const clearSavedWizard = () => { try { sessionStorage.removeItem(WIZARD_KEY); } catch { /* The in-memory draft still works. */ } };

function prepareSubmissionSound() {
  if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return undefined;
  try {
    const context = new window.AudioContext();
    void context.resume().catch(() => {});
    let played = false;
    const close = () => { if (context.state !== 'closed') void context.close().catch(() => {}); };
    return {
      play: () => {
        played = true;
        void context.resume().then(() => {
          const now = context.currentTime;
          [740, 988].forEach((frequency, index) => {
            const start = now + index * 0.13;
            const tone = context.createOscillator();
            const envelope = context.createGain();
            tone.type = 'sine';
            tone.frequency.setValueAtTime(frequency, start);
            envelope.gain.setValueAtTime(0.0001, start);
            envelope.gain.exponentialRampToValueAtTime(0.045, start + 0.018);
            envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.21);
            tone.connect(envelope);
            envelope.connect(context.destination);
            tone.start(start);
            tone.stop(start + 0.22);
          });
          window.setTimeout(close, 520);
        }).catch(close);
      },
      dispose: () => { if (!played) close(); },
    };
  } catch {
    return undefined;
  }
}

interface Props {
  user: User | null;
  items: CatalogItem[];
  plan: Record<number,number>;
  draft: LoanFormDraft;
  onDraftChange: (draft: LoanFormDraft) => void;
  onBack: () => void;
  onHistory: () => void;
  onSuccess: (loan: SavedLoan, submitted: LoanInput) => void;
  schedule?: BookingScheduleProps;
  onBrowse?:()=>void;
  onPlanChange?:(id:number,quantity:number)=>void;
  formOptions?:LoanFormOptions;
}
export function LoanFormScreen({user,items,plan,draft,onDraftChange,onBack,onHistory,onSuccess,schedule,onBrowse,onPlanChange,formOptions}: Props) {
  const { tr } = useLanguage();
  const [errors,setErrors] = useState<Record<string,string>>({});
  const [error,setError] = useState('');
  const [loading,setLoading] = useState(false);
  const busy = useRef(false);
  const mounted = useRef(true);
  const focusOnSubmitError = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const [scheduleOpen,setScheduleOpen]=useState(false);
  const [cartValid,setCartValid]=useState(true);
  const [cancelOpen,setCancelOpen]=useState(false);
  const scheduleTrigger=useRef<HTMLButtonElement|null>(null);
  const cancelTrigger=useRef<HTMLButtonElement|null>(null);
  const termsTrigger=useRef<HTMLButtonElement|null>(null);
  const [options,setOptions]=useState<LoanFormOptions>(formOptions??legacyFormOptions);
  const [optionsLoading,setOptionsLoading]=useState(!!user && !formOptions);
  const [optionsError,setOptionsError]=useState('');
  const [optionsRetry,setOptionsRetry]=useState(0);
  const [publicIntake,setPublicIntake]=useState<Awaited<ReturnType<typeof getPublicIntakeOptions>>|null>(null);
  const [termsOpen,setTermsOpen] = useState(false);
  const [activeTermsIndex,setActiveTermsIndex] = useState(0);
  const termsSectionRefs = useRef<Array<HTMLElement|null>>([]);
  const [documentErrors,setDocumentErrors] = useState<Partial<Record<keyof LoanDocuments,string>>>({});
  const [step,setStep] = useState(0);
  const [restored,setRestored] = useState(false);
  const [direction,setDirection] = useState<'next'|'back'>('next');
  const [showStepErrors,setShowStepErrors] = useState(false);
  const validationTimer = useRef<number | null>(null);
  const signedIn = user !== null;
  const publicEnabled=publicIntake?.enabled===true;
  const uploadsEnabled=publicEnabled&&publicIntake?.documents===true;
  const canSubmit = signedIn || uploadsEnabled;
  const acknowledgementPending = signedIn ? optionsLoading : publicIntake === null;
  const acknowledgementAvailable = publicEnabled || (signedIn && options.additionalFields);
  const acknowledgementUnavailableMessage = 'Server belum mendukung penyimpanan persetujuan ketentuan. Pengajuan belum bisa dikirim.';
  const canEditDetails = !signedIn || options.additionalFields;
  const borrower = draft.borrower ?? { name: '', email: '' };
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(WIZARD_KEY) || 'null');
      if (saved?.owner === (user?.id ?? 'public') && saved.draft && typeof saved.step === 'number') {
        const value = saved.draft as LoanFormDraft;
        onDraftChange({ ...emptyLoanDraft(), ...value, documents: undefined });
        setStep(Math.max(0, Math.min(3, Math.trunc(saved.step))));
      }
    } catch { clearSavedWizard(); }
    setRestored(true);
  // Restore once per mounted checkout; parent keeps subsequent changes in memory.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!restored) return;
    try {
      const { documents: _documents, ...serializable } = draft;
      sessionStorage.setItem(WIZARD_KEY, JSON.stringify({ owner: user?.id ?? 'public', draft: serializable, step }));
    } catch { /* Storage may be unavailable; the in-memory draft remains usable. */ }
  }, [draft, step, restored, user?.id]);
  useEffect(() => {
    if (signedIn) return;
    const controller = new AbortController();
    getPublicIntakeOptions(controller.signal).then(capabilities => {
      if (!controller.signal.aborted) setPublicIntake(capabilities);
    }).catch(() => {
      if (!controller.signal.aborted) setPublicIntake({enabled:false,documents:false});
    });
    return () => controller.abort();
  }, [signedIn]);
  useEffect(()=>{
    if (!signedIn) return;
    if(formOptions){setOptions(formOptions);setOptionsLoading(false);return;}
    const controller=new AbortController();let active=true;setOptionsLoading(true);setOptionsError('');
    getLoanFormOptions(controller.signal).then(data=>{if(active)setOptions(data);}).catch(failure=>{if(active){setOptions(legacyFormOptions);setOptionsError(failure instanceof Error?failure.message:'Status formulir tambahan gagal dimuat.');}}).finally(()=>{if(active)setOptionsLoading(false);});
    return()=>{active=false;controller.abort();};
  },[signedIn,formOptions,optionsRetry]);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(validationTimer.current!==null)window.clearTimeout(validationTimer.current);};},[]);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  useEffect(()=>{
    if (!focusOnSubmitError.current) return;
    focusOnSubmitError.current = false;
    const first = errors.startsAt ? 'loan-start' : errors.endsAt ? 'loan-end' : errors.reason ? 'loan-reason' : Object.keys(errors).map(key=>`loan-${key}`).find(id=>document.getElementById(id))??null;
    if(first){const input=document.getElementById(first);input?.focus();input?.scrollIntoView({block:'center'});}
  },[errors]);
  const chosen = draft.attempt?.input.items ?? Object.entries(plan).filter(([,q])=>q>0).map(([id,quantity])=>({itemId:Number(id),quantity}));
  const locked = loading || !!draft.attempt;
  const details=draft.details??emptyFormDetails();
  const documents=draft.documents??{};
  function selectDocument(kind:keyof LoanDocuments,file?:File) {
    const types=kind==='proposal'?['application/pdf']:['image/jpeg','image/png','image/webp'];
    const invalid=!!file&&(!file.size||file.size>10*1024*1024||!types.includes(loanDocumentType(file))||file.name.length>180);
    const next={...documents};
    if (file&&!invalid) next[kind]=file;
    else delete next[kind];
    onDraftChange({...draft,documents:next});
    setDocumentErrors(previous=>({...previous,[kind]:invalid?'Periksa format, nama, dan ukuran file. Maksimal 10 MB.':undefined}));
    setErrors(previous=>({...previous,[kind]:''}));
    setError('');
  }
  function acceptTerms(accepted:boolean) {
    onDraftChange({...draft,details:{...details,acknowledgement:{version:ACKNOWLEDGEMENT_VERSION,accepted}}});
    setErrors(previous=>({...previous,acknowledgement:''}));
  }
  const editDetails=(key:keyof typeof FORM_LIMITS,value:string)=>{onDraftChange({...draft,details:{...details,[key]:value}});setErrors({});setError('');};
  const validateEditedDetail = (key: keyof typeof FORM_LIMITS) => {
    if (!canEditDetails || !details[key].trim()) return;
    const message = validateFormDetails(normalizeFormDetails(details))[key];
    if (message) setErrors(previous => ({ ...previous, [key]: message }));
  };
  const makeInput=():LoanInput=>({items:chosen,startsAt:jakartaToUtc(draft.start),endsAt:jakartaToUtc(draft.end),reason:draft.reason.trim(),...(options.additionalFields||publicEnabled?{details:normalizeFormDetails(details)}:{})});
  const edit = (key: 'start'|'end'|'reason',value: string) => {onDraftChange({...draft,[key]:value});setErrors({});setError('');};
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit || busy.current) return;
    if(!cartValid){setError('Simpan atau perbaiki jumlah Keranjang sebelum mengirim.');return;}
    if(optionsLoading&&!draft.attempt)return;
    if(!draft.attempt && !acknowledgementAvailable){setError(acknowledgementUnavailableMessage);return;}
    const input: LoanInput = draft.attempt?.input ?? makeInput();
    if(unsupportedDraft){setError('Backend belum mendukung informasi tambahan pada draf ini.');return;}
    if(input.details?.acknowledgement?.version!==ACKNOWLEDGEMENT_VERSION||input.details.acknowledgement.accepted!==true){
      if(draft.attempt){setError('Pengiriman sebelumnya tidak memuat persetujuan ketentuan. Draft ini tidak dikirim ulang agar isi pengajuan tidak berubah.');return;}
      setStep(2);setShowStepErrors(true);setErrors({acknowledgement:'Baca dan setujui ketentuan sebelum mengirim pengajuan.'});return;
    }
    const fields = validateLoan(input,draft.attempt ? -Infinity : Date.now());
    if (uploadsEnabled&&!documents.identity) fields.identity='Unggah foto identitas peminjam.';
    if (uploadsEnabled&&!documents.proposal) fields.proposal='Unggah proposal kegiatan.';
    if (uploadsEnabled&&documentErrors.identity) fields.identity=documentErrors.identity;
    if (uploadsEnabled&&documentErrors.proposal) fields.proposal=documentErrors.proposal;
    if (!fields.items && input.items.some(entry=>{const item=items.find(item=>item.id_barang===entry.itemId);return !item || entry.quantity>availableQuantity(item);})){fields.items='Stok terbaru tidak mencukupi. Sesuaikan jumlah di Keranjang sebelum mengirim.';setStep(3);}
    if(Object.keys(fields).length){focusOnSubmitError.current=true;setErrors(fields);return;}
    const attempt = draft.attempt ?? {key:crypto.randomUUID(),input};
    const submissionSound = prepareSubmissionSound();
    onDraftChange({...draft,attempt});
    busy.current=true;setLoading(true);setError('');setErrors({});
    try {
      const loan = user ? await createLoan(attempt.input,attempt.key,user.id) : await createPublicLoan(attempt.input,borrower,attempt.key,uploadsEnabled?documents:undefined);
      if (!mounted.current) return;
      submissionSound?.play();
      toast.success(tr(`Pengajuan ${loan.number} dikirim. Menunggu persetujuan Admin.`, `Request ${loan.number} sent. Waiting for Admin approval.`),{id:'loan-submitted',duration:5000});
      clearSavedWizard();
      onSuccess(loan,attempt.input);
    } catch (failure) {
      if (!mounted.current) return;
      if (failure instanceof ApiError && [400,413].includes(failure.status)) {
        focusOnSubmitError.current = true;
        setErrors(failure.fields);onDraftChange({...draft,attempt:null});
      }
      setError(failure instanceof Error ? failure.message : 'Pengajuan belum dapat dikonfirmasi.');
    } finally {submissionSound?.dispose();busy.current=false;if(mounted.current)setLoading(false);}
  };
  const preview=draft.attempt?.input??makeInput();
  const previewErrors=validateLoan(preview,draft.attempt?-Infinity:Date.now());
  const unsupportedDraft=signedIn&&!options.additionalFields&&!draft.attempt&&(Object.keys(FORM_LIMITS).some(key=>!!details[key as keyof typeof FORM_LIMITS])||details.acknowledgement.accepted);
  const validPublicDetails = !publicEnabled || signedIn || (borrower.name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(borrower.email.trim()) && details.activityDescription.trim());
  const requestAcknowledged=preview.details?.acknowledgement?.version===ACKNOWLEDGEMENT_VERSION&&preview.details.acknowledgement.accepted===true;
  const valid=cartValid&&validPublicDetails&&acknowledgementAvailable&&requestAcknowledged&&(!uploadsEnabled||(!!documents.identity&&!!documents.proposal&&!documentErrors.identity&&!documentErrors.proposal))&&!unsupportedDraft&&(!optionsLoading||!!draft.attempt)&&Object.keys(previewErrors).length===0&&chosen.every(entry=>{const item=items.find(item=>item.id_barang===entry.itemId);return !!item&&entry.quantity<=availableQuantity(item);});
  const detailErrors = canEditDetails ? validateFormDetails(normalizeFormDetails(details)) : {};
  const stepIssues: Record<string,string>[] = [
    {
      ...(!signedIn && !borrower.name.trim() ? {name:'Isi nama penanggung jawab.'} : {}),
      ...(!signedIn && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(borrower.email.trim()) ? {email:'Isi alamat email yang valid.'} : {}),
      ...Object.fromEntries(Object.entries(detailErrors).filter(([key])=>key!=='acknowledgement')),
      ...(!signedIn && !details.activityDescription.trim() ? {activityDescription:'Isi deskripsi kegiatan.'} : {}),
      ...(previewErrors.reason ? {reason:previewErrors.reason} : {}),
      ...(unsupportedDraft ? {details:'Field tambahan pada draf tidak didukung server.'} : {}),
    },
    {...(previewErrors.startsAt ? {startsAt:previewErrors.startsAt} : {}), ...(previewErrors.endsAt ? {endsAt:previewErrors.endsAt} : {})},
    {
      ...(uploadsEnabled && !documents.proposal ? {proposal:'Unggah proposal kegiatan.'} : {}),
      ...(uploadsEnabled && !documents.identity ? {identity:'Unggah foto identitas peminjam.'} : {}),
      ...(canSubmit && !acknowledgementPending && !acknowledgementAvailable ? {acknowledgement:acknowledgementUnavailableMessage} : {}),
      ...(detailErrors.acknowledgement && canSubmit && acknowledgementAvailable ? {acknowledgement:detailErrors.acknowledgement} : {}),
      ...Object.fromEntries(Object.entries(documentErrors).filter(([,message])=>!!message)),
    } as Record<string,string>,
    {...(previewErrors.items || !cartValid ? {items:previewErrors.items || 'Perbaiki Keranjang terlebih dahulu.'} : {})},
  ];
  const canAdvance = !loading && !optionsLoading && Object.keys(stepIssues[step]).length === 0;
  const fieldError = (key:string,message=errors[key] || (showStepErrors?stepIssues[step][key]:undefined)) => message ? <p id={`loan-error-${key}`} aria-live="polite" className="text-sm text-red-700 mt-2">{message}</p> : null;
  const goToStep = (next:number) => { if(validationTimer.current!==null)window.clearTimeout(validationTimer.current);setDirection(next > step ? 'next' : 'back'); setErrors({}); setShowStepErrors(false); setStep(next); document.getElementById('loan-form-heading')?.focus({preventScroll:true}); };
  const nextStep = () => {
    if (!canAdvance) { setShowStepErrors(true); setErrors(stepIssues[step]); return; }
    goToStep(step+1);
  };
  const extraInput=(key:keyof typeof FORM_LIMITS,label:string,required=false)=><div><label htmlFor={`loan-${key}`} className="block text-sm font-semibold mb-2">{label}{required?' *':' (opsional)'}</label><Input id={`loan-${key}`} type={key==='phone'?'tel':'text'} inputMode={key==='phone'?'tel':undefined} autoComplete={key==='phone'?'tel':'off'} required={required&&options.additionalFields} maxLength={FORM_LIMITS[key]} value={details[key]} onChange={event=>editDetails(key,event.target.value)} onBlur={()=>validateEditedDetail(key)} aria-invalid={!!(errors[key]||(showStepErrors&&stepIssues[0][key]))} aria-describedby={`additional-fields-note${errors[key]||(showStepErrors&&stepIssues[0][key])?` loan-error-${key}`:''}`} className="min-h-12 rounded-xl text-base" />{fieldError(key)}</div>;
  const checkoutPlan=Object.fromEntries(chosen.map(entry=>[entry.itemId,entry.quantity]));
  return <section className="sl-shell sl-checkout" aria-label="Checkout peminjaman">
    <header className="sl-checkout-heading">
      <div>
        <span className="sl-checkout-eyebrow">SmartLend <span aria-hidden="true">/</span> {tr('Peminjaman barang', 'Item loans')}</span>
        {signedIn && <Button variant="ghost" type="button" onClick={onBack} disabled={loading} className="sl-checkout-back">
          <ArrowLeft size={16} aria-hidden="true" />{tr('Kembali ke Keranjang', 'Back to Cart')}
        </Button>}
        <h1 ref={heading} tabIndex={-1}>{canSubmit ? tr('Ajukan Peminjaman', 'Request a Loan') : tr('Draf Peminjaman', 'Loan Draft')}</h1>
        <p>{tr('Periksa keranjang dan lengkapi informasi kegiatan serta jadwal.', 'Review your cart and complete the activity details and schedule.')}</p>
      </div>
      <div className="sl-checkout-heading-meta" aria-label={tr('Ringkasan pengajuan', 'Request summary')}>
        <span>{tr('RINGKASAN PENGAJUAN', 'REQUEST SUMMARY')}</span>
        <strong>{chosen.length} {tr('jenis barang dipilih', 'item types selected')}</strong>
        <small>{tr('Ketersediaan dikonfirmasi setelah pengajuan ditinjau.', 'Availability is confirmed after your request is reviewed.')}</small>
      </div>
      <a className="sl-checkout-jump" href="#loan-form">{tr('Ke Formulir', 'Go to Form')} <ClipboardList size={16} aria-hidden="true" /></a>
    </header>
    <div className="sl-checkout-grid">
      <aside className="sl-checkout-sidebar">
        <CartSummary items={items} plan={checkoutPlan} onChange={onPlanChange} onBrowse={onBrowse??onBack} onValidityChange={setCartValid} disabled={locked} form />
        {fieldError('items')}
        <Button type="button" variant="outline" onClick={event=>{scheduleTrigger.current=event.currentTarget;toast.dismiss();setScheduleOpen(true);}} className="sl-checkout-schedule">
          <CalendarDays size={17} aria-hidden="true" /> {tr('Lihat Jadwal Barang', 'View Item Schedule')}
        </Button>
      </aside>
      <form id="loan-form" tabIndex={-1} onSubmit={submit} onChangeCapture={()=>{if(validationTimer.current!==null)window.clearTimeout(validationTimer.current);validationTimer.current=window.setTimeout(()=>setShowStepErrors(true),100);}} onKeyDown={event=>{if(event.key==='Enter' && event.target instanceof HTMLInputElement && event.target.type!=='file' && step<3){event.preventDefault();nextStep();}}} noValidate className="sl-panel space-y-6" aria-busy={loading} aria-labelledby="loan-form-heading">
        <div className="sl-wizard-progress" role="progressbar" aria-label="Kemajuan formulir" aria-valuenow={step+1} aria-valuemin={1} aria-valuemax={4}><span style={{width:`${((step+1)/4)*100}%`}} /></div>
        <nav className="sl-wizard-steps" aria-label="Langkah pengajuan">{wizardSteps.map((label,index)=><div key={label} className="sl-wizard-step" data-state={index<step?'complete':index===step?'active':'pending'}>{index<step?<button type="button" onClick={()=>goToStep(index)} aria-label={`Kembali ke langkah ${index+1}: ${label}`}><Check size={16} aria-hidden="true" /></button>:<span aria-current={index===step?'step':undefined} aria-label={`Langkah ${index+1}: ${label}`}>{index+1}</span>}<small>{label}</small></div>)}</nav>
        <div className="sl-checkout-form-title"><ClipboardList size={21} aria-hidden="true" /><h2 id="loan-form-heading" tabIndex={-1}>{wizardSteps[step]}</h2></div>
        <div key={step} className="sl-wizard-panel" data-direction={direction}>
        <section role="group" hidden={step!==0} aria-labelledby="loan-borrower" className="sl-form-section space-y-3 text-sm">
          <h3 id="loan-borrower" className="sl-checkout-section-title">{tr('Informasi peminjam', 'Borrower details')}</h3>
          {user && <dl className="space-y-2"><div><dt className="text-slate-600">Nama lengkap</dt><dd className="font-semibold">{user.name}</dd></div><div><dt className="text-slate-600">Email</dt><dd className="break-all">{user.email}</dd></div><div><dt className="text-slate-600">Kategori peminjam</dt><dd>Mahasiswa</dd></div></dl>}
          {!signedIn && <div className="grid sm:grid-cols-2 gap-4">
            {(['name', 'email'] as const).map(key => <div key={key}>
              <label htmlFor={`loan-${key}`} className="block font-semibold mb-2">{key === 'name' ? tr('Nama penanggung jawab', 'Contact person name') : 'Email'} *</label>
              <Input id={`loan-${key}`} type={key === 'email' ? 'email' : 'text'} maxLength={100} required disabled={locked} value={borrower[key]}
                onChange={event => { onDraftChange({ ...draft, borrower: { ...borrower, [key]: event.target.value } }); setErrors({}); }} aria-invalid={!!(errors[key]||(showStepErrors&&stepIssues[0][key]))} aria-describedby={errors[key]||(showStepErrors&&stepIssues[0][key])?`loan-error-${key}`:undefined} />
              {fieldError(key)}
            </div>)}
          </div>}
          {optionsLoading&&<p role="status">Memeriksa dukungan field tambahan...</p>}
          <p id="additional-fields-note" className="text-sm text-slate-600">{canEditDetails ? 'Gunakan nomor telepon 8–15 digit, dengan awalan + jika diperlukan.' : 'Isian kontak dan kegiatan tambahan belum tersedia. Jadwal dan keperluan tetap dapat diisi.'}</p>
          {optionsError&&<div role="alert"><p>{optionsError}</p><button type="button" className="underline min-h-11" onClick={()=>setOptionsRetry(value=>value+1)}>Coba Status Form Lagi</button></div>}
          {unsupportedDraft&&<p role="alert">Draft memuat field tambahan yang tidak didukung backend saat ini. Data tidak dibuang atau dikirim sebagian.</p>}
          <fieldset disabled={locked||!canEditDetails} className="grid sm:grid-cols-2 gap-4"><legend className="sr-only">Kontak tambahan</legend>{extraInput('phone','Nomor telepon',true)}{extraInput('borrowerIdentifier','NIM / ID peminjam')}{extraInput('unit','Program studi / unit')}</fieldset>
        </section>
        <section role="group" hidden={step!==0} className="sl-form-section space-y-3" aria-labelledby="loan-activity"><h3 id="loan-activity" className="sl-checkout-section-title">{tr('Informasi kegiatan', 'Activity details')}</h3>
          <fieldset disabled={locked||!canEditDetails} className="grid sm:grid-cols-2 gap-4"><legend className="sr-only">Informasi kegiatan tambahan</legend>{extraInput('activityName','Nama kegiatan',true)}{extraInput('activityLocation','Lokasi kegiatan',true)}<div className="sm:col-span-2"><label htmlFor="loan-activityDescription" className="block text-sm font-semibold mb-2">Deskripsi Kegiatan {signedIn ? '(opsional)' : '*'}</label><Textarea id="loan-activityDescription" rows={3} maxLength={FORM_LIMITS.activityDescription} value={details.activityDescription} onChange={event=>editDetails('activityDescription',event.target.value)} required={!signedIn} aria-invalid={!!(errors.activityDescription||(showStepErrors&&stepIssues[0].activityDescription))} aria-describedby={`additional-fields-note${errors.activityDescription||(showStepErrors&&stepIssues[0].activityDescription)?' loan-error-activityDescription':''}`} className="rounded-xl text-base" />{fieldError('activityDescription')}</div></fieldset>
          <label htmlFor="loan-reason" className="block text-sm font-semibold">{tr('Tujuan / keperluan peminjaman', 'Purpose of the loan')}</label>
          <Textarea id="loan-reason" required rows={4} maxLength={REASON_MAX} disabled={locked} value={draft.reason} onChange={event=>edit('reason',event.target.value)} aria-invalid={!!errors.reason} aria-describedby="loan-reason-limit loan-error-reason" className="rounded-xl text-base" />
          <p id="loan-reason-limit" className="text-xs text-slate-600">Maksimal {REASON_MAX} karakter.</p>{fieldError('reason')}
        </section>
        <section role="group" hidden={step!==1} className="sl-form-section space-y-4" aria-labelledby="loan-period"><h3 id="loan-period" className="sl-checkout-section-title">{tr('Jadwal peminjaman', 'Loan schedule')}</h3>
          <p id="loan-timezone" className="text-sm text-slate-600">{tr('Pilih rentang dari kalender atau isi tanggal dan jam secara langsung. Semua waktu menggunakan WIB.', 'Choose a range on the calendar or enter the dates and times directly. All times use WIB.')}</p>
          <LoanPeriodPicker start={draft.start} end={draft.end} disabled={locked} onChange={(start,end)=>{onDraftChange({...draft,start,end});setErrors({});setError('');}} />
          <div className="grid sm:grid-cols-2 gap-5 min-w-0">
            {([{key:'start',label:'Tanggal dan waktu mulai',errorKey:'startsAt'},{key:'end',label:'Tanggal dan waktu kembali',errorKey:'endsAt'}] as const).map(field=>{
              const message=errors[field.errorKey]||(draft[field.key]?previewErrors[field.errorKey]:'');
              return <div key={field.key} className="min-w-0">
                <label htmlFor={`loan-${field.key}`} className="block text-sm font-semibold mb-2">{tr(field.label, field.key === 'start' ? 'Start date and time' : 'Return date and time')} (WIB)</label>
                <Input id={`loan-${field.key}`} type="datetime-local" step="60" required disabled={locked} value={draft[field.key]} onChange={event=>edit(field.key,event.target.value)} aria-invalid={!!message} aria-describedby={`loan-timezone${message?` loan-error-${field.errorKey}`:''}`} className="min-h-12 max-w-full rounded-xl text-base" />{fieldError(field.errorKey,message)}
              </div>;
            })}
          </div>
        </section>
        <section role="group" hidden={step!==2} className="sl-form-section space-y-3 text-sm" aria-labelledby="loan-documents">
          <h3 id="loan-documents" className="sl-checkout-section-title flex items-center gap-2"><FileUp size={18} aria-hidden="true"/> {tr('Upload Dokumen', 'Upload Documents')}</h3>
          {!uploadsEnabled && <p role="status" className="sl-checkout-draft-note">{publicIntake
            ? 'Server ini belum mendukung unggahan. Buka versi SmartLend terbaru untuk melampirkan dokumen dan mengirim pengajuan.'
            : signedIn ? 'Unggahan dokumen untuk akun masuk akan tersedia setelah layanan dokumen diaktifkan.' : 'Memeriksa dukungan unggahan dokumen…'}</p>}
          <div className="grid sm:grid-cols-2 gap-3">
            {([
              {kind:'proposal',label:'Proposal Kegiatan *',accept:'.pdf,application/pdf',hint:'Wajib PDF, maksimal 10 MB.'},
              {kind:'identity',label:'Identitas Peminjam (KTM/KTP/SIM) *',accept:'.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp',hint:'JPG, PNG, atau WEBP, maksimal 10 MB.'},
            ] as const).map(({kind,label,accept,hint})=><div className="sl-checkout-document" key={kind}>
              <label id={`loan-${kind}-label`} htmlFor={`loan-${kind}`} className="font-semibold">{label}</label>
              <p id={`loan-${kind}-hint`} className="text-xs text-slate-600">{hint}</p>
              <label className="sl-checkout-file-picker">
                <input id={`loan-${kind}`} type="file" accept={accept} required={uploadsEnabled&&!documents[kind]} disabled={locked||(!uploadsEnabled&&!signedIn)}
                  aria-labelledby={`loan-${kind}-label`} aria-invalid={!!(errors[kind]||documentErrors[kind])}
                  aria-describedby={`loan-${kind}-hint${documentErrors[kind]||errors[kind]?` loan-error-${kind}`:''}`}
                  onChange={event=>{if(event.currentTarget.files?.[0])selectDocument(kind,event.currentTarget.files[0]);event.currentTarget.value='';}} />
                <span aria-hidden="true">{documents[kind]?'Ganti file':'Pilih file'}</span>
                <small aria-live="polite">{documents[kind]?.name??'Belum ada file'}</small>
              </label>
              {documents[kind]&&<button type="button" disabled={locked} className="min-h-11 justify-self-start underline" onClick={()=>selectDocument(kind)}>Hapus {kind==='proposal'?'proposal':'identitas'}</button>}
              {documentErrors[kind] ? <p role="alert" id={`loan-error-${kind}`} className="text-red-700">{documentErrors[kind]}</p> : fieldError(kind)}
            </div>)}
            </div>
        </section>
        {canSubmit && <section role="group" hidden={step!==2} className="sl-form-section space-y-2 text-sm">
          {signedIn && <PolicyDocument />}
          <div className="sl-checkout-consent">
            <input id="loan-acknowledgement" type="checkbox" aria-label={ITEM_LOAN_CONSENT_TEXT} aria-required="true" aria-invalid={!!(showStepErrors&&detailErrors.acknowledgement)||(!acknowledgementPending&&!acknowledgementAvailable)} aria-describedby="loan-acknowledgement-hint" checked={details.acknowledgement.accepted} disabled={locked||!acknowledgementAvailable} onChange={event=>acceptTerms(event.target.checked)} className="mt-1 h-5 w-5 shrink-0" />
            <div className="sl-checkout-consent-copy">
              <p><label htmlFor="loan-acknowledgement">Saya telah membaca dan menyetujui </label><button type="button" aria-haspopup="dialog" disabled={!acknowledgementAvailable} onClick={event=>{termsTrigger.current=event.currentTarget;setTermsOpen(true);}} className="sl-checkout-terms-link">Ketentuan Peminjaman Barang</button><span>.</span></p>
              <button type="button" aria-haspopup="dialog" disabled={!acknowledgementAvailable} onClick={event=>{termsTrigger.current=event.currentTarget;setTermsOpen(true);}} className="sl-checkout-terms-link sl-checkout-terms-read">Baca ketentuan peminjaman barang <span aria-hidden="true">→</span></button>
              <p id="loan-acknowledgement-hint" className={acknowledgementAvailable?'sl-checkout-consent-hint':'sl-checkout-consent-hint is-unavailable'}>
                {acknowledgementAvailable ? (!details.acknowledgement.accepted ? 'Baca dan setujui ketentuan sebelum mengirim pengajuan.' : 'Persetujuan akan dicatat bersama pengajuan.') : acknowledgementPending ? 'Memeriksa dukungan penyimpanan persetujuan...' : acknowledgementUnavailableMessage}
              </p>
            </div>
          </div>
          {fieldError('details')}
        </section>}
        {step===3 && <section role="group" aria-labelledby="loan-review-heading" className="sl-wizard-review"><h3 id="loan-review-heading" className="sl-checkout-section-title">Periksa sebelum mengirim</h3><dl>
          <div><dt>Barang</dt><dd>{chosen.length} jenis barang</dd><button type="button" onClick={()=>{onBrowse?.();}}>Edit Keranjang</button></div>
          <div><dt>Peminjam</dt><dd>{signedIn?user.name:borrower.name}</dd><button type="button" onClick={()=>goToStep(0)}>Edit</button></div>
          <div><dt>Keperluan</dt><dd>{draft.reason.trim()||'Belum diisi'}</dd><button type="button" onClick={()=>goToStep(0)}>Edit</button></div>
          <div><dt>Mulai</dt><dd>{campusTime(preview.startsAt)}</dd><button type="button" onClick={()=>goToStep(1)}>Edit</button></div>
          <div><dt>Kembali</dt><dd>{campusTime(preview.endsAt)}</dd><button type="button" onClick={()=>goToStep(1)}>Edit</button></div>
          <div><dt>Dokumen</dt><dd>{uploadsEnabled?`${Number(!!documents.proposal)+Number(!!documents.identity)} dari 2 file dipilih`:'Unggahan tidak tersedia'}</dd><button type="button" onClick={()=>goToStep(2)}>Edit</button></div>
        </dl><p>Keputusan awal: Menunggu Persetujuan. Ketersediaan diperiksa Admin.</p></section>}
        </div>
        {step===3 && !valid && <div role="status" className="sl-checkout-draft-note">Masih ada isian yang perlu diperiksa. Gunakan tombol Edit pada ringkasan untuk kembali ke langkah terkait.</div>}
        {fieldError('form')}
        {error&&<div role="alert" className="bg-red-50 text-red-800 p-4 rounded-xl text-sm break-words">{error} Keranjang dan draft tidak dihapus. {draft.attempt&&'Hasil belum dikonfirmasi. Retry memakai kunci dan data yang sama; periksa Peminjaman Saya jika ragu.'}</div>}
        {draft.attempt&&!loading&&<p className="text-sm text-slate-600">Data pengiriman dikunci untuk mencegah duplikasi saat retry. Perubahan Keranjang tidak mengubah request yang sedang dicoba ulang.</p>}
        {!canAdvance && step<3 && <p className="text-sm text-slate-600" aria-live="polite">Lengkapi isian pada langkah ini untuk melanjutkan.</p>}
        <div className="flex flex-wrap gap-3">
          {step>0 && <Button type="button" variant="outline" onClick={()=>goToStep(step-1)} className="min-h-12 rounded-xl">Kembali</Button>}
          {step<3 && <Button type="button" disabled={!canAdvance} onClick={nextStep} className="min-h-12 rounded-xl bg-[#BE1E2D] text-white">Lanjut: {wizardSteps[step+1]}</Button>}
          {step===3 && canSubmit && <>
            <Button id="loan-submit" type="submit" disabled={loading||!valid} className="min-h-12 rounded-xl bg-[#BE1E2D] text-white whitespace-normal">{loading?tr('Mengirim pengajuan...', 'Submitting request...'):draft.attempt?tr('Coba Kirim Lagi dengan Aman', 'Retry Safely'):tr('Kirim Pengajuan', 'Submit Request')}</Button>
            {signedIn && <Button type="button" variant="outline" onClick={onHistory} className="min-h-12 rounded-xl whitespace-normal">Peminjaman Saya</Button>}
          </>}
          <Button type="button" variant="outline" disabled={locked} onClick={event=>{cancelTrigger.current=event.currentTarget;setCancelOpen(true);}} className="min-h-12 rounded-xl">{tr('Batalkan Draft', 'Cancel Draft')}</Button>
        </div>
      </form>
    </div>
    <Dialog open={termsOpen} onOpenChange={setTermsOpen}><DialogContent showCloseButton={false} overlayClassName="sl-item-terms-overlay" onCloseAutoFocus={event=>{event.preventDefault();termsTrigger.current?.focus({preventScroll:true});}} className="sl-item-terms-dialog" style={{width:'min(960px, calc(100vw - 32px))',maxWidth:'none',height:'min(800px, calc(100dvh - 32px))',maxHeight:'calc(100dvh - 32px)'}}>
      <DialogHeader className="sl-item-terms-header">
        <div className="sl-item-terms-title-row"><div><DialogTitle className="flex items-center gap-2"><ShieldCheck size={20} aria-hidden="true"/> Ketentuan Peminjaman Barang</DialogTitle><DialogDescription>Harap membaca ketentuan berikut sebelum mengajukan peminjaman inventaris.</DialogDescription></div><button type="button" aria-label="Tutup ketentuan" onClick={()=>setTermsOpen(false)} className="sl-item-terms-close"><X size={20} aria-hidden="true"/></button></div>
      </DialogHeader>
      <div className="sl-item-terms-summary" aria-label="Ringkasan penting">
        <p><span aria-hidden="true">01</span> Pengajuan harus disetujui Admin dan dikonfirmasi Petugas Gudang.</p>
        <p><span aria-hidden="true">02</span> Barang diperiksa saat diserahkan dan dikembalikan.</p>
        <p><span aria-hidden="true">03</span> Keterlambatan, kerusakan, atau kehilangan dapat dikenai tindak lanjut sesuai hasil pemeriksaan.</p>
      </div>
      <div className="sl-item-terms-layout" data-lenis-prevent>
        <nav className="sl-item-terms-nav" aria-label="Navigasi pasal">
          <p className="sl-item-terms-nav-label">Daftar pasal</p>
          {itemLoanTerms.map((term,index)=><button key={term.title} type="button" aria-current={activeTermsIndex===index?'location':undefined} onClick={()=>{setActiveTermsIndex(index);termsSectionRefs.current[index]?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});}}><span>{String(index+1).padStart(2,'0')}</span><span>{term.title}</span></button>)}
        </nav>
        <div className="sl-item-terms-articles" data-lenis-prevent>
          {itemLoanTerms.map((term,index)=><article id={`item-loan-article-${index+1}`} key={term.title} ref={element=>{termsSectionRefs.current[index]=element;}} className="sl-item-terms-article">
            <h3><span>Pasal {index+1}</span>{term.title}</h3>
            <ol>{term.points.map((point,pointIndex)=><li key={pointIndex}>{point}</li>)}</ol>
          </article>)}
        </div>
      </div>
      <div className="sl-item-terms-footer"><p>Persetujuan ketentuan tidak menggantikan pemeriksaan dan konfirmasi pengelola.</p><Button type="button" onClick={()=>setTermsOpen(false)} className="min-h-11 rounded-lg bg-[#BE1E2D] text-white">Kembali ke Formulir</Button></div>
    </DialogContent></Dialog>
    <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}><DialogContent onCloseAutoFocus={event=>{event.preventDefault();scheduleTrigger.current?.focus({preventScroll:true});}} className="bg-white rounded-2xl p-4 sm:p-6 overflow-y-auto" style={{width:'min(1040px, calc(100vw - 32px))',maxWidth:'none',maxHeight:'calc(100dvh - 32px)'}}><DialogHeader><DialogTitle>Jadwal alokasi barang</DialogTitle><DialogDescription>Pilih barang dan tanggal untuk melihat jumlah yang teralokasi per jam.</DialogDescription></DialogHeader>
      {scheduleOpen&&(schedule?<BookingSchedule {...schedule} />:<ScheduleContainer items={items} initialItemId={chosen[0]?.itemId} initialMonth={civilDate(draft.start)??undefined} />)}
      <Button type="button" variant="outline" onClick={()=>setScheduleOpen(false)} className="min-h-11">Tutup Jadwal</Button>
    </DialogContent></Dialog>
    <Dialog open={cancelOpen} onOpenChange={setCancelOpen}><DialogContent onCloseAutoFocus={event=>{event.preventDefault();cancelTrigger.current?.focus({preventScroll:true});}} className="bg-white rounded-2xl p-5" style={{width:'min(520px, calc(100vw - 32px))',maxWidth:'none'}}><DialogHeader><DialogTitle>Batalkan draft form?</DialogTitle><DialogDescription>Isian form akan dikosongkan. Barang di Keranjang tetap ada. Ini tidak membatalkan atau menghapus pengajuan yang sudah tersimpan.</DialogDescription></DialogHeader><Button type="button" variant="outline" onClick={()=>setCancelOpen(false)}>Lanjut Mengisi</Button><Button type="button" onClick={()=>{if(locked)return;clearSavedWizard();onDraftChange(emptyLoanDraft());setStep(0);setErrors({});setError('');setCancelOpen(false);onBack();}}>Kosongkan Draft Form</Button></DialogContent></Dialog>
  </section>;
}
