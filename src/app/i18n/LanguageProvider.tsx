import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Locale = 'id' | 'en';
type TranslationKey = 'home' | 'catalog' | 'rooms' | 'cart' | 'myLoans' | 'login' | 'emptyCart' | 'emptyCartBody' | 'close' | 'roomCatalog' | 'loanSchedule';

const dictionary: Record<Locale, Record<TranslationKey, string>> = {
  id: {
    home: 'Beranda', catalog: 'Katalog Barang', rooms: 'Katalog Ruangan', cart: 'Keranjang', myLoans: 'Peminjaman Saya',
    login: 'Masuk Pengelola', emptyCart: 'Keranjang barang masih kosong', emptyCartBody: 'Pilih barang untuk mengisi keranjang, atau buka Katalog Ruangan untuk mengajukan sewa atau peminjaman ruangan.',
    close: 'Tutup', roomCatalog: 'Katalog Ruangan', loanSchedule: 'Jadwal Peminjaman',
  },
  en: {
    home: 'Home', catalog: 'Item Catalog', rooms: 'Room Catalog', cart: 'Cart', myLoans: 'My Loans',
    login: 'Staff Login', emptyCart: 'Your cart is empty', emptyCartBody: 'Choose an item to fill your cart, or browse the Room Catalog to request a rental or student booking.',
    close: 'Close', roomCatalog: 'Room Catalog', loanSchedule: 'Loan Schedule',
  },
};

interface LanguageContextValue { locale: Locale; setLocale: (locale: Locale) => void; toggleLocale: () => void; t: (key: TranslationKey) => string; }
const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => window.localStorage.getItem('smartlend-locale') === 'en' ? 'en' : 'id');
  const setLocale = (next: Locale) => { setLocaleState(next); window.localStorage.setItem('smartlend-locale', next); };
  const value = useMemo(() => ({ locale, setLocale, toggleLocale: () => setLocale(locale === 'id' ? 'en' : 'id'), t: (key: TranslationKey) => dictionary[locale][key] }), [locale]);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
