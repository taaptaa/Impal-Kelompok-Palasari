import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLenis } from 'lenis/react';
import type { User } from '../types';
import { CatalogScreen, type CatalogScreenProps } from './CatalogScreen';
import { AdminDashboardContainer } from '../integrations/AdminDashboardContainer';
import { ScheduleContainer } from '../integrations/ScheduleContainer';
import { ReadOnlyWarehouseDashboard } from './WarehouseDashboard';
import { HomeScreen } from './HomeScreen';
import { ProfileScreen } from './ProfileScreen';
import { RoomCatalogScreen } from './RoomCatalogScreen';
import { Navbar } from '../components/Navbar';
import { StaffWorkspace } from '../components/StaffWorkspace';
import { BottomNav } from '../components/BottomNav';
import { SiteFooter } from '../components/SiteFooter';
import type { CatalogRoom, LoanInput, SavedLoan } from '../api';
import { isAdminScreen, isPublicScreen, isWarehouseScreen, warehouseStages, type MainScreen } from '../navigation';
import { LoanFormScreen, emptyLoanDraft } from './LoanFormScreen';
import { MyLoansScreen } from './MyLoansScreen';
import { ImageCreditsScreen } from './ImageCreditsScreen';
import { PublicLoanTracking } from '../components/PublicLoanTracking';
import { ItemBorrowerTypeDialog, type ItemBorrowerType } from '../components/ItemBorrowerTypeDialog';
import { emptyFormDetails } from '../loan-form-validation.mjs';

interface MainAppProps {
  user: User | null;
  onLogout: () => void;
  catalog: Omit<CatalogScreenProps, 'onBack'>;
  rooms: CatalogRoom[];
  initialView: MainScreen;
  onLogin: () => void;
  onSubmitted: (items: LoanInput['items']) => void;
}

const readTrackingToken=()=>/^#pengajuan\/([A-Za-z0-9_-]{43})$/.exec(window.location.hash)?.[1];

export function MainApp({ user, onLogout, catalog, rooms, initialView, onLogin, onSubmitted }: MainAppProps) {
  const lenis = useLenis();
  const initialLoanId = /^#loans\/(\d+)$/.exec(window.location.hash)?.[1];
  const [screen, setScreen] = useState<MainScreen>(() => user?.role === 'admin'
    ? isAdminScreen(initialView) ? initialView : initialView === 'profile' ? 'profile' : 'admin-item-requests'
    : user?.role==='student' && /^#loans(?:\/\d+)?$/.test(window.location.hash) ? 'loans' : user || isPublicScreen(initialView) ? initialView : 'catalog');
  const smoothNavigation = useRef(false);
  const [selectedLoanId,setSelectedLoanId] = useState<number|null>(initialLoanId?Number(initialLoanId):null);
  const [confirmation,setConfirmation] = useState<SavedLoan|null>(null);
  const [trackingToken,setTrackingToken] = useState(readTrackingToken);
  const [loanDraft,setLoanDraft] = useState(emptyLoanDraft);
  const [checkoutStarted,setCheckoutStarted] = useState(false);
  const [borrowerPickerOpen,setBorrowerPickerOpen] = useState(false);
  const borrowerPickerReturnFocus = useRef<HTMLButtonElement | null>(null);
  useEffect(()=>{
    if (user) return;
    const sync=()=>setTrackingToken(readTrackingToken());
    sync();
    window.addEventListener('hashchange',sync);
    return()=>window.removeEventListener('hashchange',sync);
  },[user]);
  useEffect(()=>{
    const syncLoanLink = () => {
      if(user?.role!=='student')return;
      const match=/^#loans(?:\/(\d+))?$/.exec(window.location.hash);
      if(!match)return;
      setSelectedLoanId(match[1]?Number(match[1]):null);setConfirmation(null);setScreen('loans');
    };
    window.addEventListener('hashchange',syncLoanLink);
    return()=>window.removeEventListener('hashchange',syncLoanLink);
  },[user?.role]);
  const [search, setSearch] = useState('');
  const staff = user?.role === 'admin' || user?.role === 'warehouse' ? user : null;
  const planCount = catalog.items.filter(item => catalog.plan[item.id_barang] > 0).length;
  const planEmpty = !catalog.loading && !catalog.error && planCount === 0;
  const publicCheckout = !user && screen === 'plan' && planCount > 0 && checkoutStarted;
  const scrollToTop = () => {
    lenis?.reset();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  useLayoutEffect(() => {
    if (planEmpty && (screen === 'plan' || (screen === 'loan-form' && !loanDraft.attempt))) {
      smoothNavigation.current = false;
      lenis?.reset();
      window.scrollTo({ top: 0, behavior: 'instant' });
      setCheckoutStarted(false);
      setScreen('catalog');
      return;
    }
    if (!smoothNavigation.current) return;
    smoothNavigation.current = false;
    lenis?.scrollTo(0, { duration: .46 });
  }, [screen, lenis, planEmpty, loanDraft.attempt]);
  const navigate = (requested: MainScreen, smooth = false) => {
     const next = requested === 'plan' && planEmpty ? 'catalog' : requested;
     if (isAdminScreen(next) && staff?.role !== 'admin') return;
     if (isWarehouseScreen(next) && staff?.role!=='warehouse') return;
     if (staff && next !== 'dashboard' && next !== 'profile' && !isAdminScreen(next) && !isWarehouseScreen(next)) return;
     if (!user && !isPublicScreen(next)) { onLogin(); return; }
     if (next === 'loans' && user?.role !== 'student') return;
     setCheckoutStarted(false);
     setBorrowerPickerOpen(false);
     if(next==='loans'){setSelectedLoanId(null);setConfirmation(null);}
     window.history.replaceState(null,'',window.location.pathname+window.location.search+(next==='loans'?'#loans':''));
    if (smooth && lenis) {
      lenis.reset();
      if (next === screen) lenis.scrollTo(0, { duration: .46 });
      else smoothNavigation.current = true;
    } else {
      smoothNavigation.current = false;
      scrollToTop();
    }
    setScreen(next);
  };
  const selectLoan = (id:number|null) => {
    setSelectedLoanId(id);setConfirmation(null);
    window.history.replaceState(null,'',window.location.pathname+window.location.search+(id===null?'#loans':`#loans/${id}`));
    scrollToTop();
  };
  if (staff) return <StaffWorkspace user={staff} screen={screen==='profile'||isAdminScreen(screen)||isWarehouseScreen(screen)?screen:'dashboard'} onNavigate={navigate} onLogout={onLogout}>
    {staff.role === 'admin' ? <AdminDashboardContainer screen={isAdminScreen(screen)?screen:'admin-item-requests'} /> : <ReadOnlyWarehouseDashboard stage={isWarehouseScreen(screen)?warehouseStages[screen]:'dashboard'} onNavigate={navigate} />}
  </StaffWorkspace>;

  return <div className="min-h-screen bg-[#F8F7F5] pb-24 lg:pb-0">
    <Navbar user={user} onLogout={onLogout} onLogin={onLogin} currentScreen={screen} onNavigate={next => navigate(next, true)} planCount={planCount} />
    <main id="main-content">
      {!user && trackingToken && <PublicLoanTracking key={trackingToken} token={trackingToken} onClose={()=>{
        setTrackingToken(undefined);
        setConfirmation(null);
        if (window.location.hash.startsWith('#pengajuan/')) window.history.replaceState(null,'',window.location.pathname+window.location.search);
      }} />}
      {!user && confirmation && !trackingToken && <div className="sl-shell py-4">
        <section role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
          <p className="font-semibold">Pengajuan {confirmation.number} sudah diterima.</p>
          <p className="text-sm">Status Menunggu. Admin dapat membaca pengajuan ini di dashboard.</p>
          <button type="button" onClick={() => setConfirmation(null)} className="min-h-11 font-semibold underline">Tutup konfirmasi</button>
        </section>
      </div>}
      {screen === 'home' && user && <HomeScreen user={user} items={[]} userLoans={[]} onNavigate={navigate}
        liveCatalog={{ items: catalog.items, roomCount: rooms.length, planCount, loading: catalog.loading, error: catalog.error }}
        onSearch={value => { setSearch(value); navigate('catalog'); }} />}
      {(screen === 'catalog' || (screen === 'plan' && !publicCheckout)) && <CatalogScreen {...catalog} accessMode={user ? 'authenticated' : 'public'} searchQuery={search} onSearchChange={setSearch} focusPlan={screen === 'plan'} applyTriggerRef={borrowerPickerReturnFocus}
        onSchedule={()=>navigate('schedule')}
        onBrowse={()=>{setSearch('');navigate('catalog');document.getElementById('catalog-search')?.focus();}}
        onApply={() => setBorrowerPickerOpen(true)}
        onBack={() => navigate(screen === 'plan' || !user ? 'catalog' : 'home')} />}
      {(screen === 'loan-form' || publicCheckout) && <LoanFormScreen user={user} items={catalog.items} plan={catalog.plan} draft={loanDraft} onDraftChange={setLoanDraft} onBack={()=>navigate(user ? 'plan' : 'catalog')} onBrowse={()=>navigate('catalog')} onRooms={()=>{setLoanDraft(emptyLoanDraft());try{sessionStorage.removeItem('wizard-state');}catch{/* Storage is optional. */}navigate('rooms');}} onPlanChange={catalog.onPlanChange}
        onSuccess={(loan, input) => {
          onSubmitted(input.items);
          setLoanDraft(emptyLoanDraft());
          setCheckoutStarted(false);
          if (!user) {
            setConfirmation(null);
            setTrackingToken(undefined);
            navigate('catalog');
            return;
          }
          setConfirmation(loan);
          setSelectedLoanId(loan.id);
          setScreen('loans');
          window.history.replaceState(null, '', `#loans/${loan.id}`);
          scrollToTop();
        }} />}
      {screen==='loans'&&user?.role==='student'&&<MyLoansScreen selectedId={selectedLoanId} onSelect={selectLoan} onBack={()=>navigate('catalog')} confirmation={confirmation} />}
      {screen === 'rooms' && <RoomCatalogScreen rooms={rooms} loading={catalog.loading} error={catalog.error} />}
      {screen === 'profile' && user && <ProfileScreen user={user} onLogout={onLogout} onLogin={onLogin} sessionOnly />}
      {screen === 'schedule' && <section className="sl-catalog-page">
        <header className="sl-shell sl-page-title">
          <button type="button" onClick={() => navigate('catalog')} className="sl-page-back">Kembali ke Katalog</button>
          <h1>Jadwal Peminjaman</h1>
        </header>
        <div className="sl-shell sl-catalog-content">
          <ScheduleContainer items={catalog.items} loading={catalog.loading} error={catalog.error} />
        </div>
      </section>}
      {screen === 'dashboard' && <p role="alert" className="p-6">Akses dashboard internal memerlukan akun Admin atau Petugas yang terverifikasi.</p>}
      {screen==='credits'&&<ImageCreditsScreen onBack={()=>navigate('catalog')} />}
    </main>
    <ItemBorrowerTypeDialog
      open={borrowerPickerOpen}
      onOpenChange={setBorrowerPickerOpen}
      returnFocusRef={borrowerPickerReturnFocus}
      onContinue={(type: ItemBorrowerType) => {
        try { sessionStorage.removeItem('wizard-state'); } catch { /* Storage is optional. */ }
        setLoanDraft(previous => {
          const previousBorrower = previous.borrower ?? { name: '', email: '' };
          const changedType = !!previousBorrower.type && previousBorrower.type !== type;
          return {
            ...previous,
            borrower: { ...previousBorrower, type },
            borrowerTypeChanged: changedType,
            ...(changedType ? {
              details: { ...(previous.details ?? emptyFormDetails()), borrowerIdentifier: '', unit: '' },
              documents: { ...previous.documents, identity: undefined },
            } : {}),
          };
        });
        setBorrowerPickerOpen(false);
        if (user) navigate('loan-form');
        else { setCheckoutStarted(true); setScreen('plan'); }
      }}
      onRooms={() => {
        setBorrowerPickerOpen(false);
        setLoanDraft(emptyLoanDraft());
        try { sessionStorage.removeItem('wizard-state'); } catch { /* Storage is optional. */ }
        navigate('rooms');
      }}
    />
    <SiteFooter onNavigate={navigate} showLoans={user?.role === 'student'} />
    <BottomNav currentScreen={screen} onNavigate={navigate} publicOnly={!user} showLoans={user?.role==='student'} planCount={planCount} />
  </div>;
}
