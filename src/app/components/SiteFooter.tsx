import telkomMark from '../../assets/623803f2801f48df421c6a73b102830c97d7f2c1.png';
import { Instagram, Linkedin, Youtube } from 'lucide-react';
import type { MainScreen } from '../navigation';
import { useLanguage } from '../i18n/LanguageProvider';

interface SiteFooterProps {
  onNavigate: (screen: MainScreen) => void;
  showLoans: boolean;
}

export function SiteFooter({ onNavigate, showLoans }: SiteFooterProps) {
  const { tr, t } = useLanguage();
  return (
    <footer className="sl-site-footer">
      <div className="sl-shell sl-footer-grid">
        <div className="sl-footer-brand">
          <div>
            <span className="sl-footer-logo sl-footer-telkom-mark"><img src={telkomMark} alt="Logo Telkom University" /></span>
            <strong>SmartLend</strong>
          </div>
          <address>Jl. Telekomunikasi No. 1<br />Terusan Buah Batu, Bandung 40257</address>
          <p>{tr('Temukan perlengkapan kampus dan ajukan peminjaman ruangan dengan alur yang jelas.', 'Find campus equipment and request rooms in a clear, simple flow.')}</p>
        </div>
        <nav aria-label="Navigasi footer">
          <h2>{tr('Inventaris', 'Inventory')}</h2>
          <button type="button" onClick={() => onNavigate('catalog')}>{t('catalog')}</button>
          <button type="button" onClick={() => onNavigate('rooms')}>{t('rooms')}</button>
          <button type="button" onClick={() => onNavigate('schedule')}>{t('loanSchedule')}</button>
        </nav>
        <nav aria-label="Informasi peminjaman">
          <h2>{tr('Informasi', 'Information')}</h2>
          <button type="button" onClick={() => onNavigate('plan')}>{t('cart')}</button>
          {showLoans && <button type="button" onClick={() => onNavigate('loans')}>{t('myLoans')}</button>}
          <button type="button" onClick={() => onNavigate('credits')}>{tr('Kredit Gambar', 'Image Credits')}</button>
          <p>{tr('Keranjang dan draf tersimpan sementara di tab ini.', 'Your cart and draft are temporarily saved in this tab.')}</p>
        </nav>
        <div className="sl-footer-connect">
          <h2>{tr('Terhubung', 'Connect')}</h2>
          <div className="sl-footer-social" aria-label="Media sosial Telkom University">
            <a href="https://www.instagram.com/telkomuniversity/" target="_blank" rel="noreferrer" aria-label="Instagram Telkom University"><Instagram size={22} aria-hidden="true" /></a>
            <a href="https://www.youtube.com/c/TelkomUniversityOfficial" target="_blank" rel="noreferrer" aria-label="YouTube Telkom University"><Youtube size={23} aria-hidden="true" /></a>
            <a href="https://www.linkedin.com/school/telkom-university/" target="_blank" rel="noreferrer" aria-label="LinkedIn Telkom University"><Linkedin size={21} aria-hidden="true" /></a>
          </div>
          <a className="sl-footer-campus-link" href="https://telkomuniversity.ac.id/" target="_blank" rel="noreferrer">{tr('Situs resmi Telkom University', 'Official Telkom University website')} ↗</a>
        </div>
      </div>
      <div className="sl-shell sl-footer-note">SmartLend · {tr('Sistem Peminjaman Inventaris Kampus', 'Campus Inventory Loan System')}</div>
    </footer>
  );
}
