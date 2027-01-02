import { useState, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { reportPreparationIssue, type WarehouseItemLoan } from '../api';
import { displayInventoryName } from '../data/inventory-display';

type IssueRow={itemId:number;good:string;damaged:string;note:string};

export function WarehousePreparationIssueDialog({loan,onClose,onSaved}:{loan:WarehouseItemLoan;onClose:()=>void;onSaved:()=>void}) {
  const [rows,setRows]=useState<IssueRow[]>(loan.items.map(item=>({itemId:item.itemId,good:String(item.quantity),damaged:'0',note:''})));
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const normalized=rows.map(row=>{
    const item=loan.items.find(value=>value.itemId===row.itemId)!;
    const good=row.good===''?NaN:Number(row.good),damaged=row.damaged===''?NaN:Number(row.damaged);
    const shortfall=item.quantity-good-damaged;
    return {...row,item,goodCount:good,damagedCount:damaged,shortfall,affected:damaged>0||shortfall>0};
  });
  const valid=normalized.length===loan.items.length&&normalized.every(row=>Number.isSafeInteger(row.goodCount)&&row.goodCount>=0&&
    Number.isSafeInteger(row.damagedCount)&&row.damagedCount>=0&&row.goodCount+row.damagedCount<=row.item.quantity&&row.note.trim().length<=200&&
    (!row.affected||!!row.note.trim()))&&normalized.some(row=>row.affected);

  function update(itemId:number,key:'good'|'damaged'|'note',value:string) {
    setRows(current=>current.map(row=>row.itemId===itemId?{...row,[key]:value}:row));
  }
  async function submit(event:FormEvent) {
    event.preventDefault();
    if(!valid||saving)return;
    setSaving(true);setError('');
    try {
      await reportPreparationIssue(loan.id,{requestKey:crypto.randomUUID(),items:normalized.map(row=>({
        itemId:row.itemId,good:row.goodCount,damaged:row.damagedCount,note:row.note.trim(),
      }))});
      onSaved();
    } catch(failure) {
      setError(failure instanceof Error?failure.message:'Laporan kendala belum tersimpan.');
    } finally {setSaving(false);}
  }

  return <Dialog open onOpenChange={open=>{if(!open&&!saving)onClose();}}>
    <DialogContent className="sl-logistics-dialog" showCloseButton={false}
      onOpenAutoFocus={event=>{event.preventDefault();document.getElementById('preparation-issue-title')?.focus();}}>
      <form className="sl-logistics-form" onSubmit={submit}>
        <DialogHeader className="sl-logistics-dialog-heading">
          <DialogTitle id="preparation-issue-title" tabIndex={-1}>Laporkan kendala persiapan</DialogTitle>
          <DialogDescription>{loan.number} · {loan.borrowerName}</DialogDescription>
        </DialogHeader>
        <p className="sl-logistics-help">Catat hasil pemeriksaan setelah Admin menyetujui pengajuan. Laporan ini menahan penyiapan sampai Admin memberi tindak lanjut.</p>
        <div className="sl-logistics-issue-list">
          {normalized.map(row=><fieldset key={row.itemId} className="sl-logistics-issue-item">
            <legend>{displayInventoryName(row.item.name)} · diminta {row.item.quantity} {row.item.unit}</legend>
            <div className="sl-logistics-fields">
              <label>Layak disiapkan
                <input type="number" min="0" max={row.item.quantity} step="1" value={row.good} onChange={event=>update(row.itemId,'good',event.target.value)} required />
              </label>
              <label>Rusak
                <input type="number" min="0" max={row.item.quantity} step="1" value={row.damaged} onChange={event=>update(row.itemId,'damaged',event.target.value)} required />
              </label>
            </div>
            <p className="sl-logistics-help">Belum bisa disiapkan: <strong>{Number.isSafeInteger(row.shortfall)&&row.shortfall>=0?`${row.shortfall} ${row.item.unit}`:'Periksa jumlah di atas'}</strong></p>
            {row.affected&&<label className="sl-logistics-note">Catatan kendala *
              <textarea maxLength={200} rows={2} value={row.note} onChange={event=>update(row.itemId,'note',event.target.value)} required
                placeholder="Contoh: satu unit tidak menyala; unit pengganti belum tersedia." />
            </label>}
          </fieldset>)}
        </div>
        <p className="sl-logistics-help">Admin akan menerima notifikasi dan memilih untuk melanjutkan setelah stok/kondisi dibereskan atau membatalkan pengajuan. Perubahan jadwal dilakukan melalui pengajuan baru.</p>
        {error&&<p role="alert" className="sl-logistics-error">{error}</p>}
        <DialogFooter className="sl-logistics-dialog-actions">
          <button type="button" className="sl-staff-action" disabled={saving} onClick={onClose}>Batal</button>
          <button type="submit" className="sl-staff-action sl-logistics-primary" disabled={!valid||saving}>{saving?'Menyimpan…':'Kirim ke Admin'}</button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
