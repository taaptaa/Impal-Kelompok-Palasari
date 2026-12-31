import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { decideRoomLoan, type AdminLoan, type RoomLoanAdminDetails } from '../api';
import { formatRoomTariff } from '../admin-whatsapp.mjs';
import { campusTime } from '../components/LoanSummary';

type Action = 'approve' | 'reject';

export function RoomLoanDecision({ loan, workflow, notification, onSaving, onChanged }: {
  loan: AdminLoan;
  workflow: RoomLoanAdminDetails;
  notification: ReactNode;
  onSaving: (value: boolean) => void;
  onChanged: () => void;
}) {
  const [action, setAction] = useState<Action | null>(null);
  const [reason, setReason] = useState('');
  const [tariff, setTariff] = useState('');
  const [paymentInstruction, setPaymentInstruction] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const publicRental = workflow.requestMode === 'public';
  const decision = workflow.decision;

  function choose(next: Action | null) {
    setAction(next);
    setError('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!action || busy.current) return;
    const amount = tariff.trim() ? Number(tariff) : undefined;
    const input = action === 'reject' ? { reason } : publicRental
      ? { tariff: amount, paymentInstruction: amount ? paymentInstruction.trim() || undefined : undefined }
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
        <p>{decision.tariff == null ? 'Tarif menunggu konfirmasi pengelola.' : `Tarif sewa: ${formatRoomTariff(decision.tariff)}`}</p>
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
              <label htmlFor="room-decision-tariff" className="mb-2 block font-semibold">Tarif sewa (Rp), opsional</label>
              <input id="room-decision-tariff" type="number" min={1} max={Number.MAX_SAFE_INTEGER} step={1} inputMode="numeric"
                value={tariff} onChange={event => setTariff(event.target.value)} className="w-full rounded-lg border border-slate-300 p-3" />
              <p className="mt-1 text-xs text-slate-600">Isi jika tarif sudah dikonfirmasi. Jika kosong, draf WhatsApp akan meminta peminjam menunggu konfirmasi tarif.</p>
            </div>
            <div>
              <label htmlFor="room-payment-instruction" className="mb-2 block font-semibold">Petunjuk pembayaran resmi, opsional</label>
              <input id="room-payment-instruction" value={paymentInstruction} onChange={event => setPaymentInstruction(event.target.value)}
                disabled={!tariff.trim()} maxLength={300} className="w-full rounded-lg border border-slate-300 p-3 disabled:bg-slate-50" />
            </div>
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
