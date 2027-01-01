import { useEffect, useState, type RefObject } from 'react';
import { Trash2 } from 'lucide-react';
import type { CatalogItem } from '../api';
import { InventoryVisual } from './InventoryVisual';
import { useLanguage } from '../i18n/LanguageProvider';

interface Props {
  items:CatalogItem[]; plan:Record<number,number>; onChange?:(id:number,quantity:number)=>void;
  onBrowse?:()=>void; onApply?:()=>void; applyLabel?:string; disabled?:boolean; form?:boolean; inSheet?:boolean;
  applyButtonRef?:RefObject<HTMLButtonElement | null>;
  onValidityChange?:(valid:boolean)=>void;
}
// Keeps the existing replace-quantity contract. Cart state never writes inventory.
export function CartSummary({items,plan,onChange,onBrowse,onApply,applyLabel='Ajukan Peminjaman',disabled=false,form=false,inSheet=false,onValidityChange,applyButtonRef}:Props) {
  const { tr, itemCode, itemName } = useLanguage();
  const [drafts,setDrafts]=useState<Record<number,string>>({});
  const [errors,setErrors]=useState<Record<number,string>>({});
  const [message,setMessage]=useState('');
  const chosen=items.filter(item=>plan[item.id_barang]>0);
  const signature=JSON.stringify(plan);
  const overAvailability=chosen.some(item=>item.inventory&&plan[item.id_barang]>item.inventory.available);
  const pending=chosen.some(item=>drafts[item.id_barang]!==undefined&&drafts[item.id_barang]!==String(plan[item.id_barang]))||Object.values(errors).some(Boolean);
  useEffect(()=>{onValidityChange?.(!pending&&!overAvailability);},[pending,overAvailability,onValidityChange]);
  useEffect(()=>{setDrafts({});setErrors({});},[signature]);
  const save=(item:CatalogItem,value:string)=>{
    const max=Math.max(0,item.inventory?.available??item.stok_total);
    const quantity=Number(value);
    if(!Number.isSafeInteger(quantity)||quantity<1||quantity>max){setErrors(previous=>({...previous,[item.id_barang]:max===0?'Barang sedang tidak tersedia menurut catatan gudang. Hapus dari keranjang atau pilih barang lain.':`Jumlah harus bulat 1–${max} ${item.satuan} sesuai stok terbaru.`}));return;}
    onChange?.(item.id_barang,quantity);setDrafts(previous=>({...previous,[item.id_barang]:String(quantity)}));setErrors(previous=>({...previous,[item.id_barang]:''}));setMessage(`Jumlah ${itemName(item.kode_barang,item.nama_barang)} di keranjang diperbarui menjadi ${quantity} ${item.satuan}. Stok gudang belum berubah.`);
  };
  const headingId = form ? 'checkout-cart-heading' : 'plan-heading';
  return <section className={inSheet ? 'sl-cart-sheet-summary' : 'sl-panel'} aria-labelledby={inSheet ? undefined : headingId}>
    {!inSheet && <>
      <h2 id={headingId} tabIndex={-1} style={{scrollMarginTop:120}} className="font-bold text-lg">{tr('Ringkasan Keranjang', 'Cart Summary')}</h2>
      <p className="text-sm text-slate-600 mt-2">{tr('Keranjang hanya menyimpan pilihan sementara; stok belum dipesan dan dikonfirmasi saat pengajuan ditinjau.', 'The cart only saves a temporary selection; stock is not reserved and is confirmed when the request is reviewed.')}</p>
    </>}
    <div className="sl-cart-list">
      {!chosen.length&&<p className="py-5 text-sm">{tr('Keranjang kosong. Belum ada barang dipilih.', 'Your cart is empty. No items selected yet.')}</p>}
      <ul>{chosen.map(item=><li className="sl-cart-row" key={item.id_barang} data-loan-form-item={form?item.id_barang:undefined}>
      <InventoryVisual name={itemName(item.kode_barang,item.nama_barang)} code={item.kode_barang} className="h-20" />
      <div className="min-w-0 text-sm break-words"><h3 className="font-semibold text-base">{itemName(item.kode_barang, item.nama_barang)}</h3><p className="text-xs text-slate-600">{itemCode(item.kode_barang)} · {item.jenis}</p>
        <p data-plan-summary={item.id_barang}>{plan[item.id_barang]} {item.satuan}</p>
        <p className="text-xs text-slate-600">{item.inventory ? `${tr('Tersedia:', 'Available:')} ${item.inventory.available} ${item.satuan}` : tr('Ketersediaan belum diverifikasi.', 'Availability has not been verified.')}</p></div>
      {onChange&&<div className="sl-cart-controls">
        <button type="button" disabled={disabled||plan[item.id_barang]<=1} aria-label={`Kurangi ${itemName(item.kode_barang,item.nama_barang)}`} onClick={()=>save(item,String(plan[item.id_barang]-1))} className="border rounded-lg px-4 disabled:opacity-40">−</button>
        <label className="text-xs text-slate-600">{tr('Jumlah', 'Quantity')} ({item.satuan})<input id={`${form?'checkout':'summary-plan'}-${item.id_barang}`} type="number" min={1} max={Math.max(0,item.inventory?.available??item.stok_total)} step={1} disabled={disabled||(item.inventory?.available===0)} value={drafts[item.id_barang]??plan[item.id_barang]} onChange={event=>setDrafts(previous=>({...previous,[item.id_barang]:event.target.value}))} onBlur={event=>{const value=event.currentTarget.value;if(value!==String(plan[item.id_barang]))save(item,value);}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();const value=event.currentTarget.value;if(value!==String(plan[item.id_barang]))save(item,value);}}} aria-label={`${tr('Jumlah keranjang', 'Cart quantity')} ${itemName(item.kode_barang,item.nama_barang)}`} aria-invalid={!!errors[item.id_barang]||!!(item.inventory&&plan[item.id_barang]>item.inventory.available)} aria-describedby={errors[item.id_barang]?`cart-error-${item.id_barang}`:item.inventory&&plan[item.id_barang]>item.inventory.available?`cart-stock-error-${item.id_barang}`:undefined} className="block mt-1 border rounded-lg px-2 bg-white" /></label>
        <button type="button" disabled={disabled||plan[item.id_barang]>=Math.max(0,item.inventory?.available??item.stok_total)} aria-label={`Tambah jumlah ${itemName(item.kode_barang,item.nama_barang)}`} onClick={()=>save(item,String(plan[item.id_barang]+1))} className="border rounded-lg px-4 disabled:opacity-40">+</button>
        <button type="button" disabled={disabled} onClick={()=>{onChange(item.id_barang,0);setMessage(`${itemName(item.kode_barang,item.nama_barang)} dihapus dari keranjang. Stok tidak berubah.`);}} className="sl-cart-remove" aria-label={`${tr('Hapus dari Keranjang', 'Remove from Cart')} ${itemName(item.kode_barang,item.nama_barang)}`}><Trash2 size={16} aria-hidden="true" />{tr('Hapus barang', 'Remove item')}</button>
      </div>}
      {errors[item.id_barang]&&<p id={`cart-error-${item.id_barang}`} role="alert" className="col-span-full text-sm text-red-700">{errors[item.id_barang]}</p>}
      {item.inventory&&plan[item.id_barang]>item.inventory.available&&<p id={`cart-stock-error-${item.id_barang}`} role="alert" className="col-span-full text-sm text-amber-900">Stok terbaru hanya {item.inventory.available} {item.satuan}. Sesuaikan jumlah atau hapus barang dari keranjang.</p>}
      </li>)}</ul>
    </div>
    <div className="sl-cart-footer">
    <p className="font-semibold text-sm my-4" data-cart-totals>{chosen.length} {tr('jenis barang', 'item types')} · {chosen.reduce((total,item)=>total+plan[item.id_barang],0)} {tr('unit barang', 'units')}</p>
    {pending&&<p role="status" className="text-sm text-amber-900">Tekan Enter atau klik di luar kolom jumlah untuk menerapkan perubahan sebelum melanjutkan.</p>}
    {overAvailability&&<p role="alert" className="text-sm text-amber-900">Stok berubah sejak barang masuk ke keranjang. Sesuaikan jumlah setiap barang sebelum melanjutkan.</p>}
    <p role="status" className="text-sm text-slate-600" aria-live="polite">{message}</p>
    <div className="flex flex-wrap gap-3 mt-4">
      {onBrowse&&<button type="button" disabled={disabled} onClick={onBrowse} className="px-4 min-h-11 border rounded-xl bg-white font-semibold disabled:opacity-40">{tr('Tambah Barang', 'Add Items')}</button>}
      {onApply&&<button ref={applyButtonRef} type="button" data-loan-apply disabled={disabled||pending||overAvailability||!chosen.length} onClick={onApply} className="px-5 min-h-11 rounded-xl bg-[#BE1E2D] text-white font-semibold disabled:opacity-50">{tr(applyLabel, applyLabel === 'Ajukan Peminjaman' ? 'Request Loan' : applyLabel)}</button>}
    </div>
    </div>
  </section>;
}
