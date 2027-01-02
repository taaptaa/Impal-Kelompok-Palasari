import { useEffect, useRef, useState } from 'react';
import { Bell, Clock3 } from 'lucide-react';
import { toast } from 'sonner';
import { getStaffNotifications, markStaffNotificationRead, type StaffNotification } from '../api';
import { campusTime } from './LoanSummary';
import type { User } from '../types';
import type { AdminScreen, WarehouseScreen } from '../navigation';

type StaffNavigationScreen = AdminScreen | WarehouseScreen | 'dashboard' | 'profile';
export function StaffNotificationCenter({ user, onNavigate }: { user: User; onNavigate: (screen: StaffNavigationScreen) => void }) {
  const [notifications, setNotifications] = useState<StaffNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const seenIds = useRef<Set<number> | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const unread = notifications.filter(notification => !notification.read).length;

  useEffect(() => {
    let active = true;
    let current: AbortController | undefined;
    const refresh = async () => {
      if (!active || document.visibilityState === 'hidden') return;
      current?.abort();
      const controller = new AbortController();
      current = controller;
      try {
        const latest = await getStaffNotifications(controller.signal);
        if (!active || controller.signal.aborted) return;
        if (seenIds.current) {
          for (const notification of latest) {
            if (!notification.read && !seenIds.current.has(notification.id)) {
              toast.info(`${notification.title} · ${notification.number}`, { description: notification.message });
            }
          }
        }
        seenIds.current = new Set(latest.map(notification => notification.id));
        setNotifications(latest);
        setError('');
      } catch (failure) {
        if (active && !controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Notifikasi gagal dimuat.');
      }
    };
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 10_000);
    const onVisibility = () => { if (document.visibilityState === 'visible') void refresh(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      current?.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [user.id]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const selectNotification = async (notification: StaffNotification) => {
    setOpen(false);
    if (!notification.read) {
      try {
        await markStaffNotificationRead(notification.id);
        setNotifications(current => current.map(value => value.id === notification.id ? { ...value, read: true } : value));
      } catch (failure) {
        toast.error(failure instanceof Error ? failure.message : 'Notifikasi belum dapat ditandai dibaca.');
      }
    }
    onNavigate(user.role === 'admin' ? 'admin-item-requests' : 'warehouse-prepare');
  };

  return <div className="sl-staff-notification-center" ref={root}>
    <button
      ref={trigger}
      type="button"
      className="sl-staff-notification-trigger"
      aria-label={`Notifikasi, ${unread} belum dibaca`}
      aria-expanded={open}
      aria-controls="staff-notification-list"
      onClick={() => setOpen(value => !value)}
    >
      <Bell size={17} aria-hidden="true" />
      <span>Notifikasi</span>
      {unread > 0 && <span className="sl-staff-notification-count" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
    </button>
    {open && <section className="sl-staff-notification-popover" id="staff-notification-list" aria-label="Notifikasi pengelola">
      <header><div><h2>Notifikasi</h2><p>{unread ? `${unread} belum dibaca` : 'Semua sudah dibaca'}</p></div></header>
      {error && <p className="sl-staff-notification-error" role="alert">{error}</p>}
      {!error && notifications.length === 0 && <p className="sl-staff-notification-empty">Belum ada notifikasi pengajuan barang.</p>}
      {notifications.length > 0 && <ul>
        {notifications.map(notification => <li key={notification.id}>
          <button type="button" className={!notification.read ? 'is-unread' : ''} onClick={() => void selectNotification(notification)}>
            <span className="sl-staff-notification-item-top"><strong>{notification.title}</strong>{!notification.read && <span className="sl-staff-notification-dot" aria-label="Belum dibaca" />}</span>
            <span>{notification.message}</span>
            <span className="sl-staff-notification-meta"><span>{notification.number}</span><span><Clock3 size={12} aria-hidden="true" />{campusTime(notification.createdAt)}</span></span>
          </button>
        </li>)}
      </ul>}
    </section>}
  </div>;
}
