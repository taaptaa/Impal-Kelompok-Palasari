import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createDemoRoomRental, loanDocumentType, type DemoRoomRentalInput, type LoanDocuments, type SavedLoan } from '../api';
import type { RoomRequestMode, VenueId } from '../data/campus-venues';
import { jakartaToUtc, REASON_MAX } from '../loan-validation.mjs';
import { ACKNOWLEDGEMENT_VERSION, FORM_LIMITS, ROOM_ACKNOWLEDGEMENT_TEXT } from '../loan-form-validation.mjs';
import { LoanPeriodPicker } from './loans/LoanPeriodPicker';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { useLanguage, type Locale } from '../i18n/LanguageProvider';
import { formatRoomTariff } from '../admin-whatsapp.mjs';
import { officialRoomTariff } from '../room-rental-tariffs.mjs';
import { InternationalPhoneInput } from './InternationalPhoneInput';

interface RoomRequestOption {
  code: string;
  name: string;
  capacity: number;
}

interface FacilityPhoto {
  src: string;
  alt: string;
}

function localizeRoomName(value: string, locale: Locale) {
  if (locale === 'id') return value;
  const exact: Record<string, string> = {
    'Aula Besar Lt 1 (Auditorium)': 'Main Hall, Level 1 (Auditorium)',
    'Aula TULT Lantai 16': 'TULT Auditorium, Floor 16',
    'Aula TULT Lt 16': 'TULT Auditorium, Floor 16',
    'Aula FKS · Lantai 5': 'FKS Hall · Floor 5',
    'Aula FKS Lantai 5': 'FKS Hall, Floor 5',
    'Aula FIT · Lantai 4': 'FIT Hall · Floor 4',
    'Aula FIT Lantai 4': 'FIT Hall, Floor 4',
    'Lapangan Futsal': 'Futsal Court',
    'Lapangan Voli': 'Volleyball Court',
    'Lapangan Basket': 'Basketball Court',
    'Lapangan Tennis A': 'Tennis Court A',
    'Lapangan Tennis B': 'Tennis Court B',
    'Lapangan Bulutangkis A': 'Badminton Court A',
    'Lapangan Bulutangkis B': 'Badminton Court B',
  };
  if (exact[value]) return exact[value];
  return value
    .replace(/^Gedung\s+/, 'Building ')
    .replace(/^Aula\s+/, 'Hall ')
    .replace(/^Ruang\s+MULMED\s+Ged\.\s+/, 'MULMED Room, Building ')
    .replace(/^Ruang\s+/, 'Room ')
    .replace(/\bGed\.\s+/g, 'Building ')
    .replace(/\bGedung\s+/g, 'Building ')
    .replace(/\bLantai\s+/g, 'Floor ')
    .replace(/\bLapangan\s+Tennis\b/g, 'Tennis Court')
    .replace(/\bLapangan\s+/g, 'Court ');
}

function formatRoomDateTime(value: string, locale: Locale) {
  return `${new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'id-ID', {
    timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(value))} WIB`;
}

const englishRoomErrors: Record<string, string> = {
  'Jenis pengajuan tidak sesuai dengan gedung yang dipilih.': 'This request type is not available for the selected building.',
  'Pilih ruang yang tersedia untuk jenis pengajuan ini di fasilitas tersebut.': 'Choose a room available for this request type.',
  'Pilih fasilitas yang menerima pengajuan melalui SmartLend.': 'Choose a facility that accepts requests through SmartLend.',
  'Proposal kegiatan wajib diunggah dalam format PDF.': 'Upload the event proposal as a PDF.',
  'Proposal kegiatan wajib berupa PDF, maksimal 10 MB.': 'Upload the event proposal as a PDF file no larger than 10 MB.',
  'Jumlah peserta minimal satu orang.': 'Enter at least one participant.',
  'Jumlah peserta melebihi kapasitas ruang yang dipilih.': 'The participant count exceeds this room’s capacity.',
  'Deskripsi kegiatan wajib diisi.': 'Enter an event description.',
  'NIM mahasiswa wajib diisi.': 'Enter the student ID number.',
  'Masukkan nama yang valid (maksimal 100 karakter).': 'Enter a valid name with no more than 100 characters.',
  'Masukkan email yang valid.': 'Enter a valid email address.',
};

function localizeRoomError(message: string, locale: Locale) {
  if (locale === 'id') return message;
  return englishRoomErrors[message] ?? 'The room request could not be submitted. Check the form and try again.';
}

export function RoomRentalDemo({ venue, label, venueName, mode, available, actionLabel, roomOptions = [], facilityPhoto, classroomPhoto }: {
  venue: VenueId; label: string; venueName?: string; mode: RoomRequestMode; available: boolean | null; actionLabel?: string;
  roomOptions?: readonly RoomRequestOption[]; facilityPhoto?: FacilityPhoto; classroomPhoto?: FacilityPhoto;
}) {
  const { locale, tr } = useLanguage();
  const [open, setOpen] = useState(false);
  const [roomPickerStep, setRoomPickerStep] = useState<'choose' | 'form'>('form');
  const [selectedRoomCode, setSelectedRoomCode] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState<SavedLoan | null>(null);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const inFlight = useRef(false);
  const attempt = useRef<{ payload: string; key: string; files?: LoanDocuments } | null>(null);
  const formFirstFieldRef = useRef<HTMLInputElement | null>(null);
  const student = mode === 'student';
  const chooseRoomFirst = roomOptions.length > 1;
  const selectedRoom = roomOptions.find(room => room.code === selectedRoomCode) ?? (roomOptions.length === 1 ? roomOptions[0] : undefined);
  const pickerPhoto = venue === 'tult' && selectedRoom?.code.startsWith('TULT-07-') ? classroomPhoto ?? facilityPhoto : facilityPhoto;
  const facilityTarget = localizeRoomName(venueName ?? label, locale);
  const roomTarget = localizeRoomName(selectedRoom?.name ?? facilityTarget, locale);
  const catalogTariff = student ? null : officialRoomTariff({ venueId: venue, code: selectedRoom?.code, name: selectedRoom?.name });
  const tariffDescription = student || catalogTariff === null ? ''
    : tr('Tarif katalog per pengajuan', 'Catalog rate per request') + ': ' + formatRoomTariff(catalogTariff);
  const showTariff = !student && catalogTariff !== null;

  useEffect(() => {
    if (open && chooseRoomFirst && roomPickerStep === 'form') formFirstFieldRef.current?.focus({ preventScroll: true });
  }, [open, chooseRoomFirst, roomPickerStep]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !available) return;
    if (chooseRoomFirst && !selectedRoom) {
      setMessage(tr('Pilih ruang sebelum melanjutkan pengajuan.', 'Choose a room before continuing the request.'));
      return;
    }
    const form = event.currentTarget;
    const values = new FormData(form);
    const value = (field: string) => String(values.get(field) ?? '').trim();
    const input: DemoRoomRentalInput = {
      venue,
      ...(selectedRoom ? { roomCode: selectedRoom.code } : {}),
      mode,
      participants: Number(value('participants')),
      borrower: { name: value('name'), email: value('email') },
      startsAt: jakartaToUtc(value('check-in')),
      endsAt: jakartaToUtc(value('check-out')),
      reason: value('reason'),
      details: {
        phone: value('phone'),
        borrowerIdentifier: value('borrowerIdentifier'),
        unit: value('unit'),
        activityName: value('activityName'),
        activityLocation: label,
        activityDescription: value('activityDescription'),
        acknowledgement: { version: ACKNOWLEDGEMENT_VERSION, accepted: values.has('acknowledgement') },
      },
    };
    if (!/^\+[1-9][0-9]{7,14}$/.test(input.details.phone)) {
      setMessage(tr('Masukkan nomor WhatsApp yang valid, lalu periksa kode negara dan nomor lokalnya.', 'Enter a valid WhatsApp number and check the country code and local number.'));
      form.querySelector<HTMLInputElement>('#room-phone')?.focus();
      return;
    }
    if (!input.startsAt || !input.endsAt || input.endsAt <= input.startsAt) {
      setMessage(tr('Waktu selesai harus setelah waktu mulai.', 'The end time must be after the start time.'));
      return;
    }
    if (Date.parse(input.startsAt) < Date.now()) {
      setMessage(tr('Waktu mulai harus di masa mendatang.', 'The start time must be in the future.'));
      return;
    }
    const file = (field: string) => (form.elements.namedItem(field) as HTMLInputElement | null)?.files?.[0];
    const files = { identity: file('identity'), proposal: file('proposal') };
    if (!files.identity || !['image/jpeg', 'image/png', 'image/webp'].includes(loanDocumentType(files.identity)) || files.identity.size > 10 * 1024 ** 2) {
      setMessage(student
        ? tr('Unggah foto KTM dalam format JPG, PNG, atau WEBP, maksimal 10 MB.', 'Upload a student ID image in JPG, PNG, or WEBP format, up to 10 MB.')
        : tr('Unggah identitas penanggung jawab dalam format JPG, PNG, atau WEBP, maksimal 10 MB.', 'Upload the contact person’s ID in JPG, PNG, or WEBP format, up to 10 MB.'));
      return;
    }
    if (!files.proposal || loanDocumentType(files.proposal) !== 'application/pdf' || files.proposal.size > 10 * 1024 ** 2) {
      setMessage(tr('Proposal kegiatan wajib berupa PDF, maksimal 10 MB.', 'Upload the event proposal as a PDF file no larger than 10 MB.'));
      return;
    }
    const payload = JSON.stringify(input);
    if (attempt.current?.payload !== payload || attempt.current.files?.identity !== files?.identity || attempt.current.files?.proposal !== files?.proposal) {
      attempt.current = { payload, key: crypto.randomUUID(), files };
    }
    inFlight.current = true;
    setMessage('');
    setPending(true);
    try {
      const documents = { identity: files.identity, proposal: files.proposal };
      setReceipt(await createDemoRoomRental(input, attempt.current.key, documents));
      attempt.current = null;
    } catch (error) {
      const detail = error instanceof Error && 'fields' in error ? Object.values(error.fields as Record<string,string>)[0] : '';
      const errorMessage = detail || (error instanceof Error ? error.message : 'Pengajuan ruang gagal dikirim. Silakan coba lagi.');
      setMessage(localizeRoomError(errorMessage, locale));
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return <Dialog open={open} onOpenChange={next => {
    if (inFlight.current) return;
    setOpen(next);
    if (!next) {
      setMessage('');
      setReceipt(null);
      setStart('');
      setEnd('');
    }
  }}>
    <DialogTrigger className="sl-campus-demo-button" onClick={() => setRoomPickerStep(chooseRoomFirst ? 'choose' : 'form')}>
      {actionLabel ?? (student ? tr('Ajukan pinjam', 'Request a booking') : tr('Ajukan sewa', 'Request a rental'))}
    </DialogTrigger>
    <DialogContent className={`sl-campus-demo-dialog${roomPickerStep === 'choose' && chooseRoomFirst ? ' sl-campus-room-picker' : ''}`}>
      {roomPickerStep === 'choose' && chooseRoomFirst ? <>
        <DialogHeader className="pr-8">
          <span className="sl-room-picker-kicker">{student ? tr('PINJAM MAHASISWA', 'STUDENT BOOKING') : tr('SEWA UMUM', 'PUBLIC RENTAL')}</span>
          <DialogTitle>{tr(`Pilih ruang ${venueName ?? label}`, `Choose a room at ${localizeRoomName(venueName ?? label, locale)}`)}</DialogTitle>
          <DialogDescription>{tr('Pilih satu ruang yang ingin diajukan. Formulir akan menampilkan pilihan ini sebelum dikirim.', 'Choose one room to request. The form will show your choice before you submit.')}</DialogDescription>
        </DialogHeader>
        {pickerPhoto && <figure className="sl-room-picker-photo"><img key={pickerPhoto.src} src={pickerPhoto.src} alt={pickerPhoto.alt} /></figure>}
        <fieldset className="sl-room-picker-options" aria-describedby="sl-room-picker-note">
          <legend className="sr-only">{tr('Pilih satu ruang untuk pengajuan', 'Choose one room for your request')}</legend>
          {roomOptions.map(room => {
            const roomTariff = student ? null : officialRoomTariff({ venueId: venue, code: room.code, name: room.name });
            const rateLabel = roomTariff !== null
              ? tr('Tarif katalog per pengajuan', 'Catalog rate per request') + ': ' + formatRoomTariff(roomTariff)
              : '';
            return <label key={room.code} className="sl-room-picker-option" data-selected={selectedRoomCode === room.code}>
              <input type="radio" name="room-selection" value={room.code} checked={selectedRoomCode === room.code}
                onChange={() => setSelectedRoomCode(room.code)} />
              <span className="sl-room-picker-copy"><strong>{localizeRoomName(room.name, locale)}</strong><small>{tr('Kapasitas', 'Capacity')} {room.capacity.toLocaleString(locale === 'en' ? 'en-US' : 'id-ID')} {tr('orang', 'people')}</small>{!student&&roomTariff !== null&&<small className="sl-room-picker-price">{rateLabel}</small>}</span>
            </label>;
          })}
        </fieldset>
        <p id="sl-room-picker-note" className={`sl-room-picker-note${student ? ' is-student' : ''}`}>{student
          ? tr('Jadwal dan ketersediaan ruang akan dikonfirmasi pengelola.', 'The manager will confirm room availability and scheduling.')
          : tr('Tarif mengikuti katalog per pengajuan. Jadwal dan ketersediaan ruang tetap dikonfirmasi pengelola.', 'The catalog rate applies per request. The manager confirms the schedule and room availability.')}</p>
        <div className="sl-room-picker-actions">
          <DialogClose asChild><button type="button" className="sl-room-picker-cancel">{tr('Batal', 'Cancel')}</button></DialogClose>
          <button type="button" className="sl-campus-demo-button" disabled={!selectedRoom}
            onClick={() => { if (selectedRoom) { setMessage(''); setRoomPickerStep('form'); } }}>
            {tr('Lanjutkan pengajuan', 'Continue request')}
          </button>
        </div>
      </> : <>
      <DialogHeader className="pr-8">
        <DialogTitle>{student ? tr('Peminjaman Mahasiswa', 'Student booking') : tr('Sewa Umum', 'Public rental')} · {localizeRoomName(label, locale)}</DialogTitle>
        <DialogDescription>{student
          ? tr('Lengkapi informasi peminjam, proposal kegiatan, identitas mahasiswa, dan jadwal. Pengelola akan meninjau kelengkapan pengajuan serta mengonfirmasi ketersediaan ruang.', 'Enter the borrower’s details, event proposal, student ID, and schedule. Staff will review the request and confirm room availability.')
          : tr('Lengkapi kontak penanggung jawab, proposal kegiatan, identitas penanggung jawab, dan jadwal penggunaan. Pengelola akan meninjau permohonan serta mengonfirmasi ketersediaan ruang.', 'Enter the contact person’s details, event proposal, ID, and requested schedule. Staff will review the request and confirm room availability.')}</DialogDescription>
      </DialogHeader>
      {receipt ? <div role="status" className="sl-campus-demo-success">
        <p><strong>{receipt.number}</strong> · {tr('Menunggu Persetujuan', 'Pending review')}</p>
        <p>{roomTarget} · {formatRoomDateTime(receipt.startsAt, locale)} → {formatRoomDateTime(receipt.endsAt, locale)}</p>
        <p>{tr('Simpan nomor pengajuan. Pengelola menggunakan nomor WhatsApp yang Anda isi untuk menyampaikan keputusan.', 'Save this request number. Staff will send a decision to the WhatsApp number you provided.')}</p>
        {showTariff && <p>{tr('Tarif katalog per pengajuan:', 'Catalog rate per request:')} {formatRoomTariff(catalogTariff!)}.</p>}
      </div> : <form className="sl-campus-demo-form" onSubmit={submit} onChange={() => setMessage('')}>
        <fieldset disabled={pending} className="sl-campus-demo-fields">
          <section className="sl-campus-room-summary" aria-label={tr('Ringkasan ruang yang diajukan', 'Room request summary')}>
            <div><span>{tr('Fasilitas', 'Facility')}</span><strong>{facilityTarget}</strong></div>
            <div><span>{tr('Ruang yang diajukan', 'Requested room')}</span><strong>{roomTarget}</strong></div>
            {selectedRoom && <div><span>{tr('Kapasitas', 'Capacity')}</span><strong>{selectedRoom.capacity.toLocaleString(locale === 'en' ? 'en-US' : 'id-ID')} {tr('orang', 'people')}</strong></div>}
            {showTariff && <div><span>{tr('Tarif sewa', 'Rental rate')}</span><strong>{tariffDescription}</strong></div>}
          </section>
          {selectedRoom && <input type="hidden" name="roomCode" value={selectedRoom.code} />}
          <section className="sl-campus-demo-section" aria-labelledby="room-borrower">
            <h3 id="room-borrower" className="font-bold">{tr('Informasi peminjam', 'Borrower information')}</h3>
            <div className="sl-campus-demo-grid">
              <label>{tr('Nama penanggung jawab', 'Contact person’s name')} *<input ref={formFirstFieldRef} name="name" maxLength={100} autoComplete="name" required /></label>
              <label>Email *<input type="email" name="email" maxLength={100} autoComplete="email" required /></label>
              <div className="sl-phone-field">
                <label htmlFor="room-phone">{tr('Nomor telepon / WhatsApp', 'Phone / WhatsApp number')} *</label>
                <InternationalPhoneInput id="room-phone" name="phone" required placeholder="89515996210" />
                <small>{tr('Pilih negara lalu masukkan nomor tanpa kode negara. Untuk Indonesia, angka 0 di awal dihapus otomatis.', 'Choose a country, then enter the number without its country code. For Indonesia, a leading 0 is removed automatically.')}</small>
              </div>
              {student && <label>{tr('NIM mahasiswa', 'Student ID number')} *<input name="borrowerIdentifier" maxLength={FORM_LIMITS.borrowerIdentifier} required /></label>}
              <label>{student ? tr('Program studi / unit (opsional)', 'Program / unit (optional)') : tr('Asal instansi / unit', 'Organization / unit')} {!student && '*'}<input name="unit" maxLength={FORM_LIMITS.unit} required={!student} /></label>
            </div>
          </section>
          <section className="sl-campus-demo-section border-t pt-3" aria-labelledby="room-documents">
            <h3 id="room-documents" className="font-bold">{tr('Upload Dokumen', 'Upload documents')}</h3>
            <div className="sl-campus-demo-grid sl-campus-demo-documents">
              <label className="sl-campus-demo-document">
                <span className="sl-campus-demo-document-title">{tr('Proposal kegiatan', 'Event proposal')} *</span>
                <input className="sl-campus-demo-document-input" type="file" name="proposal" accept=".pdf,application/pdf" required />
                <span className="sl-campus-demo-document-help">{tr('Wajib PDF, maksimal 10 MB.', 'PDF required, up to 10 MB.')}</span>
              </label>
              <label className="sl-campus-demo-document">
                <span className="sl-campus-demo-document-title">{student ? tr('Foto KTM', 'Student ID image') : tr('Identitas penanggung jawab', 'Contact person’s ID document')} *</span>
                <input className="sl-campus-demo-document-input" type="file" name="identity" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" required />
                <span className="sl-campus-demo-document-help">
                  {!student && <span>{tr('WNI: unggah KTP atau SIM. WNA: unggah halaman biodata paspor.', 'Indonesian citizens: upload a national ID card or driver’s license. International applicants: upload the passport bio page.')}</span>}
                  <span>{tr('Wajib JPG, PNG, atau WEBP, maksimal 10 MB.', 'JPG, PNG, or WEBP required, up to 10 MB.')}</span>
                </span>
              </label>
            </div>
          </section>
          <section className="sl-campus-demo-section border-t pt-3" aria-labelledby="room-activity">
            <h3 id="room-activity" className="font-bold">{tr('Informasi kegiatan', 'Event details')}</h3>
            <div className="sl-campus-demo-grid">
              <label>{tr('Nama kegiatan', 'Event name')} *<input name="activityName" maxLength={FORM_LIMITS.activityName} required /></label>
              <label>{tr('Jumlah peserta', 'Number of participants')} *<input type="number" name="participants" min="1" required /></label>
            </div>
            <label>{tr('Deskripsi kegiatan', 'Event description')} *<textarea name="activityDescription" maxLength={FORM_LIMITS.activityDescription} rows={3} required /></label>
            <label>{tr('Keperluan', 'Purpose')} *<textarea name="reason" maxLength={REASON_MAX} rows={2} required /></label>
          </section>
          <section className="sl-campus-demo-section border-t pt-3" aria-labelledby="room-period">
            <h3 id="room-period" className="font-bold">{tr('Jadwal penggunaan ruangan', 'Room schedule')}</h3>
            <details>
              <summary className="cursor-pointer text-sm font-semibold">{tr('Pilih tanggal dari kalender', 'Choose dates from the calendar')}</summary>
              <LoanPeriodPicker start={start} end={end} disabled={pending} resource="room"
                onChange={(nextStart, nextEnd) => { setStart(nextStart); setEnd(nextEnd); setMessage(''); }} />
            </details>
            <div className="sl-campus-demo-grid">
              <label>{tr('Tanggal dan waktu mulai (WIB)', 'Start date and time (WIB)')} *<input type="datetime-local" name="check-in" value={start} onChange={event => setStart(event.target.value)} required /></label>
              <label>{tr('Tanggal dan waktu selesai (WIB)', 'End date and time (WIB)')} *<input type="datetime-local" name="check-out" value={end} onChange={event => setEnd(event.target.value)} required /></label>
            </div>
          </section>
          {showTariff && <p className="sl-room-rental-rate-note"><strong>{tr('Informasi tarif:', 'Rate information:')}</strong> {catalogTariff !== null
              ? tr('Tarif katalog per pengajuan: ', 'Catalog rate per request: ') + formatRoomTariff(catalogTariff) + tr('. Durasi dipakai untuk pemeriksaan jadwal dan tidak mengubah tarif.', '. Duration is used for schedule review and does not change the rate.')
            : null}</p>}
          <label className="sl-campus-demo-ack rounded-lg border border-rose-200 bg-rose-50 p-3">
            <input type="checkbox" name="acknowledgement" required />
            <span>{tr(ROOM_ACKNOWLEDGEMENT_TEXT, 'I understand that an Admin must review my request and confirm room availability.')} <span aria-hidden="true">*</span></span>
          </label>
          {available !== true && <p role="status">{available === null
            ? tr('Memeriksa layanan pengajuan ruangan…', 'Checking room request service…')
            : tr('Layanan pengajuan ruangan sedang tidak tersedia. Silakan coba kembali atau hubungi pengelola gedung.', 'Room requests are currently unavailable. Try again later or contact the facility manager.')}</p>}
          <button type="submit" className="sl-campus-demo-button" disabled={!available}>
            {pending ? tr('Mengirim…', 'Sending…') : student ? tr('Kirim pengajuan peminjaman', 'Submit booking request') : tr('Kirim pengajuan sewa', 'Submit rental request')}
          </button>
        </fieldset>
        {message && <p role="alert">{message}</p>}
      </form>}
      </>}
    </DialogContent>
  </Dialog>;
}
