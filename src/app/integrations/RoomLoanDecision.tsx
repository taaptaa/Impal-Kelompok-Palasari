import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { decideRoomLoan, type AdminLoan, type RoomLoanAdminDetails } from '../api';
import { formatRoomTariff, officialRoomPaymentInstruction, SMARTLEND_OFFICIAL_PAYMENT_METHODS } from '../admin-whatsapp.mjs';
import { officialRoomTariff } from '../room-rental-tariffs.mjs';
import { campusTime } from '../components/LoanSummary';

type Action = 'approve' | 'reject';

export function RoomLoanDecision({ loan, workflow, notification, onSaving, onChanged }: {
  loan: AdminLoan;
  workflow: RoomLoanAdminDetails;
  notification: ReactNode;
  onSaving: (value: boolean) => void;
  onChanged: () => void;
}) {
  const publicRental = workflow.requestMode === 'public';
  const officialTariff = publicRental ? officialRoomTariff(loan.room ?? undefined) : null;
  const [action, setAction] = useState<Action | null>(null);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const decision = workflow.decision;
  const displayedTariff=decision?.tariff??officialTariff;

  function choose(next: Action | null) {
    setAction(next);
    setError('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!action || busy.current) return;
    const input = action === 'reject' ? { reason } : publicRental
      ? { ...(officialTariff !== null ? { tariff: officialTariff, paymentInstruction: officialRoomPaymentInstruction() } : {}) }
      : {};
    busy.current = true;
    setSaving(true);
    onSaving(true);
    setError('');
    try {
      await decideRoomLoan(loan.id, action, input);
      toast.success(action === 'approve' ? 'Pengajuan ruangan disetujui.' : 'Penolakan pengajuan ruangan tersimpan.');
      onChanged();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Keputusan ruangan gagal disimpan.');
    } finally {
      busy.current = false;
      setSaving(false);
      onSaving(false);
    }
  }

  return <section aria-label="Keputusan pengajuan ruangan" className="sl-admin-detail-card sl-admin-detail-decision">
    <header className="sl-admin-detail-card-heading"><h3>Keputusan pengajuan ruangan</h3></header>
    {!decision&&loan.status==='menunggu'&&<p className="text-slate-600">Setelah Admin menyetujui, draf WhatsApp mencantumkan tarif katalog, jadwal, lokasi Google Maps, dan kanal pembayaran resmi.</p>}
    {decision ? <>
      <p>{decision.action === 'approve' ? 'Disetujui' : 'Ditolak'} · {campusTime(decision.at)}</p>
      {decision.reason && <p>Alasan: {decision.reason}</p>}
      {publicRental && decision.action === 'approve' && <>
        <p>{displayedTariff == null ? 'Tarif katalog fasilitas ini belum tersedia.' : `Tarif katalog per sekali pakai: ${formatRoomTariff(displayedTariff)}`}</p>
        {decision.paymentInstruction && <p>{decision.paymentInstruction}</p>}
        <p className="text-slate-600">Pembayaran ditindaklanjuti oleh pengelola ruangan.</p>
      </>}
      {notification}
    </> : loan.status === 'menunggu' ? action ? <form onSubmit={submit} className="space-y-3">
      <fieldset disabled={saving} className="space-y-3">
        {action === 'reject' ? <div>
          <label htmlFor="room-decision-reason" className="mb-2 block font-semibold">Alasan penolakan untuk peminjam</label>
          <input id="room-decision-reason" value={reason} onChange={event => setReason(event.target.value)}
            required maxLength={300} className="w-full rounded-lg border border-slate-300 p-3" />
        </div> : <>
          {loan.room?.venueId
            ? <p>Pengajuan ini meminta fasilitas {loan.room.name} tanpa memilih ruang tertentu. Pastikan ruang yang digunakan dan ketersediaannya sebelum menyetujui.</p>
            : <p>Jadwal ruangan akan diperiksa sebelum persetujuan disimpan.</p>}
          {publicRental && <>
            <div aria-live="polite">
              <span className="mb-2 block font-semibold">Tarif katalog per sekali pakai</span>
              {officialTariff !== null
                ? <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-semibold tabular-nums">{formatRoomTariff(officialTariff)}</p>
                : <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-900">Tarif katalog fasilitas ini belum tersedia. Persetujuan dinonaktifkan sampai data tarif diperbarui.</p>}
              <p id="room-decision-tariff-note" className="mt-1 text-xs text-slate-600">Tarif katalog otomatis disimpan dan dicantumkan pada draf WhatsApp. Durasi penggunaan tidak mengubah nominal.</p>
            </div>
            <section aria-label="Rekening pembayaran resmi SmartLend" className="sl-admin-payment-instructions">
              <h4 className="font-semibold">Petunjuk pembayaran resmi</h4>
              <p className="mt-1 text-xs text-slate-600">Saat persetujuan disimpan, nomor ini otomatis dicantumkan pada draf WhatsApp peminjam bersama tarif katalog.</p>
              <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                {SMARTLEND_OFFICIAL_PAYMENT_METHODS.map(method => <div key={method.name} className="rounded-md border border-slate-200 bg-white px-3 py-2">
                  <dt className="text-xs text-slate-600">{method.label}</dt>
                  <dd className="font-semibold tabular-nums">{method.account}</dd>
                </div>)}
              </dl>
            </section>
          </>}
        </>}
        {error && <p role="alert" className="text-red-800">{error}</p>}
        <div className="sl-admin-detail-actions-row">
          <button type="button" className="sl-admin-detail-reject" onClick={() => choose(null)}>Batal</button>
          <button type="submit" className="sl-admin-detail-approve" disabled={saving || (action === 'approve' && publicRental && officialTariff === null)}>
            {saving ? 'Menyimpan…' : action === 'approve' ? 'Konfirmasi Persetujuan' : 'Konfirmasi Penolakan'}
          </button>
        </div>
      </fieldset>
    </form> : <div className="sl-admin-detail-actions-row">
      <button type="button" className="sl-admin-detail-approve" onClick={() => choose('approve')}>Setujui pengajuan</button>
      <button type="button" className="sl-admin-detail-reject" onClick={() => choose('reject')}>Tolak</button>
    </div> : <p>Keputusan sebelumnya dapat diperiksa melalui catatan pengelola.</p>}
  </section>;
}
