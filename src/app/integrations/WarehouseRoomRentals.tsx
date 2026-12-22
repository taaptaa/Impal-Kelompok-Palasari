import { useEffect, useState } from 'react';
import { Building2, CalendarDays, RefreshCw } from 'lucide-react';
import { getWarehouseRoomRentals, type WarehouseRoomRentalList } from '../api';
import { campusTime, loanStatusLabels } from '../components/LoanSummary';
import type { RemoteView } from '../components/loans/view-contracts';

export function WarehouseRoomRentals() {
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  const [view, setView] = useState<RemoteView<WarehouseRoomRentalList | null>>({ state: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    setView({ state: 'loading' });
    getWarehouseRoomRentals(offset, controller.signal).then(data => {
      if (!controller.signal.aborted) setView({ state: 'ready', data });
    }).catch(error => {
      if (!controller.signal.aborted) setView({ state: 'error', message: error instanceof Error ? error.message : 'Pengajuan sewa gagal dimuat.' });
    });
    return () => controller.abort();
  }, [offset, revision]);

  const unavailable = view.state === 'ready' && !view.data;

  return <section aria-labelledby="warehouse-rentals-title" className="sl-admin-queue sl-warehouse-rentals">
    <div className="sl-staff-section-heading">
      <h2 id="warehouse-rentals-title">Pengajuan Ruangan</h2>
      {!unavailable && <button type="button" disabled={view.state === 'loading'} onClick={() => { setOffset(0); setRevision(previous => previous + 1); }} className="sl-staff-action"><RefreshCw size={16} aria-hidden="true" /> Muat Ulang Pengajuan Ruangan</button>}
    </div>
    {unavailable && <p className="sl-staff-empty"><CalendarDays size={24} aria-hidden="true" />Daftar pengajuan sewa belum aktif di server ini.</p>}
    {view.state === 'loading' && <p role="status">Memuat pengajuan sewa…</p>}
    {view.state === 'error' && <p role="alert" className="text-red-800">{view.message}</p>}
    {view.state === 'ready' && view.data && <>
      {view.data.loans.length === 0 ? <p className="sl-staff-empty"><CalendarDays size={24} aria-hidden="true" />Belum ada pengajuan ruangan.</p>
        : <ul className="sl-warehouse-rental-list">
          {view.data.loans.map(loan => <li key={loan.id} data-warehouse-room-rental={loan.number} className="sl-warehouse-rental">
            <div className="sl-warehouse-rental-heading">
              <span className="sl-warehouse-building"><Building2 size={20} aria-hidden="true" /></span>
              <div><p className="sl-staff-muted">{loan.number}</p><h3>{loan.room.name}</h3></div>
              <span className="sl-warehouse-status">{loanStatusLabels[loan.status]}</span>
            </div>
            <p><strong>{loan.borrowerName}</strong> · {loan.room.participants} peserta
              {loan.room.requestMode && (loan.room.requestMode === 'student' ? ' · Pinjam Mahasiswa' : ' · Sewa Umum')}</p>
            <dl className="sl-warehouse-schedule">
              <div><dt>Check-in</dt><dd>{campusTime(loan.startsAt)}</dd></div>
              <div><dt>Check-out</dt><dd>{campusTime(loan.endsAt)}</dd></div>
            </dl>
            <p><strong>Keperluan</strong> {loan.reason}</p>
          </li>)}
        </ul>}
      {(offset > 0 || view.data.pagination.hasMore) && <div className="flex flex-wrap justify-between gap-2">
        <button type="button" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 10))} className="min-h-11 rounded-lg border px-3 disabled:opacity-40">Sebelumnya</button>
        <button type="button" disabled={!view.data.pagination.hasMore} onClick={() => setOffset(offset + 10)} className="min-h-11 rounded-lg border px-3 disabled:opacity-40">Berikutnya</button>
      </div>}
    </>}
  </section>;
}
