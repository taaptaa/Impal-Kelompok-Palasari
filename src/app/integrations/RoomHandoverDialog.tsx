import { useRef, useState, type FormEvent } from 'react';
import { ApiError, processRoomHandover, type RoomHandoverAction, type WarehouseRoomRental } from '../api';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../components/ui/dialog';

export function RoomHandoverDialog({loan,action,onClose,onSaved}:{
  loan:WarehouseRoomRental;
  action:RoomHandoverAction;
  onClose:()=>void;
  onSaved:(message:string)=>void;
}) {
  const [condition,setCondition]=useState('');
  const [facilities,setFacilities]=useState('');
  const [notes,setNotes]=useState('');
  const [verified,setVerified]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const busy=useRef(false);
  const isReturn=action==='return';
  const needsNote=condition==='perlu_diperiksa'||facilities==='perlu_diperiksa';
  const valid=verified&&!!condition&&!!facilities&&(!needsNote||!!notes.trim());

  async function submit(event:FormEvent) {
    event.preventDefault();
    if(busy.current||!valid)return;
    busy.current=true;setSaving(true);setError('');
    try {
      await processRoomHandover(loan.id,action,{verified,condition:condition as 'baik'|'perlu_diperiksa'|'belum_dapat_dipastikan',facilities:facilities as 'lengkap'|'perlu_diperiksa'|'belum_dapat_dipastikan',notes:notes.trim()});
      onSaved(`${loan.number} · ${isReturn?'Pengembalian ruangan berhasil dicatat.':'Serah terima ruangan berhasil dicatat.'}`);
    } catch(failure) {
      setError(failure instanceof ApiError?failure.message:failure instanceof Error?failure.message:'Catatan belum tersimpan. Periksa koneksi, lalu coba lagi.');
    } finally {
      busy.current=false;setSaving(false);
    }
  }

  return <Dialog open onOpenChange={open=>{if(!open&&!busy.current)onClose();}}>
    <DialogContent className="sl-logistics-dialog" showCloseButton={false}
      onOpenAutoFocus={event=>{event.preventDefault();document.getElementById('room-handover-title')?.focus();}}
      onCloseAutoFocus={event=>{event.preventDefault();document.querySelector<HTMLButtonElement>(`[data-room-handover-trigger="${loan.id}"]`)?.focus();}}>
      <form className="sl-logistics-form sl-room-handover-form" onSubmit={submit}>
        <DialogHeader className="sl-logistics-dialog-heading">
          <DialogTitle id="room-handover-title" tabIndex={-1}>{isReturn?'Catat Pengembalian Ruangan':'Catat Serah Terima Ruangan'}</DialogTitle>
          <DialogDescription>{loan.number} · {loan.room.name} · {loan.borrowerName}</DialogDescription>
        </DialogHeader>
        <p className="sl-logistics-help">{isReturn
          ?'Periksa ruangan dan fasilitas bersama peminjam sebelum menutup penggunaan.'
          :'Periksa kondisi ruangan dan fasilitas bersama peminjam saat akses diserahkan.'}</p>
        <div className="sl-logistics-fields">
          <label>Kondisi ruangan
            <select required value={condition} disabled={saving} onChange={event=>setCondition(event.target.value)}>
              <option value="">Pilih kondisi</option>
              <option value="baik">Baik</option>
              <option value="perlu_diperiksa">Perlu diperiksa</option>
              <option value="belum_dapat_dipastikan">Belum dapat dipastikan</option>
            </select>
          </label>
          <label>Fasilitas ruangan
            <select required value={facilities} disabled={saving} onChange={event=>setFacilities(event.target.value)}>
              <option value="">Pilih kondisi</option>
              <option value="lengkap">Lengkap dan sesuai</option>
              <option value="perlu_diperiksa">Ada yang perlu diperiksa</option>
              <option value="belum_dapat_dipastikan">Belum dapat dipastikan</option>
            </select>
          </label>
        </div>
        <label className="sl-logistics-note">Catatan{needsNote?' *':' (opsional)'}
          <textarea rows={3} maxLength={500} required={needsNote} value={notes} disabled={saving}
            placeholder="Jelaskan bagian yang perlu diperiksa jika ada." onChange={event=>setNotes(event.target.value)} />
        </label>
        <label className="sl-logistics-check">
          <input type="checkbox" required checked={verified} disabled={saving} onChange={event=>setVerified(event.target.checked)} />
          Peminjam hadir dan pemeriksaan dilakukan bersama.
        </label>
        {error&&<p role="alert" className="sl-logistics-error">{error}</p>}
        <DialogFooter className="sl-logistics-dialog-actions">
          <button type="button" className="sl-staff-action" disabled={saving} onClick={onClose}>Batal</button>
          <button type="submit" className="sl-staff-action sl-logistics-primary" disabled={saving||!valid}>
            {saving?'Menyimpan…':isReturn?'Catat Pengembalian':'Simpan Serah Terima'}
          </button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
