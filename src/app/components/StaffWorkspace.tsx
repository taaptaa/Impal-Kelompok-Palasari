import { Boxes, Building2, CalendarDays, ClipboardCheck, ClipboardList, Handshake, LogOut, PackageSearch, RotateCcw, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import type { User } from '../types';
import type { AdminScreen, WarehouseScreen } from '../navigation';
import { StaffNotificationCenter } from './StaffNotificationCenter';
import telkomLogo from '../../assets/623803f2801f48df421c6a73b102830c97d7f2c1.png';

type StaffScreen = 'dashboard' | 'profile' | AdminScreen | WarehouseScreen;
export function StaffWorkspace({ user, screen, onNavigate, onLogout, children }: {
  user: User;
  screen: StaffScreen;
  onNavigate: (screen: StaffScreen) => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  const admin = user.role === 'admin';
  const role = admin ? 'Admin' : 'Petugas Gudang';
  const adminLinks = [
    { screen: 'admin-item-requests', label: 'Pengajuan Barang', icon: ClipboardList },
    { screen: 'admin-room-requests', label: 'Pengajuan Ruangan', icon: Building2 },
    { screen: 'admin-inventory', label: 'Inventaris', icon: PackageSearch },
    { screen: 'profile', label: 'Akun', icon: UserRound },
  ] as const;
  const warehouseGroups = [
    {label:'Barang',links:[
      {screen:'dashboard',label:'Dashboard Barang',icon:Boxes},
      {screen:'warehouse-prepare',label:'Daftar Pengambilan',icon:ClipboardCheck},
      {screen:'warehouse-handoff',label:'Serah Terima Barang',icon:Handshake},
      {screen:'warehouse-returns',label:'Pengembalian',icon:RotateCcw},
      {screen:'warehouse-inventory',label:'Inventaris',icon:PackageSearch},
    ]},
    {label:'Ruangan',links:[
      {screen:'warehouse-room-dashboard',label:'Dashboard Ruangan',icon:Building2},
      {screen:'warehouse-room-requests',label:'Pengajuan Ruangan',icon:ClipboardList},
      {screen:'warehouse-room-schedule',label:'Jadwal Ruangan',icon:CalendarDays},
      {screen:'warehouse-room-handover',label:'Serah Terima Ruangan',icon:Handshake},
    ]},
    {label:'Akun',links:[{screen:'profile',label:'Akun',icon:UserRound}]},
  ] as const;

  return <div className="sl-staff-workspace" data-workspace={user.role}>
    <header className="sl-staff-rail">
      <div className="sl-staff-brand">
        <span className="sl-staff-brand"><span className="sl-telkom-icon-crop"><img src={telkomLogo} alt="" /></span><strong>SmartLend</strong></span>
      </div>
      <nav className="sl-admin-tabs sl-staff-tabs" aria-label={'Navigasi ' + role}>
        {admin ? adminLinks.map(({ screen: target, label, icon: Icon }) => (
          <button key={target} type="button" data-nav={target} aria-current={screen === target ? 'page' : undefined} onClick={() => onNavigate(target)}>
            <Icon size={17} aria-hidden="true" />{label}
          </button>
        )) : warehouseGroups.map(group=><section className="sl-staff-nav-group" aria-label={group.label} key={group.label}>
          <h2>{group.label}</h2>
          {group.links.map(({screen:target,label,icon:Icon})=><button key={target} type="button" data-nav={target} aria-current={screen===target?'page':undefined} onClick={()=>onNavigate(target)}>
            <Icon size={17} aria-hidden="true" />{label}
          </button>)}
        </section>)}
      </nav>
      <div className="sl-staff-account-menu">
        <StaffNotificationCenter user={user} onNavigate={onNavigate} />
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
