import type { DateRange } from 'react-day-picker';
import { CampusCalendar } from './CampusCalendar';
import { civilDate, jakartaToday, withCivilDay } from './calendar-dates.mjs';

interface Props { start: string; end: string; disabled: boolean; resource?: 'room'; onChange: (start: string, end: string) => void }
export function LoanPeriodPicker({start,end,disabled,resource,onChange}: Props) {
  const from = civilDate(start), to = civilDate(end);
  const select = (range: DateRange | undefined) => onChange(withCivilDay(range?.from,start,'08:00'),withCivilDay(range?.to,end,'17:00'));
  return <section aria-label="Kalender pemilihan periode" className="sl-checkout-calendar">
    <h3>Pilih rentang tanggal</h3>
    <p>Pilih tanggal mulai dan {resource === 'room' ? 'selesai' : 'kembali'}. Untuk peminjaman sehari, pilih tanggal yang sama dua kali.</p>
    <CampusCalendar mode="range" selected={{from,to}} onSelect={select} defaultMonth={from ?? jakartaToday()} disabled={disabled ? true : {before:jakartaToday()}} />
    <div className="sl-checkout-calendar-actions"><button type="button" disabled={disabled} onClick={()=>{const today=jakartaToday();onChange(withCivilDay(today,start,'08:00'),withCivilDay(today,end,'17:00'));}}>Hari ini</button><button type="button" disabled={disabled||(!start&&!end)} onClick={()=>onChange('','')}>Hapus tanggal</button></div>
    <p role="status">{from ? to ? 'Rentang dipilih. Periksa jam WIB di formulir.' : `Tanggal mulai dipilih. Pilih tanggal ${resource === 'room' ? 'selesai' : 'kembali'}.` : `Ketersediaan ${resource === 'room' ? 'ruangan' : 'barang'} belum diverifikasi.`}</p>
  </section>;
}
