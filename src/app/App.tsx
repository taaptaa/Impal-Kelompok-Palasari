import { useEffect, useState } from 'react';
import { StaffLoginDialog } from './components/StaffLoginDialog';
import { MainApp } from './screens/MainApp';
import type { User } from './types';
import { Toaster, toast } from 'sonner';
import { currentSession, getCatalog, logout, type CatalogItem, type CatalogRoom } from './api';
import type { MainScreen } from './navigation';
import { changePlan, removeSubmittedPlan } from './plan.mjs';
import { LanguageProvider } from './i18n/LanguageProvider';

const PLAN_KEY = 'smartlend-plan';
function savedPlan(): Record<number,number> {
  try {
    const value=JSON.parse(sessionStorage.getItem(PLAN_KEY)||'{}');
    if(!value||typeof value!=='object'||Array.isArray(value))return {};
    return Object.fromEntries(Object.entries(value).filter(([id,quantity])=>Number.isSafeInteger(Number(id))&&Number(id)>0&&typeof quantity==='number'&&Number.isSafeInteger(quantity)&&quantity>0));
  } catch { return {}; }
}
function hasSavedWizard(owner:string) {
  try { const value=JSON.parse(sessionStorage.getItem('wizard-state')||'null');return value?.owner===owner&&!!value.draft; }
  catch { return false; }
}

export default function App() {
  const [loginOpen, setLoginOpen] = useState(false);
  const [initialView, setInitialView] = useState<MainScreen>('catalog');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [rooms, setRooms] = useState<CatalogRoom[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [plan, setPlan] = useState<Record<number, number>>(savedPlan);
  useEffect(()=>{try { sessionStorage.setItem(PLAN_KEY,JSON.stringify(plan)); } catch { /* Continue with the current in-memory plan. */ }},[plan]);

  useEffect(() => {
    let active = true;
    setChecking(true);
    setSessionError('');
    currentSession().then(session => {
      if (!active) return;
      if (session) {
        setCurrentUser(session.user);
        setInitialView(session.user.role === 'student' ? (hasSavedWizard(session.user.id)&&Object.keys(plan).length?'loan-form':'home') : 'dashboard');
        setLoginOpen(false);
      } else {
        setCurrentUser(null);
        // Refreshing the public site always starts at the item catalog. Saved cart
        // and wizard data remain in session storage and can be resumed explicitly.
        setInitialView('catalog');
        setLoginOpen(false);
      }
    }).catch(() => {
      if (!active) return;
      setSessionError('Sesi belum dapat diverifikasi. Periksa koneksi backend lalu coba lagi. Cookie sesi tidak dihapus.');
      setCurrentUser(null);
      setInitialView('catalog');
      setLoginOpen(false);
    }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [sessionAttempt]);

  useEffect(() => {
    let active = true;
    let loaded=false;
    let timer=0;
    let current:AbortController|undefined;
    setCatalogLoading(true);
    setCatalogError('');
    const refresh=async()=>{
      if(!active)return;
      if(document.visibilityState==='hidden'){
        timer=window.setTimeout(refresh,10_000);
        return;
      }
      current?.abort();
      const controller=new AbortController();
      current=controller;
      try {
        const data=await getCatalog(controller.signal);
        if(active&&!controller.signal.aborted){setItems(data.barang);setRooms(data.ruangan);setCatalogError('');}
      } catch(error) {
        if(active&&!controller.signal.aborted&&!loaded)setCatalogError(error instanceof Error?error.message:'Katalog gagal dimuat.');
      } finally {
        if(active&&!controller.signal.aborted){loaded=true;setCatalogLoading(false);timer=window.setTimeout(refresh,10_000);}
      }
    };
    const onVisibility=()=>{
      if(document.visibilityState==='visible'){
        window.clearTimeout(timer);
        void refresh();
      }
    };
    void refresh();
    document.addEventListener('visibilitychange',onVisibility);
    return () => { active = false;window.clearTimeout(timer);current?.abort();document.removeEventListener('visibilitychange',onVisibility); };
  }, [sessionAttempt]);

  const updatePlan = (id: number, quantity: number) => {
    setPlan(previous => changePlan(previous, items, id, quantity));
  };

  const catalogProps = { items, loading: catalogLoading, error: catalogError, plan, onPlanChange: updatePlan };

  const handleLogin = (user: User) => {
    // Login baru tetap menuju landing per role; hanya refresh sesi memulihkan deep link.
    window.history.replaceState(null,'',window.location.pathname+window.location.search);
    setSessionError('');
    setCurrentUser(user);
    setInitialView(user.role === 'student' ? 'home' : 'dashboard');
    setLoginOpen(false);
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      window.history.replaceState(null,'',window.location.pathname+window.location.search);
      setCurrentUser(null);
      setPlan({});
      try { sessionStorage.removeItem('wizard-state'); sessionStorage.removeItem(PLAN_KEY); } catch { /* Local storage access is optional. */ }
      setSessionError('');
      setInitialView('catalog');
      setLoginOpen(false);
    } catch {
      toast.error('Logout gagal; sesi belum dihapus. Coba lagi.');
    } finally {
      setLoggingOut(false);
    }
  };

  if (checking) return <p role="status" className="p-8">Memeriksa sesi...</p>;
  return (
    <LanguageProvider>
      <>
      <Toaster position="top-center" richColors />
      {sessionError && <div className="p-4 bg-red-50 text-red-800"><p role="alert">{sessionError}</p><button type="button" onClick={() => { setChecking(true); setSessionAttempt(value => value + 1); }} className="mt-2 font-semibold underline focus-visible:outline-2">Coba periksa sesi lagi</button></div>}
      {loggingOut && <p role="status" className="p-3 text-sm text-slate-700">Mengakhiri sesi...</p>}
      <MainApp key={currentUser?.id ?? 'public'} user={currentUser} onLogout={handleLogout} catalog={catalogProps}
        rooms={rooms} initialView={initialView} onLogin={() => setLoginOpen(true)}
        onSubmitted={submitted => setPlan(previous => removeSubmittedPlan(previous, submitted))} />
      {!currentUser && <StaffLoginDialog open={loginOpen} onOpenChange={setLoginOpen} onLogin={handleLogin} />}
      </>
    </LanguageProvider>
  );
}
