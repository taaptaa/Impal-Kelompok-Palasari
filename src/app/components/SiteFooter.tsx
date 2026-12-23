import telkomMark from '../../assets/623803f2801f48df421c6a73b102830c97d7f2c1.png';
import { Instagram, Linkedin, Youtube } from 'lucide-react';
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
            <span className="sl-footer-logo sl-footer-telkom-mark"><img src={telkomMark} alt="Logo Telkom University" /></span>
            <strong>SmartLend</strong>
          </div>
          <address>Jl. Telekomunikasi No. 1<br />Terusan Buah Batu, Bandung 40257</address>
          <p>Temukan perlengkapan kampus dan ajukan peminjaman ruangan dengan alur yang jelas.</p>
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
        <div className="sl-footer-connect">
          <h2>Terhubung</h2>
          <div className="sl-footer-social" aria-label="Media sosial Telkom University">
            <a href="https://www.instagram.com/telkomuniversity/" target="_blank" rel="noreferrer" aria-label="Instagram Telkom University"><Instagram size={22} aria-hidden="true" /></a>
            <a href="https://www.youtube.com/c/TelkomUniversityOfficial" target="_blank" rel="noreferrer" aria-label="YouTube Telkom University"><Youtube size={23} aria-hidden="true" /></a>
            <a href="https://www.linkedin.com/school/telkom-university/" target="_blank" rel="noreferrer" aria-label="LinkedIn Telkom University"><Linkedin size={21} aria-hidden="true" /></a>
          </div>
          <a className="sl-footer-campus-link" href="https://telkomuniversity.ac.id/" target="_blank" rel="noreferrer">Situs resmi Telkom University ↗</a>
        </div>
      </div>
      <div className="sl-shell sl-footer-note">SmartLend · Sistem Peminjaman Inventaris Kampus</div>
    </footer>
  );
}
