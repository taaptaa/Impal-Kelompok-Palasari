import { useEffect, useRef, useState } from 'react';
import { Search, Package, ArrowLeft, CalendarDays, ChevronRight, Info, ShoppingCart, X } from 'lucide-react';
import { toast } from 'sonner';
import { availableQuantity, type CatalogItem } from '../api';
import { ItemCard } from '../components/ItemCard';
import { Skeleton } from '../components/ui/skeleton';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '../components/ui/sheet';
import telkomMark from '../../assets/telkom-mark-reference.png';
import telkomBg from 'figma:asset/0e86c95630b818072ace687907edb996034e5029.png';
import { CartSummary } from '../components/CartSummary';
import { InventoryVisual } from '../components/InventoryVisual';
import { useLanguage } from '../i18n/LanguageProvider';

export interface CatalogScreenProps {
  onBack: () => void;
  items: CatalogItem[];
  loading: boolean;
  error: string;
  plan: Record<number, number>;
  onPlanChange: (id: number, quantity: number) => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  focusPlan?: boolean;
  accessMode?: 'public' | 'authenticated';
  onApply?: () => void;
  onSchedule?: () => void;
  onBrowse?: () => void;
}

export function CatalogScreen({ onBack, items, loading, error, plan, onPlanChange, searchQuery: query, onSearchChange, focusPlan, accessMode, onApply, onSchedule, onBrowse }: CatalogScreenProps) {
  const { tr, itemCode, itemName } = useLanguage();
  const [localSearch, setLocalSearch] = useState('');
  const searchQuery = query ?? localSearch;
  const setSearchQuery = onSearchChange ?? setLocalSearch;
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [selectedKind, setSelectedKind] = useState('all');
  const [cartOpen, setCartOpen] = useState(false);
  const detailTrigger = useRef<HTMLButtonElement | null>(null);
  const addTrigger = useRef<HTMLButtonElement | null>(null);
  const [quantityDrafts, setQuantityDrafts] = useState<Record<number, string>>({});
  const [quantityErrors, setQuantityErrors] = useState<Record<number, string>>({});
  const [planMessage, setPlanMessage] = useState('');
  const [addFeedback, setAddFeedback] = useState({ itemId: 0, sequence: 0 });
  const quantityLimit = (item:CatalogItem) => Math.max(0,availableQuantity(item));

  useEffect(() => {
    if (focusPlan && !loading) {
      const heading=document.getElementById('plan-heading');
      heading?.scrollIntoView({ block: 'start' });
      heading?.focus({ preventScroll: true });
    }
  }, [focusPlan, loading]);

  const editQuantity = (id: number, value: string) => {
    setQuantityDrafts(previous => ({ ...previous, [id]: value }));
    setQuantityErrors(previous => ({ ...previous, [id]: '' }));
  };
  const saveToPlan = (item: CatalogItem) => {
    const quantity = Number(quantityDrafts[item.id_barang] ?? plan[item.id_barang] ?? 1);
    const max=quantityLimit(item);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > max) {
      setPlanMessage('');
      setQuantityErrors(previous => ({ ...previous, [item.id_barang]: max===0?'Barang sedang habis menurut catatan gudang. Coba lagi setelah tersedia.':`Maksimal ${max} ${item.satuan} tersedia menurut catatan gudang. Sesuaikan jumlah keranjang.` }));
      return;
    }
    const updated = !!plan[item.id_barang];
    onPlanChange(item.id_barang, quantity);
    setAddFeedback(previous => ({ itemId: item.id_barang, sequence: previous.sequence + 1 }));
    setQuantityErrors(previous => ({ ...previous, [item.id_barang]: '' }));
    const message = `${itemName(item.kode_barang,item.nama_barang)}: ${quantity} ${item.satuan} ${updated ? 'diperbarui dalam' : 'ditambahkan ke'} keranjang. Belum dipesan dan stok tidak berubah.`;
    setPlanMessage(message);
    toast.success(message, { id: 'catalog-plan', duration: 3000 });
  };
  const changeCartQuantity = (id:number,quantity:number) => {
    onPlanChange(id,quantity);
    if (quantity === 0 && cartCount === 1) setCartOpen(false);
    setQuantityDrafts(previous => { const next={...previous};delete next[id];return next; });
    setQuantityErrors(previous=>({...previous,[id]:''}));
  };

  // Filter items based on search query
  const filteredItems = items.filter(item =>
    `${item.nama_barang} ${itemName(item.kode_barang, item.nama_barang)} ${item.kode_barang} ${item.jenis}`.toLowerCase().includes(searchQuery.trim().toLowerCase()) &&
    (selectedKind === 'all' || item.jenis === selectedKind)
  );
  const kinds = Array.from(new Set(items.map(item => item.jenis))).sort();
  const cartCount = items.filter(item => plan[item.id_barang] > 0).length;
  const currentSelectedItem=selectedItem?items.find(item=>item.id_barang===selectedItem.id_barang)??selectedItem:null;
  const cart=<CartSummary items={items} plan={plan} onChange={changeCartQuantity} disabled={loading||!!error}
    inSheet={!focusPlan}
    onBrowse={focusPlan ? onBrowse??(()=>document.getElementById('catalog-search')?.focus()) : ()=>setCartOpen(false)}
    applyLabel={accessMode === 'public' ? tr('Isi Form Peminjaman', 'Complete Loan Form') : undefined}
    onApply={onApply?()=>{setCartOpen(false);toast.dismiss('catalog-plan');onApply();}:undefined} />;

  return (
    <div className="sl-catalog-page">
      <div className="sl-shell sl-catalog-intro">
        <header className="sl-inventory-hero" data-catalog-header>
          <div className="sl-inventory-hero-copy">
            <span className="sl-hero-eyebrow">SmartLend <span aria-hidden="true">/</span> {tr('Layanan kampus', 'Campus services')}</span>
            {(focusPlan || (accessMode !== 'public' && !onApply)) && <button type="button" onClick={onBack} className="sl-hero-back">
              <ArrowLeft size={17} aria-hidden="true" />
              {focusPlan ? tr('Kembali ke Katalog', 'Back to Catalog') : tr('Kembali', 'Back')}
            </button>}
            <h1>{focusPlan ? tr('Keranjang', 'Cart') : tr('Inventaris kampus', 'Campus Inventory')}</h1>
            <p>{focusPlan ? tr('Periksa barang dan jumlah yang kamu pilih.', 'Review your selected items and quantities.') : tr('Pilih perlengkapan yang kamu butuhkan. Cek jadwal, lalu ajukan peminjaman.', 'Choose the equipment you need. Check the schedule, then submit a loan request.')}</p>
            {onSchedule && !focusPlan && <button type="button" onClick={onSchedule} className="sl-hero-action">
              <CalendarDays size={18} aria-hidden="true" />
              {tr('Jadwal Peminjaman', 'Loan Schedule')}
            </button>}
          </div>
          <div className="sl-inventory-hero-media">
            <img src={telkomBg} className="sl-hero-campus" alt="" fetchPriority="high" />
            <span className="sl-hero-logo sl-hero-telkom-mark" aria-label="Logo Telkom University"><img src={telkomMark} alt="" /></span>
          </div>
        </header>
      </div>

      {focusPlan ? <div className="sl-shell sl-catalog-content">
        {cart}
        {!onApply && <p className="text-sm text-slate-600">Pengiriman pengajuan memerlukan sesi mahasiswa.</p>}
      </div> : <section className="sl-shell sl-catalog-content" data-catalog-content aria-label="Katalog barang">
        <div className="sl-catalog-heading">
          <h2>{tr('Katalog Barang', 'Item Catalog')}</h2>
          <p role="note"><Info size={16} aria-hidden="true" /> {items.some(item=>item.inventory)
            ? tr('Jumlah tersedia dihitung dari catatan gudang; petugas memeriksa kondisi fisik sebelum menyetujui pengajuan.', 'Availability is calculated from warehouse records; staff check physical condition before approving a request.')
            : tr('Ketersediaan barang belum diverifikasi.', 'Item availability has not been verified.')}</p>
        </div>
        <div className="sl-catalog-search sl-catalog-toolbar">
          <div className="relative">
            <Search
              className="sl-catalog-search-icon" aria-hidden="true"
              strokeWidth={1.5}
            />
            <label htmlFor="catalog-search" className="sr-only">{tr('Cari barang', 'Search items')}</label>
            <input
              id="catalog-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr('Cari nama atau kode barang', 'Search by item name or code')}
              className="sl-catalog-search-input"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label={tr('Hapus kata pencarian', 'Clear search')}
                onClick={() => setSearchQuery('')}
                className="sl-clear-search"
              >
                <X size={18} aria-hidden="true" />
              </button>
            )}
          </div>

          <div>
            <label htmlFor="catalog-kind" className="sr-only">{tr('Filter jenis', 'Filter by type')}</label>
            <select id="catalog-kind" value={selectedKind} onChange={event => setSelectedKind(event.target.value)} className="sl-catalog-kind">
              <option value="all">{tr('Semua jenis', 'All types')}</option>{kinds.map(kind => <option key={kind} value={kind}>{kind === 'portabel' ? tr('Portabel', 'Portable') : tr('Tetap', 'Fixed')}</option>)}
            </select>
          </div>
          <div className="sl-catalog-result sl-catalog-count" aria-live="polite" aria-atomic="true">
            <p className="text-sm" style={{ color: '#64748B' }}>
              {filteredItems.length === items.length
                ? tr(`Menampilkan ${filteredItems.length} barang`, `Showing ${filteredItems.length} items`)
                : tr(`Ditemukan ${filteredItems.length} dari ${items.length} barang`, `Found ${filteredItems.length} of ${items.length} items`)}
            </p>
            {(searchQuery || selectedKind !== 'all') && (
              <button
                onClick={() => { setSearchQuery(''); setSelectedKind('all'); }}
                className="text-xs font-semibold hover:opacity-70 transition-opacity"
                style={{ color: '#BE1E2D' }}
              >
                {tr('Reset Pencarian', 'Reset Search')}
              </button>
            )}
          </div>
        </div>

        {loading ? <div className="sl-catalog-grid sl-catalog-loading" aria-busy="true" aria-label={tr('Memuat barang', 'Loading items')}>
          {Array.from({ length: 6 }, (_, index) => <article key={index} className="sl-inventory-card sl-item-skeleton" aria-hidden="true">
            <Skeleton className="sl-skeleton-photo" />
            <div className="sl-item-body">
              <Skeleton className="sl-skeleton-line sl-skeleton-meta" />
              <Skeleton className="sl-skeleton-line sl-skeleton-title" />
              <div className="sl-item-stock">
                <div><Skeleton className="sl-skeleton-line sl-skeleton-caption" /><Skeleton className="sl-skeleton-line sl-skeleton-stock" /></div>
                <div><Skeleton className="sl-skeleton-line sl-skeleton-caption" /><Skeleton className="sl-skeleton-line sl-skeleton-stock sl-skeleton-status" /></div>
              </div>
              <div className="sl-skeleton-actions"><Skeleton className="sl-skeleton-line" /><Skeleton className="sl-skeleton-line" /></div>
            </div>
          </article>)}
          <p className="sr-only" role="status">{tr('Memuat katalog barang…', 'Loading item catalog…')}</p>
        </div> : error ?
          <p role="alert" className="bg-red-50 text-red-800 rounded-2xl p-8">{tr('Katalog gagal dimuat:', 'Could not load catalog:')} {error}</p> : filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 shadow-sm text-center">
            <Package className="w-16 h-16 mx-auto mb-4" style={{ color: '#CBD5E1' }} strokeWidth={1.5} />
            <h3 className="text-lg font-bold mb-2" style={{ color: '#0F172A' }}>
              {items.length === 0 ? tr('Belum Ada Data Barang', 'No Items Yet') : tr('Tidak Ada Barang Ditemukan', 'No Items Found')}
            </h3>
            <p className="text-sm mb-4" style={{ color: '#64748B' }}>
              {items.length === 0 ? tr('Database ini belum memiliki data barang.', 'There are no items in the catalog yet.') : tr('Coba gunakan kata kunci yang berbeda.', 'Try a different search term.')}
            </p>
            {(searchQuery || selectedKind !== 'all') && <button
              onClick={() => { setSearchQuery(''); setSelectedKind('all'); }}
              className="px-6 py-2 rounded-lg font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: '#BE1E2D' }}
            >
              {tr('Reset Pencarian', 'Reset Search')}
            </button>}
          </div>
        ) : (
          <div className="sl-catalog-grid">
            {filteredItems.map(item => (
              <ItemCard key={item.id_barang} mode="catalog" item={item}>
                <div className="sl-item-actions">
                  <div>
                    <label htmlFor={`plan-${item.id_barang}`} className="sr-only">{tr('Jumlah', 'Quantity')} {itemName(item.kode_barang, item.nama_barang)}</label>
                    <input
                      id={`plan-${item.id_barang}`}
                      type="number" min="1" max={quantityLimit(item)} step="1"
                      value={quantityDrafts[item.id_barang] ?? plan[item.id_barang] ?? 1}
                      disabled={quantityLimit(item) === 0}
                      aria-invalid={!!quantityErrors[item.id_barang]}
                      aria-describedby={quantityErrors[item.id_barang] ? `plan-error-${item.id_barang}` : undefined}
                      onChange={event => editQuantity(item.id_barang, event.target.value)}
                      className="sl-item-quantity"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={event => {
                      addTrigger.current = event.currentTarget;
                      saveToPlan(item);
                    }}
                    disabled={quantityLimit(item) === 0}
                    data-plan-add={item.id_barang}
                    aria-label={`${quantityLimit(item) === 0 ? tr('Stok habis', 'Out of stock') : tr('Tambah ke keranjang', 'Add to cart')} ${itemName(item.kode_barang, item.nama_barang)}`}
                    className="sl-item-add"
                  >
                    {quantityLimit(item) === 0 ? <span>{tr('Stok habis', 'Out of stock')}</span> : <><ShoppingCart
                      key={addFeedback.itemId === item.id_barang ? addFeedback.sequence : 0}
                      className={addFeedback.itemId === item.id_barang ? 'sl-item-add-confirmed' : undefined}
                      size={16}
                      aria-hidden="true"
                    /> {tr('Tambah ke keranjang', 'Add to cart')}</>}
                  </button>
                </div>
                {quantityErrors[item.id_barang] && (
                  <p id={`plan-error-${item.id_barang}`} role="alert" className="text-xs text-red-700">{quantityErrors[item.id_barang]}</p>
                )}
                <button
                  type="button"
                  onClick={event => {
                    toast.dismiss('catalog-plan');
                    detailTrigger.current = event.currentTarget;
                    setSelectedItem(item);
                  }}
                  aria-label={`${tr('Lihat detail', 'View details')} ${itemName(item.kode_barang, item.nama_barang)}`}
                  data-item-detail={item.id_barang}
                  className="sl-item-detail"
                >
                  {tr('Lihat detail', 'View details')} <ChevronRight size={16} aria-hidden="true" />
                </button>
                {item.inventory&&plan[item.id_barang]>quantityLimit(item)&&<p role="alert" className="text-xs text-amber-900">Jumlah di keranjang melebihi stok terbaru. Buka keranjang untuk menyesuaikannya.</p>}
              </ItemCard>
            ))}
          </div>
        )}
        <p role="status" aria-live="polite" className="sr-only">{planMessage}</p>
      </section>}

      {!focusPlan && (cartCount > 0 || cartOpen) && <Sheet open={cartOpen} onOpenChange={open => {
        if (open) toast.dismiss('catalog-plan');
        setCartOpen(open);
      }}>
        <SheetTrigger type="button" className="sl-cart-launcher" data-cart-launcher>
          <ShoppingCart size={19} aria-hidden="true" />
          {tr('Lihat Keranjang', 'View Cart')} <span>({cartCount})</span>
        </SheetTrigger>
        <SheetContent className="sl-cart-sheet" onOpenAutoFocus={event => {
          event.preventDefault();
          document.querySelector<HTMLElement>('.sl-cart-sheet [data-slot="sheet-title"]')?.focus({ preventScroll: true });
        }} onCloseAutoFocus={event => {
          if (cartCount > 0) return;
          event.preventDefault();
          const target = addTrigger.current?.isConnected ? addTrigger.current : document.getElementById('catalog-search');
          target?.focus({ preventScroll: true });
        }}>
          <SheetHeader className="sl-cart-sheet-header">
            <SheetTitle tabIndex={-1}>{tr('Ringkasan Keranjang', 'Cart Summary')}</SheetTitle>
            <SheetDescription>{tr('Periksa pilihanmu sebelum mengisi formulir. Ketersediaan perlu dikonfirmasi.', 'Review your choices before completing the form. Availability must be confirmed.')}</SheetDescription>
          </SheetHeader>
          {cart}
        </SheetContent>
      </Sheet>}

      {/* Detail read-only menggunakan data katalog asli */}
      <Dialog open={currentSelectedItem !== null} onOpenChange={open => { if (!open) setSelectedItem(null); }}>
        <DialogContent
          className="sl-item-detail-dialog z-[60] min-w-0 overflow-y-auto"
          style={{ width: 'min(640px, calc(100vw - 32px))', maxWidth: 'none', left: '50vw', top: '50dvh', maxHeight: 'calc(100dvh - 32px)', overflowWrap: 'anywhere' }}
          onCloseAutoFocus={event => { event.preventDefault(); detailTrigger.current?.focus(); }}
        >
          <DialogHeader className="sl-item-detail-header min-w-0">
            <span className="sl-item-detail-kicker">{tr('Ringkasan barang', 'Item overview')}</span>
            <DialogTitle className="sl-item-detail-title">{tr('Detail Barang', 'Item Details')}</DialogTitle>
            <DialogDescription className="sl-item-detail-name">{currentSelectedItem ? itemName(currentSelectedItem.kode_barang, currentSelectedItem.nama_barang) : ''}</DialogDescription>
          </DialogHeader>
          {currentSelectedItem && <>
            <InventoryVisual name={itemName(currentSelectedItem.kode_barang,currentSelectedItem.nama_barang)} code={currentSelectedItem.kode_barang} className="sl-item-detail-visual" credits />
            <dl className="sl-item-detail-meta min-w-0">
              <div><dt>{tr('Kode barang', 'Item code')}</dt><dd>{itemCode(currentSelectedItem.kode_barang)}</dd></div>
              <div><dt>{tr('Jenis', 'Type')}</dt><dd className="capitalize">{currentSelectedItem.jenis}</dd></div>
              <div><dt>{tr('Stok tercatat', 'Recorded stock')}</dt><dd>{currentSelectedItem.stok_total} {currentSelectedItem.satuan}</dd></div>
              <div><dt>{currentSelectedItem.inventory?tr('Tersedia menurut catatan','Available in records'):tr('Status saat ini', 'Current status')}</dt><dd className="sl-item-detail-status">{currentSelectedItem.inventory?`${currentSelectedItem.inventory.available} ${currentSelectedItem.satuan}`:tr('Belum diverifikasi', 'Not verified')}</dd></div>
            </dl>
            <p className="sl-item-detail-availability">{currentSelectedItem.inventory?tr('Jumlah diperbarui dari catatan gudang. Petugas tetap memeriksa kondisi fisik dan jadwal sebelum pengajuan disetujui.', 'Quantity updates from warehouse records. Staff still verify physical condition and schedule before approval.'):tr('Ketersediaan untuk tanggal pilihanmu akan diperiksa petugas setelah pengajuan dikirim.', 'Staff will check availability for your selected dates after you submit a request.')}</p>
          </>}
          <div className="sl-item-detail-footer">
            <span>{tr('Data mengikuti inventaris SmartLend', 'Data follows the SmartLend inventory')}</span>
            <DialogClose asChild><button type="button" className="sl-item-detail-close">{tr('Tutup', 'Close')}</button></DialogClose>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
