import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ChevronRight, Package, ShieldCheck, X } from 'lucide-react';
import { getPublicIntakeOptions, login, type DemoStaffAccount } from '../api';
import { legacyDemoStaff } from '../data/demo-staff.mjs';
import type { User } from '../types';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';

const roles = [
  { id: 'admin', label: 'Admin', description: 'Lihat pengajuan dan statistik', icon: ShieldCheck },
  { id: 'warehouse', label: 'Petugas Gudang', description: 'Buka dashboard logistik', icon: Package },
] as const;
type StaffRole = typeof roles[number];

interface StaffLoginDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLogin: (user: User) => void;
}

export function StaffLoginDialog({ open, onOpenChange, onLogin }: StaffLoginDialogProps) {
  const [role, setRole] = useState<StaffRole | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordStep, setPasswordStep] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoStaffAccount[]>([]);
  const requestPending = useRef(false);
  const firstRole = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open && !role) firstRole.current?.focus({ preventScroll: true });
  }, [open, role]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    getPublicIntakeOptions(controller.signal).then(options => {
      if (!controller.signal.aborted) {
        setDemoAccounts(options.enabled?(options.staffAccounts??legacyDemoStaff) as DemoStaffAccount[]:[]);
      }
    }).catch(() => {});
    return () => controller.abort();
  }, [open]);

  function reset() {
    setRole(null);
    setEmail('');
    setPassword('');
    setPasswordStep(false);
    setError('');
    setDemoAccounts([]);
  }

  function close() {
    if (requestPending.current) return;
    onOpenChange(false);
  }

  function back() {
    if (passwordStep) {
      setPasswordStep(false);
      setPassword('');
      setError('');
    } else {
      reset();
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!role || requestPending.current) return;
    const demoAccount=demoAccounts.find(account=>account.email===email.trim().toLowerCase());
    if(demoAccount&&demoAccount.role!==role.id) {
      setPasswordStep(false);
      setPassword('');
      setError(`Email ini untuk ${demoAccount.label}. Gunakan email untuk ${role.label}.`);
      return;
    }
    if (!passwordStep) {
      setPasswordStep(true);
      return;
    }
    if (!password.trim()) {
      setError('Masukkan kata sandi.');
      return;
    }
    requestPending.current = true;
    setBusy(true);
    setError('');
    try {
      onLogin(await login(email.trim(), password, role.id));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Server tidak dapat dihubungi.');
    } finally {
      requestPending.current = false;
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={next => { if (!next) close(); }}>
      <DialogContent
        showCloseButton={false}
        className="sl-staff-dialog"
        onCloseAutoFocus={event => {
          event.preventDefault();
          reset();
          document.getElementById('staff-login-trigger')?.focus({ preventScroll: true });
        }}
      >
        <button type="button" className="sl-staff-close" aria-label="Tutup login pengelola" onClick={close} disabled={busy}>
          <X size={19} aria-hidden="true" />
        </button>
        <DialogHeader className="sl-staff-dialog-heading">
          <DialogTitle>{role ? `Masuk sebagai ${role.label}` : 'Masuk Sebagai'}</DialogTitle>
          <DialogDescription>{role && passwordStep ? email.trim() : 'Gunakan akun pengelola SmartLend.'}</DialogDescription>
        </DialogHeader>
        {role ? (
          <form className="sl-staff-form" onSubmit={submit} aria-busy={busy}>
            {passwordStep ? (
              <div>
                <label htmlFor="staff-password">Kata sandi</label>
                <input autoFocus id="staff-password" type="password" autoComplete="current-password" required
                  value={password} onChange={event => setPassword(event.target.value)} disabled={busy}
                  aria-invalid={!!error} aria-describedby={error ? 'staff-login-error' : undefined} />
                {error && <p id="staff-login-error" role="alert">{error}</p>}
              </div>
            ) : (
              <div>
                <label htmlFor="staff-email">Email</label>
                <input autoFocus id="staff-email" type="email" autoComplete="username" required
                  value={email} onChange={event => {setEmail(event.target.value);setError('');}}
                  aria-invalid={!!error} aria-describedby={error ? 'staff-login-error' : undefined} />
                {error && <p id="staff-login-error" role="alert">{error}</p>}
              </div>
            )}
            <div className="sl-staff-dialog-actions">
              <button type="button" onClick={back} disabled={busy}><ArrowLeft size={16} aria-hidden="true" /> Kembali</button>
              <button type="submit" className="sl-staff-submit" disabled={busy}>
                {busy ? 'Memeriksa…' : passwordStep ? 'Masuk' : 'Lanjutkan'}
              </button>
            </div>
          </form>
        ) : (
          <div className="sl-staff-roles">
            {roles.map(option => (
              <button key={option.id} ref={option.id === 'admin' ? firstRole : undefined} type="button" onClick={() => setRole(option)}>
                <span className="sl-staff-role-icon"><option.icon size={21} aria-hidden="true" /></span>
                <div className="sl-staff-role-title"><h3>{option.label}</h3><span>{option.description}</span></div>
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        {demoAccounts.length>0 && <details className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
          <summary className="cursor-pointer py-2 font-semibold">Akun Demo</summary>
          <dl className="grid gap-3 pb-2">
            {demoAccounts.filter(account=>!role||account.role===role.id).map(({ role: demoRole, label, email, password }) => (
              <div key={demoRole}>
                <dt className="font-semibold">{label}</dt>
                <dd className="break-all">{email}</dd>
                <dd>Kata sandi <code>{password}</code></dd>
                {role&&<dd><button type="button" className="min-h-11 font-semibold underline underline-offset-2" disabled={busy} onClick={()=>{
                  setEmail(email);setPassword(password);setError('');setPasswordStep(true);
                }}>Gunakan akun demo {label}</button></dd>}
              </div>
            ))}
          </dl>
        </details>}
      </DialogContent>
    </Dialog>
  );
}
