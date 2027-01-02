import type { DateRange } from 'react-day-picker';
import { CampusCalendar } from './CampusCalendar';
import { civilDate, jakartaToday, withCivilDay } from './calendar-dates.mjs';
import { useLanguage } from '../../i18n/LanguageProvider';

interface Props { start: string; end: string; disabled: boolean; resource?: 'room'; onChange: (start: string, end: string) => void }
export function LoanPeriodPicker({start,end,disabled,resource,onChange}: Props) {
  const { tr } = useLanguage();
  const from = civilDate(start), to = civilDate(end);
  const select = (range: DateRange | undefined) => onChange(withCivilDay(range?.from,start,'08:00'),withCivilDay(range?.to,end,'17:00'));
  return <section aria-label={tr('Kalender pemilihan periode', 'Date range calendar')} className="sl-checkout-calendar">
    <h3>{tr('Pilih rentang tanggal', 'Choose a date range')}</h3>
    <p>{resource === 'room'
      ? tr('Pilih tanggal mulai dan selesai. Untuk penggunaan satu hari, pilih tanggal yang sama dua kali.', 'Choose a start and end date. For a one-day booking, select the same date twice.')
      : tr('Pilih tanggal mulai dan kembali. Untuk peminjaman sehari, pilih tanggal yang sama dua kali.', 'Choose a start and return date. For a one-day loan, select the same date twice.')}</p>
    <CampusCalendar mode="range" selected={{from,to}} onSelect={select} defaultMonth={from ?? jakartaToday()} disabled={disabled ? true : {before:jakartaToday()}} />
    <div className="sl-checkout-calendar-actions"><button type="button" disabled={disabled} onClick={()=>{const today=jakartaToday();onChange(withCivilDay(today,start,'08:00'),withCivilDay(today,end,'17:00'));}}>{tr('Hari ini', 'Today')}</button><button type="button" disabled={disabled||(!start&&!end)} onClick={()=>onChange('','')}>{tr('Hapus tanggal', 'Clear dates')}</button></div>
    <p role="status">{from ? to
      ? tr('Rentang dipilih. Periksa jam WIB di formulir.', 'Date range selected. Check the WIB times in the form.')
      : resource === 'room'
        ? tr('Tanggal mulai dipilih. Pilih tanggal selesai.', 'Start date selected. Choose an end date.')
        : tr('Tanggal mulai dipilih. Pilih tanggal kembali.', 'Start date selected. Choose a return date.')
      : resource === 'room'
        ? tr('Ketersediaan ruangan belum diverifikasi.', 'Room availability has not been verified.')
        : tr('Ketersediaan barang belum diverifikasi.', 'Item availability has not been verified.')}</p>
  </section>;
}
