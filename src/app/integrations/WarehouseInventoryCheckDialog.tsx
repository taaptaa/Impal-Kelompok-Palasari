import { useState, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { recordInventoryCheck, type StaffInventoryItem } from '../api';
import { displayInventoryName } from '../data/inventory-display';

export function WarehouseInventoryCheckDialog({item,onClose,onSaved}:{item:StaffInventoryItem;onClose:()=>void;onSaved:()=>void}) {
  const expected=Math.max(0,item.stockTotal-item.borrowed);
  const [good,setGood]=useState('');
  const [damaged,setDamaged]=useState('');
  const [note,setNote]=useState('');
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const goodCount=good===''?NaN:Number(good),damagedCount=damaged===''?NaN:Number(damaged);
  const missing=Number.isSafeInteger(goodCount)&&Number.isSafeInteger(damagedCount)?expected-goodCount-damagedCount:null;
  const valid=Number.isSafeInteger(goodCount)&&goodCount>=0&&Number.isSafeInteger(damagedCount)&&damagedCount>=0&&missing!==null&&missing>=0&&
    ((damagedCount===0&&missing===0)||note.trim().length>0);

  async function submit(event:FormEvent) {
    event.preventDefault();
    if(!valid||saving)return;
    setSaving(true);setError('');
    try {
      await recordInventoryCheck(item.itemId,{requestKey:crypto.randomUUID(),good:goodCount,damaged:damagedCount,note:note.trim()});
      onSaved();
    } catch(failure) {
      setError(failure instanceof Error?failure.message:'Pemeriksaan inventaris belum tersimpan.');
    } finally {setSaving(false);}
  }

  return <Dialog open onOpenChange={open=>{if(!open&&!saving)onClose();}}>
    <DialogContent className="sl-logistics-dialog" showCloseButton={false}
      onOpenAutoFocus={event=>{event.preventDefault();document.getElementById('inventory-check-title')?.focus();}}>
      <form className="sl-logistics-form" onSubmit={submit}>
        <DialogHeader className="sl-logistics-dialog-heading">
          <DialogTitle id="inventory-check-title" tabIndex={-1}>Catat pemeriksaan fisik</DialogTitle>
          <DialogDescription>{displayInventoryName(item.name)} · {item.code}</DialogDescription>
        </DialogHeader>
        <p className="sl-logistics-help">Hitung unit yang ada di gudang. {item.borrowed} unit yang sedang dipinjam dihitung otomatis; total yang diperiksa harus {expected} {item.unit}.</p>
        <div className="sl-logistics-fields">
          <label>Layak pakai di gudang
            <input type="number" min="0" max={expected} step="1" value={good} onChange={event=>setGood(event.target.value)} required />
          </label>
          <label>Rusak di gudang
            <input type="number" min="0" max={expected} step="1" value={damaged} onChange={event=>setDamaged(event.target.value)} required />
          </label>
        </div>
        <p className="sl-logistics-help">Belum ditemukan: <strong>{missing===null||missing<0?'Periksa jumlah di atas':`${missing} ${item.unit}`}</strong></p>
        {(damagedCount>0||(missing!==null&&missing>0))&&<label className="sl-logistics-note">Catatan kondisi{(damagedCount>0||missing>0)?' *':''}
          <textarea maxLength={200} rows={3} value={note} onChange={event=>setNote(event.target.value)} required={damagedCount>0||missing>0} placeholder="Contoh: dua unit tidak menyala; satu unit belum ditemukan." />
        </label>}
        {error&&<p role="alert" className="sl-logistics-error">{error}</p>}
        <DialogFooter className="sl-logistics-dialog-actions">
          <button type="button" className="sl-staff-action" disabled={saving} onClick={onClose}>Batal</button>
          <button type="submit" className="sl-staff-action sl-logistics-primary" disabled={!valid||saving}>{saving?'Menyimpan…':'Simpan pemeriksaan'}</button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
