import telkomLogo from 'figma:asset/623803f2801f48df421c6a73b102830c97d7f2c1.png';
import type { MainScreen } from '../navigation';

interface SiteFooterProps {
  onNavigate: (screen: MainScreen) => void;
  showLoans: boolean;
}

export function SiteFooter({ onNavigate, showLoans }: SiteFooterProps) {
  return (
    <footer className="sl-site-footer">
      <div className="sl-shell sl-footer-grid">
        <div className="sl-footer-brand">
          <div>
            <span className="sl-footer-logo"><img src={telkomLogo} alt="Telkom University" /></span>
            <strong>SmartLend</strong>
          </div>
          <address>Jl. Telekomunikasi No. 1<br />Terusan Buah Batu, Bandung 40257</address>
        </div>
        <nav aria-label="Navigasi footer">
          <h2>Inventaris</h2>
          <button type="button" onClick={() => onNavigate('catalog')}>Katalog Barang</button>
          <button type="button" onClick={() => onNavigate('rooms')}>Katalog Ruangan</button>
          <button type="button" onClick={() => onNavigate('schedule')}>Jadwal Peminjaman</button>
        </nav>
        <nav aria-label="Informasi peminjaman">
          <h2>Informasi</h2>
          <button type="button" onClick={() => onNavigate('plan')}>Keranjang</button>
          {showLoans && <button type="button" onClick={() => onNavigate('loans')}>Peminjaman Saya</button>}
          <button type="button" onClick={() => onNavigate('credits')}>Kredit Gambar</button>
          <p>Keranjang dan draf tersimpan sementara di tab ini.</p>
        </nav>
      </div>
      <div className="sl-shell sl-footer-note">SmartLend · Sistem Peminjaman Inventaris Kampus</div>
    </footer>
  );
}
