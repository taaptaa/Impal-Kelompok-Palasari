import { useState } from 'react';
import { Home, Grid, ClipboardList, ShoppingCart, Building2, User } from 'lucide-react';
import type { MainScreen } from '../navigation';
import { isPublicScreen } from '../navigation';
import { useLanguage } from '../i18n/LanguageProvider';

interface BottomNavProps {
  currentScreen: string;
  onNavigate: (screen: MainScreen) => void;
  publicOnly?: boolean;
  showLoans?: boolean;
  planCount?: number;
}

export function BottomNav({ currentScreen, onNavigate, publicOnly, showLoans, planCount=0 }: BottomNavProps) {
  const { tr, t } = useLanguage();
  const [cartNotice, setCartNotice] = useState(false);
  const navItems: { id: MainScreen; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'catalog', label: tr('Barang', 'Items'), icon: Grid },
    { id: 'rooms', label: tr('Ruangan', 'Rooms'), icon: Building2 },
    { id: 'plan', label: `${t('cart')} (${planCount})`, icon: ShoppingCart },
    ...(showLoans?[{id:'loans' as const,label:tr('Pengajuan', 'Requests'),icon:ClipboardList}]:[]),
    { id: 'profile', label: tr('Akun', 'Account'), icon: User },
  ];

  return (
    <nav aria-label="Navigasi mobile"
      className="sl-mobile-nav lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t z-40"
      style={{ 
        borderTopColor: '#E5E5EA',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom))'
      }}
    >
      <div className="w-full flex items-end justify-around" style={{ paddingTop: '4px' }}>
        {navItems.filter(item => !publicOnly || isPublicScreen(item.id)).map((item) => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;

          return (
            <button
              key={item.id}
              data-nav={item.id} aria-current={isActive ? 'page' : undefined}
              onClick={() => { if (item.id === 'plan' && planCount === 0) setCartNotice(true); else { setCartNotice(false); onNavigate(item.id); } }}
              className="flex flex-col items-center justify-center transition-all flex-1 min-w-0 focus-visible:outline-2 focus-visible:outline-[#BE1E2D]"
              style={{
                maxWidth: '80px',
                  paddingTop: '7px',
                  paddingBottom: '4px',
                WebkitTapHighlightColor: 'transparent'
              }}
            >
              {/* Icon */}
              <Icon 
                className="w-7 h-7 mb-1" 
                style={{ 
                  color: isActive ? '#BE1E2D' : '#64748B',
                  strokeWidth: 1.8
                }}
              />

              {/* Label */}
              <span className="sl-mobile-nav-label"
                style={{ 
                  color: isActive ? '#BE1E2D' : '#64748B',
                  letterSpacing: '-0.08px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '100%'
                }}
              >
                {item.id==='plan'?<>{t('cart')} <span className="block">({planCount})</span></>:item.label}
              </span>
            </button>
          );
        })}
      </div>
      {cartNotice && <div role="status" className="absolute bottom-full left-4 right-4 mb-2 overflow-hidden rounded-2xl border border-rose-100 bg-white text-left shadow-xl"><div className="flex gap-3 p-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#BE1E2D]"><ShoppingCart size={20} /></span><div><strong className="block text-sm text-slate-900">Keranjang barang masih kosong</strong><p className="mt-1 text-xs leading-5 text-slate-600">Pilih barang untuk mengisi keranjang, atau buka Katalog Ruangan untuk mengajukan sewa atau peminjaman ruangan.</p></div></div><div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2"><button type="button" className="mr-auto text-xs font-semibold text-slate-600" onClick={() => setCartNotice(false)}>Tutup</button><button type="button" className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-[#BE1E2D]" onClick={() => { setCartNotice(false); onNavigate('rooms'); }}>Ruangan</button><button type="button" className="rounded-lg bg-[#BE1E2D] px-3 py-2 text-xs font-semibold text-white" onClick={() => { setCartNotice(false); onNavigate('catalog'); }}>Barang</button></div></div>}
    </nav>
  );
}
