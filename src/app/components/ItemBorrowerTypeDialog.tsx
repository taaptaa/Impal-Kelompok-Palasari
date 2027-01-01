import { useEffect, useRef, useState, type RefObject } from 'react';
import { BriefcaseBusiness, GraduationCap, UsersRound } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { useLanguage } from '../i18n/LanguageProvider';

export type ItemBorrowerType = 'student' | 'staff';
type Selection = ItemBorrowerType | 'public' | null;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onContinue: (type: ItemBorrowerType) => void;
  onRooms: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
  stayLabel?: string;
}

const choices = [
  {
    type: 'student',
    title: 'Mahasiswa Tel-U',
    detail: 'NIM, program studi, dan KTM',
    icon: GraduationCap,
  },
  {
    type: 'staff',
    title: 'Dosen/Pegawai Tel-U',
    detail: 'NIP/ID pegawai, unit kerja, dan kartu pegawai',
    icon: BriefcaseBusiness,
  },
] as const;

export function ItemBorrowerTypeDialog({ open, onOpenChange, onContinue, onRooms, returnFocusRef, stayLabel }: Props) {
  const { tr } = useLanguage();
  const [selection, setSelection] = useState<Selection>(null);
  const firstChoice = useRef<HTMLInputElement | null>(null);
  const isCivitas = selection === 'student' || selection === 'staff';

  useEffect(() => {
    if (open) setSelection(null);
  }, [open]);

  const closeAndFocus = (event: Event) => {
    if (!returnFocusRef?.current?.isConnected) return;
    event.preventDefault();
    returnFocusRef.current.focus({ preventScroll: true });
  };

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent
      showCloseButton={false}
      onOpenAutoFocus={event => { event.preventDefault(); firstChoice.current?.focus({ preventScroll: true }); }}
      onCloseAutoFocus={closeAndFocus}
      className="gap-0 rounded-2xl border border-slate-200 bg-white p-0"
      style={{ width: 'min(640px, calc(100vw - 32px))', maxWidth: '640px', minWidth: 0, maxHeight: 'calc(100dvh - 24px)', boxSizing: 'border-box', overflowY: 'auto' }}
    >
      <DialogHeader className="relative border-b border-slate-100 px-5 pb-4 pt-5 pr-16 text-left sm:px-7 sm:pb-5 sm:pt-6 sm:pr-20">
        <DialogTitle className="text-xl font-bold tracking-tight text-slate-950">{tr('Pilih jenis peminjam', 'Choose borrower type')}</DialogTitle>
        <DialogDescription className="mt-2 max-w-[52ch] text-sm leading-6 text-slate-600">
          {tr('Siapa yang akan mengajukan peminjaman barang? Pilih status yang sesuai agar formulir menampilkan informasi dan dokumen yang perlu disiapkan.', 'Who will request the item loan? Choose the right status so the form shows the information and documents you need.')}
        </DialogDescription>
        <button type="button" aria-label={tr('Tutup pilihan jenis peminjam', 'Close borrower type selection')} onClick={() => onOpenChange(false)} className="absolute right-3 top-3 grid size-11 place-items-center rounded-lg text-slate-600 transition-colors hover:bg-rose-50 hover:text-[#9f1725] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE1E2D] motion-reduce:transition-none sm:right-5 sm:top-5">
          <span aria-hidden="true" className="text-2xl leading-none">×</span>
        </button>
      </DialogHeader>

      <div className="space-y-4 px-5 py-5 sm:px-7">
        <fieldset className="min-w-0">
          <legend className="sr-only">{tr('Pilih kategori peminjam', 'Choose borrower category')}</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label={tr('Jenis peminjam', 'Borrower type')}>
            {choices.map((choice, index) => {
              const Icon = choice.icon;
              const checked = selection === choice.type;
              return <label key={choice.type} className={`group relative flex min-h-[92px] cursor-pointer items-start gap-3 rounded-xl border p-4 text-left transition-[border-color,background-color,box-shadow] duration-150 hover:border-rose-300 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#BE1E2D] motion-reduce:transition-none ${checked ? 'border-[#BE1E2D] bg-rose-50 shadow-[inset_0_0_0_1px_#BE1E2D]' : 'border-slate-200 bg-white'}`}>
                <input
                  ref={index === 0 ? firstChoice : undefined}
                  className="sr-only"
                  type="radio"
                  name="item-borrower-type"
                  value={choice.type}
                  checked={checked}
                  onChange={() => setSelection(choice.type)}
                />
                <span aria-hidden="true" className={`mt-0.5 grid size-10 shrink-0 place-items-center rounded-lg ${checked ? 'bg-white text-[#a51a27]' : 'bg-slate-100 text-slate-700'}`}><Icon size={20} strokeWidth={1.8} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-5 text-slate-950">{tr(choice.title, choice.type === 'student' ? 'Tel-U Student' : 'Tel-U Faculty/Staff')}</span>
                  <span className="mt-1 block text-xs leading-5 text-slate-600">{tr(choice.detail, choice.type === 'student' ? 'Student ID, study program, and student card' : 'Employee ID, work unit, and staff card')}</span>
                </span>
                <span aria-hidden="true" className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full border ${checked ? 'border-[#BE1E2D] bg-[#BE1E2D] text-white' : 'border-slate-300 bg-white'}`}>{checked && <span className="size-2 rounded-full bg-white" />}</span>
              </label>;
            })}

            <label className={`group relative flex min-h-[76px] cursor-pointer items-start gap-3 rounded-xl border p-4 text-left transition-[border-color,background-color,box-shadow] duration-150 hover:border-slate-400 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#BE1E2D] motion-reduce:transition-none sm:col-span-2 ${selection === 'public' ? 'border-slate-400 bg-slate-50 shadow-[inset_0_0_0_1px_#64748b]' : 'border-slate-200 bg-white'}`}>
              <input className="sr-only" type="radio" name="item-borrower-type" value="public" checked={selection === 'public'} onChange={() => setSelection('public')} />
              <span aria-hidden="true" className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700"><UsersRound size={20} strokeWidth={1.8} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-5 text-slate-950">{tr('Umum / bukan civitas Tel-U', 'Public / not part of Tel-U')}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-600">{tr('Peminjaman barang belum tersedia untuk masyarakat umum.', 'Item loans are not available to the public.')}</span>
              </span>
              <span aria-hidden="true" className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full border ${selection === 'public' ? 'border-slate-600 bg-slate-700 text-white' : 'border-slate-300 bg-white'}`}>{selection === 'public' && <span className="size-2 rounded-full bg-white" />}</span>
            </label>
          </div>
        </fieldset>

        {selection === 'public' && <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
          <p className="font-semibold">{tr('Peminjaman barang belum tersedia untuk umum', 'Item loans are not available to the public')}</p>
          <p className="mt-1">{tr('Masyarakat umum dapat melihat fasilitas yang tersedia untuk sewa melalui Katalog Ruangan.', 'The public can browse facilities available for rental in the Room Catalog.')}</p>
        </div>}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="min-h-11 rounded-xl border-slate-300 bg-white">{stayLabel ?? tr('Kembali ke Keranjang', 'Back to Cart')}</Button>
        {selection === 'public' ? <Button type="button" onClick={onRooms} className="min-h-11 rounded-xl bg-[#BE1E2D] text-white hover:bg-[#a51a27] focus-visible:ring-[#BE1E2D]">{tr('Lihat Katalog Ruangan', 'View Room Catalog')}</Button>
          : <Button type="button" disabled={!isCivitas} onClick={() => { if (isCivitas) onContinue(selection); }} className="min-h-11 rounded-xl bg-[#BE1E2D] text-white hover:bg-[#a51a27] focus-visible:ring-[#BE1E2D] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none">{tr('Lanjutkan', 'Continue')}</Button>}
      </div>
    </DialogContent>
  </Dialog>;
}
