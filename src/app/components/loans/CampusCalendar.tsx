import { useRef, useState, type ComponentProps } from 'react';
import { DayPicker, useDayRender, type DayProps } from 'react-day-picker';
import { enUS, id } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { jakartaToday } from './calendar-dates.mjs';
import { useLanguage, type Locale } from '../../i18n/LanguageProvider';
import './campus-calendar.css';

type Props = ComponentProps<typeof DayPicker>;
function AccessibleDay({ appLocale, ...props }: DayProps & { appLocale: Locale }) {
  const ref = useRef<HTMLButtonElement>(null);
  const day = useDayRender(props.date,props.displayMonth,ref);
  if (day.isHidden) return <div role="gridcell" />;
  if (!day.isButton) return <div {...day.divProps} />;
  const dateLocale = appLocale === 'en' ? 'en-US' : 'id-ID';
  const allocation = day.activeModifiers['stock-full']
    ? appLocale === 'en' ? ', unavailable during recorded hours' : ', stok habis pada jam tercatat'
    : day.activeModifiers['stock-booked'] ? appLocale === 'en' ? ', booked' : ', terbooking' : '';
  const selected = day.activeModifiers.selected ? appLocale === 'en' ? ', selected' : ', dipilih' : '';
  return <button {...day.buttonProps} type="button" ref={ref}
    aria-label={`${new Intl.DateTimeFormat(dateLocale,{dateStyle:'full'}).format(props.date)}${allocation}${selected}`} />;
}
export function CampusCalendar(props: Props) {
  const { locale, tr } = useLanguage();
  const intlLocale = locale === 'en' ? 'en-US' : 'id-ID';
  const months = Array.from({length:12},(_,month)=>new Intl.DateTimeFormat(intlLocale,{month:'long'}).format(new Date(2024,month,1)));
  const [localMonth,setLocalMonth] = useState(props.defaultMonth ?? jakartaToday());
  const month = props.month ?? localMonth;
  const move = (next: Date) => { setLocalMonth(next); props.onMonthChange?.(next); };
  const disabled = props.disabled === true;
  const currentYear=jakartaToday().getFullYear();
  const firstYear=Math.max(1,Math.min(currentYear-5,month.getFullYear()-10));
  const lastYear=Math.min(9999,Math.max(currentYear+10,month.getFullYear()+10));
  const years=Array.from({length:lastYear-firstYear+1},(_,i)=>firstYear+i);
  const changeMonth = (year: number, index: number) => {
    const next = new Date(2000,0,1,12); next.setFullYear(year,index,1);
    if (next.getFullYear() >= 1 && next.getFullYear() <= 9999) move(next);
  };
  return <div className="sl-calendar">
    <div className="sl-calendar-controls">
      <button type="button" aria-label={tr('Bulan sebelumnya', 'Previous month')} disabled={disabled || (month.getFullYear()===1 && month.getMonth()===0)} onClick={()=>changeMonth(month.getFullYear(),month.getMonth()-1)}><ChevronLeft size={18} /></button>
      <label><span className="sr-only">{tr('Bulan kalender', 'Calendar month')}</span><select aria-label={tr('Bulan kalender', 'Calendar month')} disabled={disabled} value={month.getMonth()} onChange={e=>changeMonth(month.getFullYear(),Number(e.target.value))}>{months.map((name,index)=><option key={name} value={index}>{name}</option>)}</select></label>
      <label className="sl-calendar-year"><span className="sr-only">{tr('Tahun kalender', 'Calendar year')}</span><select aria-label={tr('Tahun kalender', 'Calendar year')} disabled={disabled} value={month.getFullYear()} onChange={e=>changeMonth(Number(e.target.value),month.getMonth())}>{years.map(year=><option key={year} value={year}>{year}</option>)}</select></label>
      <button type="button" aria-label={tr('Bulan berikutnya', 'Next month')} disabled={disabled || (month.getFullYear()===9999 && month.getMonth()===11)} onClick={()=>changeMonth(month.getFullYear(),month.getMonth()+1)}><ChevronRight size={18} /></button>
    </div>
    <DayPicker {...props} month={month} onMonthChange={move} locale={locale === 'en' ? enUS : id} weekStartsOn={1} today={jakartaToday()} showOutsideDays
      components={{Day:dayProps=><AccessibleDay {...dayProps} appLocale={locale} />}}
      labels={{labelWeekday:name=>new Intl.DateTimeFormat(intlLocale,{weekday:'long'}).format(name)}} />
  </div>;
}
