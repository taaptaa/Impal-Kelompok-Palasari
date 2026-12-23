import { Boxes, ClipboardCheck, ClipboardList, Handshake, LogOut, RotateCcw, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import type { User } from '../types';
import type { WarehouseScreen } from '../navigation';
import telkomLogo from '../../assets/623803f2801f48df421c6a73b102830c97d7f2c1.png';

type StaffScreen = 'dashboard' | 'profile' | WarehouseScreen;
export function StaffWorkspace({ user, screen, onNavigate, onLogout, children }: {
  user: User;
  screen: StaffScreen;
  onNavigate: (screen: StaffScreen) => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  const admin = user.role === 'admin';
  const role = admin ? 'Admin' : 'Petugas Gudang';
  const warehouseLinks = [
    {screen:'warehouse-prepare',label:'Daftar Pengambilan',icon:ClipboardCheck},
    {screen:'warehouse-handoff',label:'Serah Terima',icon:Handshake},
    {screen:'warehouse-returns',label:'Pengembalian',icon:RotateCcw},
  ] as const;
  const links = [
    { screen: 'dashboard', label: admin ? 'Pengajuan' : 'Dashboard Logistik', icon: admin ? ClipboardList : Boxes },
    ...(admin?[]:warehouseLinks),
    { screen: 'profile', label: 'Akun', icon: UserRound },
  ] as const;

  return <div className="sl-staff-workspace" data-workspace={user.role}>
    <header className="sl-staff-rail">
      <div className="sl-staff-brand">
        <div><span className="sl-staff-brand"><span className="sl-telkom-icon-crop"><img src={telkomLogo} alt="" /></span><strong>SmartLend</strong></span><small>Telkom University · {role}</small></div>
      </div>
      <nav className="sl-admin-tabs sl-staff-tabs" aria-label={'Navigasi ' + role}>
        {links.map(({ screen: target, label, icon: Icon }) => (
          <button key={target} type="button" data-nav={target} aria-current={screen === target ? 'page' : undefined} onClick={() => onNavigate(target)}>
            <Icon size={17} aria-hidden="true" />{label}
          </button>
        ))}
      </nav>
      <div className="sl-staff-account-menu">
        <span>{user.name}</span>
        <button type="button" aria-label="Logout" onClick={onLogout}><LogOut size={16} aria-hidden="true" /> Keluar</button>
      </div>
    </header>
    <main id="main-content" className="sl-staff-main">
      {screen === 'profile' ? <div className="sl-admin-shell sl-admin-dashboard">
        <header className="sl-admin-heading"><div><h1>Akun</h1></div></header>
        <dl className="sl-staff-account-card">
          <div><dt>Nama</dt><dd>{user.name}</dd></div>
          <div><dt>Email</dt><dd>{user.email}</dd></div>
          <div><dt>Peran</dt><dd>{role}</dd></div>
        </dl>
      </div> : children}
    </main>
  </div>;
}
