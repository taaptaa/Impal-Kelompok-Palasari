import { useEffect, useMemo, useState } from 'react';
import { Building2, CalendarDays, ClipboardList, Handshake, RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { getWarehouseRoomRentals, type RoomHandoverAction, type RoomHandoverRecord, type WarehouseRoomRental, type WarehouseRoomRentalList } from '../api';
import { campusTime, loanStatusLabels } from '../components/LoanSummary';
import { RoomHandoverDialog } from './RoomHandoverDialog';
import type { MainScreen } from '../navigation';

type RoomStage='room-dashboard'|'room-requests'|'room-schedule'|'room-handover';
type RequestMode='all'|'public'|'student';
const confirmedStatuses=new Set<WarehouseRoomRental['status']>(['disetujui','dipinjam']);
function wibDayBounds(now:number) {
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
  const start=Date.parse(`${day}T00:00:00+07:00`);
  return {start,end:start+86_400_000};
}
function dependableTime(value:string) {
  if(!/(Z|[+-]\d\d:\d\d)$/.test(value))return null;
  const timestamp=Date.parse(value);
  return Number.isFinite(timestamp)?timestamp:null;
}
function phoneLabel(value:string|null|undefined) {
  if(!value)return '';
  const compact=value.replace(/[\s().-]/g,'');
  if(compact.startsWith('+62'))return `0${compact.slice(3)}`;
  if(compact.startsWith('62'))return `0${compact.slice(2)}`;
  return value;
}
function roomModeLabel(mode:WarehouseRoomRental['room']['requestMode']) {
  return mode==='public'?'Sewa umum':mode==='student'?'Pinjam mahasiswa':'Jenis permohonan belum tercatat';
}
function roomKey(loan:WarehouseRoomRental) {
  return loan.room.roomId!==null?`room:${loan.room.roomId}`:`venue:${loan.room.venueId??loan.room.code}`;
}
function hasOverlap(current:WarehouseRoomRental,rows:WarehouseRoomRental[]) {
  const start=dependableTime(current.startsAt),end=dependableTime(current.endsAt);
  if(start===null||end===null)return false;
  return rows.some(other=>{
    if(other.id===current.id||!confirmedStatuses.has(other.status)||roomKey(other)!==roomKey(current))return false;
    const otherStart=dependableTime(other.startsAt),otherEnd=dependableTime(other.endsAt);
    return otherStart!==null&&otherEnd!==null&&start<otherEnd&&otherStart<end;
  });
}

export function WarehouseRoomWorkspace({stage,onNavigate}:{stage:RoomStage;onNavigate:(screen:MainScreen)=>void}) {
  const [rows,setRows]=useState<WarehouseRoomRental[]|null>(null);
  const [asOf,setAsOf]=useState('');
  const [unavailable,setUnavailable]=useState(false);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  const [refreshing,setRefreshing]=useState(false);
  const [revision,setRevision]=useState(0);
  const [search,setSearch]=useState('');
  const [mode,setMode]=useState<RequestMode>('all');
  const [status,setStatus]=useState('all');
  const [date,setDate]=useState('');
  const [room,setRoom]=useState('all');
  const [handoverLoan,setHandoverLoan]=useState<WarehouseRoomRental|null>(null);
  const [handoverAction,setHandoverAction]=useState<RoomHandoverAction|null>(null);

  useEffect(()=>{
    let active=true;
    const controller=new AbortController();
    if(rows)setRefreshing(true);else setLoading(true);
    const load=async()=>{
      try {
        const all:WarehouseRoomRental[]=[];
        let offset=0;
        let first:WarehouseRoomRentalList|null=null;
        let current:WarehouseRoomRentalList|null=null;
        do {
          current=await getWarehouseRoomRentals(offset,controller.signal,100);
          if(!current)break;
          if(!first)first=current;
          all.push(...current.loans);
          offset+=current.loans.length;
        } while(current.pagination.hasMore&&offset<1_000_000&&current.loans.length>0);
        if(!active||controller.signal.aborted)return;
        setUnavailable(!first);
        setRows(first?all:null);
        setAsOf(first?.asOf??'');
        setError('');
      } catch(failure) {
        if(active&&!controller.signal.aborted)setError(failure instanceof Error?failure.message:'Pengajuan ruangan gagal dimuat.');
      } finally {
        if(active&&!controller.signal.aborted){setLoading(false);setRefreshing(false);}
      }
    };
    void load();
    return()=>{active=false;controller.abort();};
  },[revision]);
  useEffect(()=>{
    const timer=window.setInterval(()=>{if(document.visibilityState==='visible')setRevision(value=>value+1);},10_000);
    const onVisibility=()=>{if(document.visibilityState==='visible')setRevision(value=>value+1);};
    document.addEventListener('visibilitychange',onVisibility);
    return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',onVisibility);};
  },[]);

  const now=Date.now();
  const bounds=wibDayBounds(now);
  const metrics=useMemo(()=>{
    const all=rows??[];
    const confirmed=all.filter(loan=>confirmedStatuses.has(loan.status));
    const ended=confirmed.filter(loan=>{
      const end=dependableTime(loan.endsAt);
      return end!==null&&end<=now;
    }).length;
    const today=confirmed.filter(loan=>{
      const start=dependableTime(loan.startsAt),end=dependableTime(loan.endsAt);
      return start!==null&&end!==null&&end>now&&start<bounds.end&&end>bounds.start;
    }).length;
    const upcoming=confirmed.filter(loan=>{
      const start=dependableTime(loan.startsAt);
      return start!==null&&start>=bounds.end;
    }).length;
    const uncertain=confirmed.filter(loan=>dependableTime(loan.startsAt)===null||dependableTime(loan.endsAt)===null).length;
    return {pending:all.filter(loan=>loan.status==='menunggu').length,today,upcoming,ended,uncertain};
  },[rows,now,bounds.end,bounds.start]);
  const rooms=useMemo(()=>[...new Map((rows??[]).map(loan=>[roomKey(loan),{key:roomKey(loan),name:loan.room.name}])).values()].sort((a,b)=>a.name.localeCompare(b.name,'id-ID')),[rows]);
  const visibleRows=useMemo(()=>{
    const term=search.trim().toLocaleLowerCase('id-ID');
    let result=(rows??[]).filter(loan=>{
      const modeMatches=mode==='all'||loan.room.requestMode===mode;
      const statusMatches=status==='all'||loan.status===status;
      const textMatches=!term||`${loan.number} ${loan.borrowerName} ${loan.room.name} ${loan.reason}`.toLocaleLowerCase('id-ID').includes(term);
      return modeMatches&&statusMatches&&textMatches;
    });
    if(stage==='room-handover')result=result.filter(loan=>['disetujui','dipinjam','selesai'].includes(loan.status))
      .sort((a,b)=>(dependableTime(a.startsAt)??0)-(dependableTime(b.startsAt)??0));
    if(stage==='room-schedule')result=result.filter(loan=>{
      if(!confirmedStatuses.has(loan.status))return false;
      if(room!=='all'&&roomKey(loan)!==room)return false;
      if(!date)return true;
      const start=dependableTime(loan.startsAt),end=dependableTime(loan.endsAt);
      const target=Date.parse(`${date}T00:00:00+07:00`);
      return start!==null&&end!==null&&start<target+86_400_000&&end>target;
    }).sort((a,b)=>(dependableTime(a.startsAt)??0)-(dependableTime(b.startsAt)??0));
    return result;
  },[rows,search,mode,status,stage,room,date]);
  const pageTitle=stage==='room-dashboard'?'Ringkasan Ruangan':stage==='room-requests'?'Pengajuan Ruangan':stage==='room-handover'?'Serah Terima Ruangan':'Jadwal Ruangan';

  const renderHandoverHistory=(record:RoomHandoverRecord|null,label:string)=>record&&<div className="sl-room-handover-history-item">
    <strong>{label} · {campusTime(record.at)}</strong>
    <span>Dicatat {record.staffName} · Ruangan {record.condition==='baik'?'baik':record.condition==='perlu_diperiksa'?'perlu diperiksa':'belum dipastikan'} · Fasilitas {record.facilities==='lengkap'?'lengkap':record.facilities==='perlu_diperiksa'?'perlu diperiksa':'belum dipastikan'}</span>
    {record.notes&&<p>{record.notes}</p>}
  </div>;
  const renderRows=(list:WarehouseRoomRental[],context:'requests'|'schedule'|'handover')=>list.map(loan=>{
    const contact=phoneLabel(loan.borrowerPhone);
    const conflict=context==='schedule'&&hasOverlap(loan,rows??[]);
    const uncertainTime=dependableTime(loan.startsAt)===null||dependableTime(loan.endsAt)===null;
    return <li key={loan.id} data-warehouse-room-rental={loan.number} className="sl-warehouse-rental">
      <div className="sl-warehouse-rental-heading">
        <span className="sl-warehouse-building"><Building2 size={19} aria-hidden="true"/></span>
        <div><p className="sl-staff-muted">{loan.number} · {roomModeLabel(loan.room.requestMode)}</p><h3>{loan.room.name}</h3></div>
        <span className="sl-warehouse-status" data-status={loan.status}>{loanStatusLabels[loan.status]}</span>
      </div>
      <div className="sl-room-request-meta"><p><strong>{loan.borrowerName}</strong> · {loan.room.participants} peserta</p>{contact&&<p>Kontak: <bdi>{contact}</bdi></p>}</div>
      <dl className="sl-warehouse-schedule"><div><dt>Mulai</dt><dd>{campusTime(loan.startsAt)}</dd></div><div><dt>Selesai</dt><dd>{campusTime(loan.endsAt)}</dd></div></dl>
      <p><strong>Keperluan</strong> {loan.reason}</p>
      {context==='schedule'&&conflict&&<p className="sl-room-conflict" role="note">Jadwal beririsan dengan permohonan tercatat lain untuk ruangan ini. Minta Admin memeriksa benturan.</p>}
      {context==='schedule'&&uncertainTime&&<p className="sl-room-warning" role="note">Zona waktu tanggal ini perlu diperiksa sebelum jadwal dipastikan.</p>}
      {context==='handover'&&<div className="sl-room-handover-details">
        <div className="sl-room-handover-history">
          {renderHandoverHistory(loan.roomHandover?.handover??null,'Diserahkan')}
          {renderHandoverHistory(loan.roomHandover?.returned??null,'Dikembalikan')}
          {!loan.roomHandover?.handover&&!loan.roomHandover?.returned&&<p className="sl-staff-muted">Belum ada catatan serah terima ruangan.</p>}
        </div>
        {loan.status==='disetujui'&&<button type="button" data-room-handover-trigger={loan.id} className="sl-staff-action sl-logistics-primary" onClick={()=>{setHandoverLoan(loan);setHandoverAction('handover');}}><Handshake size={16} aria-hidden="true"/>Catat Serah Terima Ruangan</button>}
        {loan.status==='dipinjam'&&<button type="button" data-room-handover-trigger={loan.id} className="sl-staff-action sl-logistics-primary" onClick={()=>{setHandoverLoan(loan);setHandoverAction('return');}}>Catat Pengembalian Ruangan</button>}
        {loan.status==='selesai'&&<p className="sl-room-handover-complete">Penggunaan ruangan sudah selesai.</p>}
      </div>}
    </li>;
  });

  return <section className="sl-room-workspace" aria-labelledby="sl-room-workspace-title">
    <div className="sl-room-workspace-toolbar">
      <div><h2 id="sl-room-workspace-title">{pageTitle}</h2>{asOf&&<p>Data dibaca {campusTime(asOf)} · diperbarui tiap 10 detik</p>}</div>
      <button type="button" className="sl-staff-action" disabled={loading||refreshing} onClick={()=>setRevision(value=>value+1)}><RefreshCw size={16} aria-hidden="true"/>{refreshing?'Memperbarui…':'Muat ulang'}</button>
    </div>
    {loading&&!rows&&<p role="status" className="sl-room-state">Memuat data permohonan ruangan…</p>}
    {unavailable&&<p role="status" className="sl-staff-empty"><CalendarDays size={22} aria-hidden="true"/>Layanan data pengajuan ruangan belum aktif di server ini.</p>}
    {error&&!rows&&<p role="alert" className="sl-staff-load-error">{error}</p>}
    {error&&rows&&<p role="status" className="sl-staff-stale-note">Pembaruan gagal: {error} Data yang terlihat adalah pembacaan terakhir.</p>}
    {rows&&stage==='room-dashboard'&&<>
      <dl className="sl-room-summary" aria-label="Ringkasan status permohonan ruangan">
        <div><dt>Perlu ditinjau Admin</dt><dd>{metrics.pending}</dd></div>
        <div><dt>Penggunaan hari ini</dt><dd>{metrics.today}</dd></div>
        <div><dt>Akan digunakan</dt><dd>{metrics.upcoming}</dd></div>
        <div><dt>Jadwal lewat</dt><dd>{metrics.ended}</dd></div>
      </dl>
      {metrics.uncertain>0&&<p className="sl-room-warning">{metrics.uncertain} jadwal memakai waktu yang belum terverifikasi; periksa datanya sebelum digunakan.</p>}
      <div className="sl-room-dashboard-section">
        <div className="sl-staff-section-heading"><div><h3>Permohonan terbaru</h3><p className="sl-staff-muted">Admin menyetujui pengajuan; Pengelola mencatat penyerahan dan pengembalian ruangan.</p></div><button type="button" className="sl-staff-action" onClick={()=>onNavigate('warehouse-room-requests')}>Buka daftar pengajuan</button></div>
        {(rows.length===0)?<p className="sl-staff-empty"><ClipboardList size={22} aria-hidden="true"/>Belum ada permohonan ruangan.</p>:<ul className="sl-warehouse-rental-list">{renderRows(rows.slice(0,5),'requests')}</ul>}
      </div>
      <div className="sl-room-dashboard-section"><div className="sl-staff-section-heading"><div><h3>Jadwal mendatang</h3><p className="sl-staff-muted">Jadwal tercatat bukan konfirmasi ketersediaan ruangan.</p></div><button type="button" className="sl-staff-action" onClick={()=>onNavigate('warehouse-room-schedule')}>Buka jadwal</button></div>
        {rows.filter(loan=>confirmedStatuses.has(loan.status)&&((dependableTime(loan.startsAt)??0)>=now)).length===0?<p className="sl-staff-empty"><CalendarDays size={21} aria-hidden="true"/>Tidak ada jadwal mendatang dengan status persetujuan tercatat.</p>:<ul className="sl-room-upcoming-list">{rows.filter(loan=>confirmedStatuses.has(loan.status)&&((dependableTime(loan.startsAt)??0)>=now)).sort((a,b)=>(dependableTime(a.startsAt)??0)-(dependableTime(b.startsAt)??0)).slice(0,4).map(loan=><li key={loan.id}><span>{campusTime(loan.startsAt)}</span><strong>{loan.room.name}</strong><span>{loan.number} · {loanStatusLabels[loan.status]}</span></li>)}</ul>}
      </div>
      <div className="sl-room-dashboard-section"><div className="sl-staff-section-heading"><div><h3>Serah terima ruangan</h3><p className="sl-staff-muted">Periksa kondisi bersama peminjam dan simpan catatan di pengajuan.</p></div><button type="button" className="sl-staff-action" onClick={()=>onNavigate('warehouse-room-handover')}>Buka serah terima ruangan</button></div></div>
    </>}
    {rows&&stage==='room-requests'&&<>
      <p className="sl-room-permission-note">Petugas dapat memantau permohonan. Persetujuan, penolakan, dan tarif ditetapkan Admin.</p>
      <div className="sl-room-filters">
        <label className="sl-staff-search"><span className="sr-only">Cari permohonan, peminjam, fasilitas, atau keperluan</span><Search size={16} aria-hidden="true"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Cari nomor, peminjam, fasilitas…" /></label>
        <label><span className="sr-only">Jenis permohonan</span><select value={mode} onChange={event=>setMode(event.target.value as RequestMode)}><option value="all">Semua jenis</option><option value="public">Sewa umum</option><option value="student">Pinjam mahasiswa</option></select></label>
        <label><span className="sr-only">Status permohonan</span><select value={status} onChange={event=>setStatus(event.target.value)}><option value="all">Semua status</option>{Object.entries(loanStatusLabels).map(([key,label])=><option value={key} key={key}>{label}</option>)}</select></label>
      </div>
      <p className="sl-admin-result-count">{visibleRows.length} pengajuan ditampilkan dari {rows.length}</p>
      {!visibleRows.length?<p className="sl-staff-empty"><ClipboardList size={22} aria-hidden="true"/>{rows.length?'Tidak ada pengajuan yang sesuai dengan filter.':'Belum ada pengajuan ruangan.'}</p>:<ul className="sl-warehouse-rental-list">{renderRows(visibleRows,'requests')}</ul>}
    </>}
    {rows&&stage==='room-schedule'&&<>
      <p className="sl-room-permission-note">Jadwal di bawah hanya memakai status yang tercatat. Ini bukan bukti ketersediaan; konfirmasi jadwal tetap melalui Admin.</p>
      <div className="sl-room-filters sl-room-schedule-filters">
        <label><span>Tanggal</span><input type="date" value={date} onChange={event=>setDate(event.target.value)} /></label>
        <label><span>Fasilitas</span><select value={room} onChange={event=>setRoom(event.target.value)}><option value="all">Semua fasilitas</option>{rooms.map(option=><option value={option.key} key={option.key}>{option.name}</option>)}</select></label>
      </div>
      <p className="sl-admin-result-count">{visibleRows.length} jadwal dengan status disetujui atau dipinjam · waktu lama mungkin belum memiliki zona terverifikasi</p>
      {!visibleRows.length?<p className="sl-staff-empty"><CalendarDays size={22} aria-hidden="true"/>{rows.length?'Tidak ada jadwal yang sesuai dengan filter.':'Belum ada permohonan ruangan.'}</p>:<ul className="sl-warehouse-rental-list">{renderRows(visibleRows,'schedule')}</ul>}
    </>}
    {rows&&stage==='room-handover'&&<>
      <p className="sl-room-permission-note">Admin menyetujui peminjaman. Pengelola Ruangan mencatat kondisi saat akses diserahkan dan saat ruangan dikembalikan.</p>
      {!visibleRows.length?<p className="sl-staff-empty"><Handshake size={22} aria-hidden="true"/>Belum ada pengajuan disetujui yang perlu dicatat.</p>:<ul className="sl-warehouse-rental-list">{renderRows(visibleRows,'handover')}</ul>}
    </>}
    {handoverLoan&&handoverAction&&<RoomHandoverDialog loan={handoverLoan} action={handoverAction} onClose={()=>{setHandoverLoan(null);setHandoverAction(null);}}
      onSaved={message=>{toast.success(message);setHandoverLoan(null);setHandoverAction(null);setRevision(value=>value+1);}} />}
  </section>;
}
