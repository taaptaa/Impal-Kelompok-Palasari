import { useState } from 'react';
import { User, LogOut, LogIn, ShoppingCart } from 'lucide-react';
import { User as UserType } from '../types';
import type { MainScreen } from '../navigation';
import telkomLogo from '../../assets/623803f2801f48df421c6a73b102830c97d7f2c1.png';
import { useLanguage } from '../i18n/LanguageProvider';
import { HelpChatWidget } from './HelpChatWidget';

interface NavbarProps {
  user: UserType | null;
  onLogout: () => void;
  onLogin?: () => void;
  currentScreen?: MainScreen;
  onNavigate?: (screen: MainScreen) => void;
  planCount?: number;
}

export function Navbar({ user, onLogout, onLogin, currentScreen = 'home', onNavigate, planCount = 0 }: NavbarProps) {
  const { locale, setLocale, t } = useLanguage();
  const [cartNotice, setCartNotice] = useState(false);
  function navigate(screen: MainScreen) {
    if (screen === 'plan' && planCount === 0) { setCartNotice(true); return; }
    setCartNotice(false);
    onNavigate?.(screen);
  }
  const links: { id: MainScreen; label: string }[] = [
    ...(user ? [{ id: 'home' as const, label: t('home') }] : []), { id: 'catalog', label: t('catalog') },
    { id: 'rooms', label: t('rooms') }, { id: 'plan', label: `${t('cart')} (${planCount})` },
  ];
  const internal = user?.role === 'admin' || user?.role === 'warehouse';
  if (user?.role==='student') links.push({id:'loans',label:t('myLoans')});
  if (internal) links.push({ id: 'dashboard', label: 'Dashboard' });
  return (
    <nav 
      className="sl-site-nav sticky top-0 z-40"
      aria-label="Navigasi utama"
    >
      <div className="sl-shell sl-site-nav-inner">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {/* Logo */}
          <div className="flex items-center gap-6 min-w-0">
            <button type="button" disabled={!onNavigate} onClick={() => onNavigate?.(user ? 'home' : 'catalog')} aria-label={user ? 'SmartLend Home' : 'SmartLend Katalog'}
              className="sl-site-wordmark"
            >
              <span className="sl-site-brand"><span className="sl-telkom-icon-crop"><img src={telkomLogo} alt="" /></span><span>SmartLend</span></span>
            </button>
            <div className="hidden lg:flex items-center gap-4">
              {onNavigate && links.map(link => <button key={link.id} type="button" data-nav={link.id} onClick={() => navigate(link.id)} aria-current={currentScreen === link.id ? 'page' : undefined}
                className="sl-site-link">{link.id === 'plan' && <ShoppingCart size={16} aria-hidden="true" />}{link.label}</button>)}
            </div>
            {onNavigate && <HelpChatWidget />}
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-3">
            {!internal && <div className="sl-language-switch" role="group" aria-label="Language / Bahasa">
              <button type="button" aria-pressed={locale === 'id'} onClick={() => setLocale('id')}>ID</button>
              <button type="button" aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>EN</button>
            </div>}

            {/* User Menu */}
            <div className="flex items-center gap-2">
              {internal && onNavigate && <button type="button" onClick={() => onNavigate('dashboard')} data-nav="dashboard" className="lg:hidden text-sm font-semibold py-2 text-[#BE1E2D]">Dashboard</button>}
              {user && <button type="button" disabled={!onNavigate} onClick={() => onNavigate?.('profile')} data-nav="profile" aria-current={currentScreen === 'profile' ? 'page' : undefined}
                className="flex items-center gap-2 rounded-lg p-2 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-[#BE1E2D]"
              >
                <User className="w-5 h-5" style={{ color: 'var(--color-primary)' }} strokeWidth={1.5} />
                <span className="text-sm font-semibold">Akun</span>
              </button>}
              {user ? <button
                onClick={onLogout}
                className="p-2 hover:bg-gray-100 transition-colors"
                style={{ borderRadius: 'var(--radius-md)' }}
                title="Logout" aria-label="Logout"
              >
                <LogOut className="w-4 h-4" style={{ color: 'var(--color-text-secondary)' }} strokeWidth={1.5} />
              </button> : <button id="staff-login-trigger" type="button" onClick={onLogin} aria-haspopup="dialog" className="sl-staff-login"><LogIn size={16} aria-hidden="true" />{t('login')}</button>}
            </div>
          </div>
        </div>
      </div>
      {cartNotice && <div role="status" className="fixed top-16 left-1/2 z-50 w-[min(430px,calc(100vw-32px))] -translate-x-1/2 overflow-hidden rounded-2xl border border-rose-100 bg-white shadow-xl"><div className="flex gap-3 p-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#BE1E2D]"><ShoppingCart size={20} /></span><div><strong className="block text-sm text-slate-900">{t('emptyCart')}</strong><p className="mt-1 text-xs leading-5 text-slate-600">{t('emptyCartBody')}</p></div></div><div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2"><button type="button" className="mr-auto text-xs font-semibold text-slate-600" onClick={() => setCartNotice(false)}>{t('close')}</button><button type="button" className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-[#BE1E2D]" onClick={() => navigate('rooms')}>{t('roomCatalog')}</button><button type="button" className="rounded-lg bg-[#BE1E2D] px-3 py-2 text-xs font-semibold text-white" onClick={() => navigate('catalog')}>{t('catalog')}</button></div></div>}
    </nav>
  );
}
