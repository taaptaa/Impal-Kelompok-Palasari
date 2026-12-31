import { Item } from '../types';
import type { ReactNode } from 'react';
import type { CatalogItem } from '../api';
import { InventoryVisual } from './InventoryVisual';
import { useLanguage } from '../i18n/LanguageProvider';

type ItemCardProps = {
  mode?: 'legacy';
  item: Item;
  onClick: () => void;
} | { mode: 'catalog'; item: CatalogItem; children: ReactNode };

export function ItemCard(props: ItemCardProps) {
  const { tr, itemName } = useLanguage();
  if (props.mode === 'catalog') {
    const item = props.item;
    return <article data-catalog-item={item.id_barang} data-item-code={item.kode_barang} className="sl-inventory-card">
      <InventoryVisual name={item.nama_barang} code={item.kode_barang} className="sl-inventory-photo" />
      <div className="sl-item-body">
        <div className="sl-item-meta">
          <span>{item.jenis === 'portabel' ? tr('Portabel', 'Portable') : item.jenis}</span>
          <span>{item.kode_barang}</span>
          {(item.kode_barang.startsWith('UJI-') || item.nama_barang.endsWith('(Uji)')) && <span className="sl-item-demo">{tr('Data uji', 'Test data')}</span>}
        </div>
        <h3>{itemName(item.kode_barang, item.nama_barang)}</h3>
        <dl className="sl-item-stock">
          <div><dt>{tr('Stok tercatat', 'Recorded stock')}</dt><dd>{item.stok_total} {item.satuan}</dd></div>
          <div><dt>{item.inventory ? tr('Tersedia menurut catatan', 'Available in records') : tr('Ketersediaan', 'Availability')}</dt><dd className="sl-stock-status" data-stock-available={item.inventory?.available}>
            {item.inventory ? item.inventory.available===0 ? tr('Habis', 'Unavailable') : `${item.inventory.available} ${item.satuan}` : tr('Belum diverifikasi', 'Not verified')}
          </dd></div>
        </dl>
        {item.inventory&&<p className="text-[11px] leading-4 text-slate-500">{tr('Mengikuti catatan gudang; pemeriksaan fisik tetap diperlukan.', 'Based on warehouse records; physical verification is still required.')}</p>}
        <div className="sl-item-controls">{props.children}</div>
      </div>
    </article>;
  }
  const { item, onClick } = props;
  const getStatusColor = () => {
    if (item.availableStock === 0) return 'var(--color-error)';
    if (item.availableStock < 5) return 'var(--color-warning)';
    return 'var(--color-success)';
  };

  const getStatusText = () => {
    if (item.availableStock === 0) return 'Habis';
    if (item.availableStock < 5) return 'Stok Menipis';
    return 'Tersedia';
  };

  const isOutOfStock = item.availableStock === 0;

  return (
    <div
      onClick={isOutOfStock ? undefined : onClick}
      className={`bg-white overflow-hidden transition-all hover:shadow-lg ${
        isOutOfStock ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:scale-[1.02]'
      }`}
      style={{ 
        boxShadow: 'var(--shadow-md)',
        borderRadius: 'var(--radius-lg)'
      }}
    >
      {/* Image - Aspect ratio 1:1 */}
      <div className="relative aspect-square bg-gray-100">
        <img
          src={item.imageUrl}
          alt={item.name}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.src = 'https://via.placeholder.com/400x400?text=No+Image';
          }}
        />
        {/* Badge Stok - Top Right */}
        <div
          className="absolute top-2 right-2 px-3 py-1 rounded-full text-white text-xs font-medium"
          style={{ backgroundColor: getStatusColor() }}
        >
          {getStatusText()}
        </div>
      </div>
      
      {/* Content */}
      <div className="p-4">
        {/* Nama Barang - Truncate 2 lines */}
        <h4 
          className="font-semibold mb-1 line-clamp-2" 
          style={{ 
            color: 'var(--color-navy)',
            minHeight: '2.5rem'
          }}
        >
          {item.name}
        </h4>
        
        {/* Category */}
        <p className="text-xs mb-3 capitalize" style={{ color: 'var(--color-text-secondary)' }}>
          {item.category}
        </p>
        
        {/* Stock Info */}
        <div className="flex items-center justify-between">
          <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
            Stok: <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
              {item.availableStock}/{item.totalStock}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
