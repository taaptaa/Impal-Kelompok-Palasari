import { useRef, useState, type FormEvent } from 'react';
import { ApiError, processItemLoan, type WarehouseActionInput, type WarehouseItem, type WarehouseItemAction, type WarehouseItemLoan } from '../api';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { displayInventoryName } from '../data/inventory-display';

export const warehouseActionLabels={ready:'Tandai Siap Diambil',pickup:'Catat Serah Terima',return:'Catat Pengembalian',loss:'Laporkan Barang Hilang'};
export const remainingPickup=(loan:WarehouseItemLoan,item:WarehouseItem)=>(item.prepared??(loan.ready?item.quantity:0))-(item.handed??(loan.status==='dipinjam'||loan.status==='selesai'?item.quantity:0));
export const outstanding=(loan:WarehouseItemLoan,item:WarehouseItem)=>(item.handed??(loan.status==='dipinjam'?item.quantity:0))-(item.good??0)-(item.damaged??0)-(item.missing??0);
const descriptions={
  ready:'Persetujuan Admin berlaku untuk permohonan. Petugas Gudang tetap memeriksa jumlah dan kondisi fisik. Jika ada unit rusak atau jumlah kurang, jangan tandai siap; hubungi Admin untuk tindak lanjut.',
  pickup:'Isi jumlah yang benar-benar diserahkan dan konfirmasi identitas peminjam.',
  return:'Catat jumlah unit yang benar-benar kembali. Unit yang belum kembali tetap tercatat.',
  loss:'Isi jumlah dan keterangan kehilangan. Laporan ini tercatat sebagai insiden.',
};
const success={
  ready:'Barang ditandai siap diambil.',
  pickup:'Serah terima berhasil dicatat.',
  return:'Pengembalian berhasil dicatat.',
  loss:'Laporan kehilangan berhasil dicatat.',
};

type Row = {itemId:number;quantity:string;damaged:string;note:string;checked:boolean};
function startRows(loan:WarehouseItemLoan,action:WarehouseItemAction) {
  return loan.items.filter(item=>action==='ready'||(action==='pickup'?remainingPickup(loan,item):outstanding(loan,item))>0).map(item=>({
    itemId:item.itemId,
    quantity:action==='ready'?String(item.quantity):action==='pickup'?String(remainingPickup(loan,item)):'',
    damaged:'',
    note:'',
    checked:false,
  }));
}

export function WarehouseOperationDialog({loan,action,conditionTracking,onClose,onSaved,onRestoreFocus}:{
  loan:WarehouseItemLoan;action:WarehouseItemAction;conditionTracking:boolean;
  onClose:()=>void;onSaved:(message:string)=>void;onRestoreFocus:()=>void;
}) {
  const [rows,setRows]=useState(()=>startRows(loan,action));
  const [verified,setVerified]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [attempt,setAttempt]=useState<WarehouseActionInput|null>(null);
  const busy=useRef(false);
  const itemById=new Map(loan.items.map(item=>[item.itemId,item]));
  const limit=(item:WarehouseItem)=>action==='ready'?item.quantity:action==='pickup'?remainingPickup(loan,item):outstanding(loan,item);
  const payload=rows.map(row=>({itemId:row.itemId,quantity:Number(row.quantity),damaged:Number(row.damaged),note:row.note.trim()}));
  const validRows=payload.every((row,index)=>
    Number.isSafeInteger(row.quantity)&&row.quantity>=0&&Number.isSafeInteger(row.damaged)&&row.damaged>=0&&
    row.quantity+row.damaged<=limit(itemById.get(row.itemId)!)&&
    (action!=='ready'||(row.quantity===limit(itemById.get(row.itemId)!)&&rows[index].checked))&&
    ((row.damaged===0&&(action!=='loss'||row.quantity===0))||row.note.length>0)
  );
  const valid=!conditionTracking||(validRows&&payload.some(row=>row.quantity+row.damaged>0)&&(action!=='pickup'||verified));
  const update=(id:number,changes:Partial<Row>)=>setRows(previous=>previous.map(row=>row.itemId===id?{...row,...changes}:row));
  const locked=saving||attempt!==null;

  async function submit(event:FormEvent) {
    event.preventDefault();
    if(busy.current||(!valid&&!attempt))return;
    const input=conditionTracking?(attempt??{
      requestKey:crypto.randomUUID(),version:loan.version??0,verified:action==='ready'||verified,
      items:payload.filter(row=>row.quantity+row.damaged>0),
    }):undefined;
    busy.current=true;setSaving(true);setError('');
    if(input)setAttempt(input);
    try {
      await processItemLoan(loan.id,action,input);
      onSaved(`${loan.number} · ${success[action]}`);
    } catch(failure) {
      if(failure instanceof ApiError&&failure.status>=400&&failure.status<500)setAttempt(null);
      setError(failure instanceof Error?failure.message:'Tindakan belum dapat dikonfirmasi.');
    } finally {busy.current=false;setSaving(false);}
  }

  return <Dialog open onOpenChange={open=>{if(!open&&!busy.current)onClose();}}>
    <DialogContent className="sl-logistics-dialog" showCloseButton={false}
      onOpenAutoFocus={event=>{event.preventDefault();document.getElementById('warehouse-operation-title')?.focus();}}
      onCloseAutoFocus={event=>{event.preventDefault();onRestoreFocus();}}>
      <form className="sl-logistics-form" onSubmit={submit}>
        <DialogHeader className="sl-logistics-dialog-heading">
          <DialogTitle id="warehouse-operation-title" tabIndex={-1}>{warehouseActionLabels[action]}</DialogTitle>
          <DialogDescription>{loan.number} · {loan.borrowerName}</DialogDescription>
        </DialogHeader>
        <p className="sl-logistics-help">{!conditionTracking&&action==='return'?'Konfirmasi bahwa semua barang kembali lengkap dalam kondisi baik.':descriptions[action]}</p>
        {conditionTracking&&rows.map(row=>{
          const item=itemById.get(row.itemId)!;
          const max=limit(item);
          return <fieldset key={row.itemId} className="sl-logistics-item" disabled={locked}>
            <legend>{displayInventoryName(item.name)}</legend>
            <p className="sl-logistics-help">{action==='ready'?'Diminta':action==='pickup'?'Siap diserahkan':'Belum kembali'} {max} {item.unit}</p>
            <div className="sl-logistics-fields">
              <label>{action==='ready'?'Jumlah siap':action==='pickup'?'Jumlah diserahkan':action==='loss'?'Jumlah hilang':'Kembali baik'}
                <input type="number" min="0" max={max} step="1" value={row.quantity} placeholder="0" onChange={event=>update(item.itemId,{quantity:event.target.value})}/>
              </label>
              {action==='return'&&<label>Kembali rusak
                <input type="number" min="0" max={max} step="1" value={row.damaged} placeholder="0" onChange={event=>update(item.itemId,{damaged:event.target.value})}/>
              </label>}
            </div>
            {Number(row.quantity)+Number(row.damaged)>max&&<p role="alert" className="sl-logistics-error">Jumlah melebihi {max} {item.unit} yang dapat dicatat.</p>}
            {(action==='loss'||(action==='return'&&Number(row.damaged)>0))&&<label className="sl-logistics-note">Keterangan {action==='loss'?'kehilangan':'kerusakan'}{(action==='return'||Number(row.quantity)>0)?' *':''}
              <textarea required={action==='return'||Number(row.quantity)>0} maxLength={200} rows={2} value={row.note} onChange={event=>update(item.itemId,{note:event.target.value})}/>
            </label>}
            {action==='ready'&&<label className="sl-logistics-check"><input type="checkbox" checked={row.checked} onChange={event=>update(item.itemId,{checked:event.target.checked})}/> Saya sudah memeriksa semua unit dan memastikan kondisinya layak diserahkan</label>}
            {action==='return'&&<p className="sl-logistics-help">Sisa setelah dicatat {Math.max(0,max-Number(row.quantity)-Number(row.damaged))} {item.unit}</p>}
          </fieldset>;
        })}
        {conditionTracking&&action==='pickup'&&<label className="sl-logistics-check"><input type="checkbox" checked={verified} disabled={locked} onChange={event=>setVerified(event.target.checked)}/> Peminjam sudah diverifikasi</label>}
        {error&&<p role="alert" className="sl-logistics-error">{error}</p>}
        {attempt&&!saving&&<p className="sl-logistics-help">Coba kirim ulang tindakan yang sama atau tutup lalu muat ulang antrean.</p>}
        <DialogFooter className="sl-logistics-dialog-actions">
          <button type="button" className="sl-staff-action" disabled={saving} onClick={onClose}>Batal</button>
          <button type="submit" className="sl-staff-action sl-logistics-primary" disabled={saving||(!valid&&!attempt)}>
            {saving?'Menyimpan…':attempt?'Coba Lagi':conditionTracking?warehouseActionLabels[action]:'Konfirmasi'}
          </button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
