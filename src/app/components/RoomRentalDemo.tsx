import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createDemoRoomRental, loanDocumentType, type DemoRoomRentalInput, type LoanDocuments, type SavedLoan } from '../api';
import type { RoomRequestMode, VenueId } from '../data/campus-venues';
import { jakartaToUtc, REASON_MAX } from '../loan-validation.mjs';
import { ACKNOWLEDGEMENT_VERSION, FORM_LIMITS, ROOM_ACKNOWLEDGEMENT_TEXT } from '../loan-form-validation.mjs';
import { campusTime } from './LoanSummary';
import { LoanPeriodPicker } from './loans/LoanPeriodPicker';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { useLanguage } from '../i18n/LanguageProvider';
import { formatRoomTariff } from '../admin-whatsapp.mjs';
import { estimatedRoomTariff } from '../room-rental-tariffs.mjs';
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

export function RoomRentalDemo({ venue, label, venueName, mode, available, actionLabel, roomOptions = [], facilityPhoto, classroomPhoto }: {
  venue: VenueId; label: string; venueName?: string; mode: RoomRequestMode; available: boolean | null; actionLabel?: string;
  roomOptions?: readonly RoomRequestOption[]; facilityPhoto?: FacilityPhoto; classroomPhoto?: FacilityPhoto;
}) {
  const { tr } = useLanguage();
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
  const facilityTarget = venueName ?? label;
  const roomTarget = selectedRoom?.name ?? facilityTarget;
  const estimatedTariff = student ? null : estimatedRoomTariff({ venueId: venue, code: selectedRoom?.code, name: selectedRoom?.name });
  const fixedRateVenue = venue === 'btp' || venue === 'tult';
  const fixedTariff = fixedRateVenue && estimatedTariff !== null;
  const tariffDescription = student || estimatedTariff === null ? '' : fixedTariff
    ? tr('Tarif tetap per pengajuan', 'Fixed rate per request') + ': ' + formatRoomTariff(estimatedTariff)
    : tr('Estimasi tarif flat per pengajuan', 'Estimated flat rate per request') + ': ' + formatRoomTariff(estimatedTariff);
  const showTariff = !student && estimatedTariff !== null;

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
      setMessage('Masukkan nomor WhatsApp yang valid, lalu periksa kode negara dan nomor lokalnya.');
      form.querySelector<HTMLInputElement>('#room-phone')?.focus();
      return;
    }
    if (!input.startsAt || !input.endsAt || input.endsAt <= input.startsAt) {
      setMessage('Waktu selesai harus setelah waktu mulai.');
      return;
    }
    if (Date.parse(input.startsAt) < Date.now()) {
      setMessage('Waktu mulai harus di masa mendatang.');
      return;
    }
    const file = (field: string) => (form.elements.namedItem(field) as HTMLInputElement | null)?.files?.[0];
    const files = { identity: file('identity'), proposal: file('proposal') };
    if (!files.identity || !['image/jpeg', 'image/png', 'image/webp'].includes(loanDocumentType(files.identity)) || files.identity.size > 10 * 1024 ** 2) {
      setMessage(student
        ? 'Unggah foto KTM dalam format JPG, PNG, atau WEBP, maksimal 10 MB.'
        : 'Unggah identitas penanggung jawab dalam format JPG, PNG, atau WEBP, maksimal 10 MB.');
      return;
    }
    if (!files.proposal || loanDocumentType(files.proposal) !== 'application/pdf' || files.proposal.size > 10 * 1024 ** 2) {
      setMessage('Proposal kegiatan wajib berupa PDF, maksimal 10 MB.');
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
      setMessage(detail || (error instanceof Error ? error.message : 'Pengajuan ruang gagal dikirim. Silakan coba lagi.'));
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
          <DialogTitle>{tr(`Pilih ruang ${venueName ?? label}`, `Choose a room at ${venueName ?? label}`)}</DialogTitle>
          <DialogDescription>{tr('Pilih satu ruang yang ingin diajukan. Formulir akan menampilkan pilihan ini sebelum dikirim.', 'Choose one room to request. The form will show your choice before you submit.')}</DialogDescription>
        </DialogHeader>
        {pickerPhoto && <figure className="sl-room-picker-photo"><img key={pickerPhoto.src} src={pickerPhoto.src} alt={pickerPhoto.alt} /></figure>}
        <fieldset className="sl-room-picker-options" aria-describedby="sl-room-picker-note">
          <legend className="sr-only">{tr('Pilih satu ruang untuk pengajuan', 'Choose one room for your request')}</legend>
          {roomOptions.map(room => {
            const roomTariff = student ? null : estimatedRoomTariff({ venueId: venue, code: room.code, name: room.name });
            const rateLabel = roomTariff !== null
              ? (fixedRateVenue ? tr('Tarif tetap per pengajuan', 'Fixed rate per request') : tr('Estimasi flat per pengajuan', 'Estimated flat rate per request')) + ': ' + formatRoomTariff(roomTariff)
              : '';
            return <label key={room.code} className="sl-room-picker-option" data-selected={selectedRoomCode === room.code}>
              <input type="radio" name="room-selection" value={room.code} checked={selectedRoomCode === room.code}
                onChange={() => setSelectedRoomCode(room.code)} />
              <span className="sl-room-picker-copy"><strong>{room.name}</strong><small>{tr('Kapasitas', 'Capacity')} {room.capacity.toLocaleString('id-ID')} {tr('orang', 'people')}</small>{!student&&roomTariff !== null&&<small className="sl-room-picker-price">{rateLabel}</small>}</span>
            </label>;
          })}
        </fieldset>
        <p id="sl-room-picker-note" className={`sl-room-picker-note${student ? ' is-student' : ''}`}>{student
          ? tr('Jadwal dan ketersediaan ruang akan dikonfirmasi pengelola.', 'The manager will confirm room availability and scheduling.')
          : fixedRateVenue
            ? tr('Tarif tetap untuk setiap pengajuan. Jadwal dan ketersediaan ruang tetap dikonfirmasi pengelola.', 'The rate is fixed per request. The manager confirms the schedule and room availability.')
            : tr('Tarif yang tercantum merupakan estimasi flat per pengajuan; durasi tidak mengubah estimasi. Tarif final, jadwal, dan ketersediaan ruang dikonfirmasi pengelola.', 'Listed rates are flat estimates per request; duration does not change the estimate. The manager confirms the final rate, schedule, and room availability.')}</p>
        <div className="sl-room-picker-actions">
          <DialogClose asChild><button type="button" className="sl-room-picker-cancel">{tr('Batal', 'Cancel')}</button></DialogClose>
          <button type="button" className="sl-campus-demo-button" disabled={!selectedRoom}
            onClick={() => { if (selectedRoom) { setMessage(''); setRoomPickerStep('form'); } }}>
            {tr('Lanjutkan pengajuan', 'Continue request')}
          </button>
        </div>
      </> : <>
      <DialogHeader className="pr-8">
        <DialogTitle>{student ? 'Peminjaman Mahasiswa' : 'Sewa Umum'} · {label}</DialogTitle>
        <DialogDescription>{student
          ? 'Lengkapi informasi peminjam, proposal kegiatan, identitas mahasiswa, dan jadwal. Pengelola akan meninjau kelengkapan pengajuan serta mengonfirmasi ketersediaan ruang.'
          : 'Lengkapi kontak penanggung jawab, proposal kegiatan, identitas penanggung jawab, dan jadwal penggunaan. Pengelola akan meninjau permohonan serta mengonfirmasi ketersediaan ruang.'}</DialogDescription>
      </DialogHeader>
      {receipt ? <div role="status" className="sl-campus-demo-success">
        <p><strong>{receipt.number}</strong> · Menunggu Persetujuan</p>
        <p>{roomTarget} · {campusTime(receipt.startsAt)} → {campusTime(receipt.endsAt)}</p>
        <p>Simpan nomor pengajuan. Pengelola menggunakan nomor WhatsApp yang Anda isi untuk menyampaikan keputusan.</p>
        {showTariff && <p>{fixedTariff
          ? 'Tarif tetap per pengajuan: ' + formatRoomTariff(estimatedTariff!) + '.'
          : 'Estimasi tarif flat per pengajuan: ' + formatRoomTariff(estimatedTariff!) + '. Tarif final dan keputusan disampaikan pengelola.'}</p>}
      </div> : <form className="sl-campus-demo-form" onSubmit={submit} onChange={() => setMessage('')}>
        <fieldset disabled={pending} className="sl-campus-demo-fields">
          <section className="sl-campus-room-summary" aria-label="Ringkasan ruang yang diajukan">
            <div><span>{tr('Fasilitas', 'Facility')}</span><strong>{facilityTarget}</strong></div>
            <div><span>{tr('Ruang yang diajukan', 'Requested room')}</span><strong>{roomTarget}</strong></div>
            {selectedRoom && <div><span>{tr('Kapasitas', 'Capacity')}</span><strong>{selectedRoom.capacity.toLocaleString('id-ID')} {tr('orang', 'people')}</strong></div>}
            {showTariff && <div><span>{tr('Tarif sewa', 'Rental rate')}</span><strong>{tariffDescription}</strong></div>}
          </section>
          {selectedRoom && <input type="hidden" name="roomCode" value={selectedRoom.code} />}
          <section className="sl-campus-demo-section" aria-labelledby="room-borrower">
            <h3 id="room-borrower" className="font-bold">Informasi peminjam</h3>
            <div className="sl-campus-demo-grid">
              <label>Nama penanggung jawab<input ref={formFirstFieldRef} name="name" maxLength={100} autoComplete="name" required /></label>
              <label>Email<input type="email" name="email" maxLength={100} autoComplete="email" required /></label>
              <div className="sl-phone-field">
                <label htmlFor="room-phone">Nomor telepon / WhatsApp</label>
                <InternationalPhoneInput id="room-phone" name="phone" required placeholder="89515996210" />
                <small>Pilih negara lalu masukkan nomor tanpa kode negara. Untuk Indonesia, angka 0 di awal dihapus otomatis.</small>
              </div>
              {student && <label>NIM mahasiswa<input name="borrowerIdentifier" maxLength={FORM_LIMITS.borrowerIdentifier} required /></label>}
              <label>Program studi / unit (opsional)<input name="unit" maxLength={FORM_LIMITS.unit} /></label>
            </div>
          </section>
          <section className="sl-campus-demo-section border-t pt-3" aria-labelledby="room-documents">
            <h3 id="room-documents" className="font-bold">Upload Dokumen</h3>
            <div className="sl-campus-demo-grid">
              <label>Proposal kegiatan *<input type="file" name="proposal" accept=".pdf,application/pdf" required /><small>Wajib PDF, maksimal 10 MB.</small></label>
              <label>{student ? 'Foto KTM *' : 'Identitas penanggung jawab *'}<input type="file" name="identity" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" required />
                {!student && <small>WNI: unggah KTP atau SIM. WNA: unggah halaman biodata paspor.</small>}
                <small>Wajib JPG, PNG, atau WEBP, maksimal 10 MB.</small></label>
            </div>
          </section>
          <section className="sl-campus-demo-section border-t pt-3" aria-labelledby="room-activity">
            <h3 id="room-activity" className="font-bold">Informasi kegiatan</h3>
            <div className="sl-campus-demo-grid">
              <label>Nama kegiatan<input name="activityName" maxLength={FORM_LIMITS.activityName} required /></label>
              <label>Jumlah peserta<input type="number" name="participants" min="1" required /></label>
            </div>
            <label>Deskripsi kegiatan<textarea name="activityDescription" maxLength={FORM_LIMITS.activityDescription} rows={3} required /></label>
            <label>Keperluan<textarea name="reason" maxLength={REASON_MAX} rows={2} required /></label>
          </section>
          <section className="sl-campus-demo-section border-t pt-3" aria-labelledby="room-period">
            <h3 id="room-period" className="font-bold">Jadwal penggunaan ruangan</h3>
            <details>
              <summary className="cursor-pointer text-sm font-semibold">Pilih tanggal dari kalender</summary>
              <LoanPeriodPicker start={start} end={end} disabled={pending} resource="room"
                onChange={(nextStart, nextEnd) => { setStart(nextStart); setEnd(nextEnd); setMessage(''); }} />
            </details>
            <div className="sl-campus-demo-grid">
              <label>Tanggal dan waktu mulai (WIB)<input type="datetime-local" name="check-in" value={start} onChange={event => setStart(event.target.value)} required /></label>
              <label>Tanggal dan waktu selesai (WIB)<input type="datetime-local" name="check-out" value={end} onChange={event => setEnd(event.target.value)} required /></label>
            </div>
          </section>
          {showTariff && <p className="sl-room-rental-rate-note"><strong>{tr('Informasi tarif:', 'Rate information:')}</strong> {estimatedTariff !== null
            ? fixedTariff
              ? tr('Tarif tetap per pengajuan: ', 'Fixed rate per request: ') + formatRoomTariff(estimatedTariff) + tr('. Jadwal dan ketersediaan ruang dikonfirmasi pengelola.', '. The manager confirms schedule and room availability.')
              : tr('Estimasi tarif flat per pengajuan: ', 'Estimated flat rate per request: ') + formatRoomTariff(estimatedTariff) + tr('. Durasi hanya untuk pemeriksaan jadwal dan tidak mengubah estimasi. Tarif final dikonfirmasi pengelola.', '. Duration is used for schedule review and does not change the estimate.')
            : null}</p>}
          <label className="sl-campus-demo-ack rounded-lg border border-rose-200 bg-rose-50 p-3">
            <input type="checkbox" name="acknowledgement" required />
            {ROOM_ACKNOWLEDGEMENT_TEXT}
          </label>
          {available !== true && <p role="status">{available === null
            ? 'Memeriksa layanan pengajuan ruangan…'
            : 'Layanan pengajuan ruangan sedang tidak tersedia. Silakan coba kembali atau hubungi pengelola gedung.'}</p>}
          <button type="submit" className="sl-campus-demo-button" disabled={!available}>
            {pending ? 'Mengirim…' : student ? 'Kirim pengajuan peminjaman' : 'Kirim pengajuan sewa'}
          </button>
        </fieldset>
        {message && <p role="alert">{message}</p>}
      </form>}
      </>}
    </DialogContent>
  </Dialog>;
}
