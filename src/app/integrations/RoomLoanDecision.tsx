import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { decideRoomLoan, type AdminLoan, type RoomLoanAdminDetails } from '../api';
import { formatRoomTariff, officialRoomPaymentInstruction, SMARTLEND_OFFICIAL_PAYMENT_METHODS } from '../admin-whatsapp.mjs';
import { officialRoomTariff, roomTariffIsDeferred } from '../room-rental-tariffs.mjs';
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
  const tariffDeferred = publicRental && roomTariffIsDeferred(loan.room?.venueId);
  const [action, setAction] = useState<Action | null>(null);
  const [reason, setReason] = useState('');
  const [tariff, setTariff] = useState(()=>officialTariff!==null?String(officialTariff):'');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const decision = workflow.decision;

  function choose(next: Action | null) {
    setAction(next);
    setError('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!action || busy.current) return;
    const amount = officialTariff ?? (tariff.trim() ? Number(tariff) : undefined);
    const input = action === 'reject' ? { reason } : publicRental
      ? { tariff: amount, paymentInstruction: amount ? officialRoomPaymentInstruction() : undefined }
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

  return <section aria-label="Keputusan pengajuan ruangan" className="rounded-xl border border-slate-200 p-4 space-y-3 text-sm">
    <h3 className="font-semibold">Keputusan Pengajuan Ruangan</h3>
    {!decision&&loan.status==='menunggu'&&<p className="text-slate-600">Setelah Admin menyetujui pengajuan, tombol untuk menyiapkan pesan WhatsApp berisi jadwal dan lokasi Google Maps akan muncul di sini.</p>}
    {decision ? <>
      <p>{decision.action === 'approve' ? 'Disetujui' : 'Ditolak'} · {campusTime(decision.at)}</p>
      {decision.reason && <p>Alasan: {decision.reason}</p>}
      {publicRental && decision.action === 'approve' && <>
        <p>{decision.tariff == null ? 'Tarif menunggu konfirmasi pengelola.' : `Tarif flat per sekali pakai: ${formatRoomTariff(decision.tariff)}`}</p>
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
            <div>
              <label htmlFor="room-decision-tariff" className="mb-2 block font-semibold">Tarif flat per sekali pakai (Rp)</label>
              <input id="room-decision-tariff" type="number" min={1} max={Number.MAX_SAFE_INTEGER} step={1} inputMode="numeric"
                value={tariff} onChange={event => setTariff(event.target.value)} readOnly={officialTariff!==null} disabled={tariffDeferred}
                placeholder={tariffDeferred?'Tarif BTP ditunda':'Isi tarif setelah dikonfirmasi'}
                aria-describedby="room-decision-tariff-note"
                className="w-full rounded-lg border border-slate-300 p-3 read-only:bg-slate-50 disabled:bg-slate-50" />
              <p id="room-decision-tariff-note" className="mt-1 text-xs text-slate-600">{officialTariff!==null
                ? 'Tarif resmi fasilitas ini sudah ditetapkan dan akan masuk ke draf WhatsApp.'
                : tariffDeferred
                  ? 'Tarif BTP ditunda dan belum dicantumkan pada pesan pembayaran.'
                  : 'Isi hanya jika tarif sudah dikonfirmasi. Jika kosong, draf WhatsApp akan meminta peminjam menunggu tarif.'}</p>
            </div>
            <section aria-label="Rekening pembayaran resmi SmartLend" className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <h4 className="font-semibold">Petunjuk pembayaran resmi</h4>
              <p className="mt-1 text-xs text-slate-600">Setelah tarif diisi dan persetujuan disimpan, kanal ini otomatis dicantumkan pada draf WhatsApp peminjam.</p>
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
        <div className="flex flex-wrap gap-2">
          <button type="button" className="sl-staff-action" onClick={() => choose(null)}>Batal</button>
          <button type="submit" className={`min-h-11 rounded-lg px-4 font-semibold text-white ${action === 'approve' ? 'bg-emerald-800' : 'bg-red-800'}`}>
            {saving ? 'Menyimpan…' : action === 'approve' ? 'Konfirmasi Persetujuan' : 'Konfirmasi Penolakan'}
          </button>
        </div>
      </fieldset>
    </form> : <div className="flex flex-wrap gap-2">
      <button type="button" className="min-h-11 rounded-lg bg-emerald-800 px-4 font-semibold text-white" onClick={() => choose('approve')}>Setujui</button>
      <button type="button" className="sl-staff-action" onClick={() => choose('reject')}>Tolak</button>
    </div> : <p>Keputusan sebelumnya dapat diperiksa melalui catatan pengelola.</p>}
  </section>;
}
