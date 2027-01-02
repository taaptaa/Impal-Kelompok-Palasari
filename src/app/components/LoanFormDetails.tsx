import type { ReactNode } from 'react';
import type { SavedFormDetails } from '../api';
import { ITEM_LOAN_CONSENT_TEXT, ROOM_ACKNOWLEDGEMENT_TEXT } from '../loan-form-validation.mjs';
import { campusTime } from './LoanSummary';

export function LoanFormDetails({details,phoneAction,room,borrowerType}: {details?:SavedFormDetails;phoneAction?:ReactNode;room?:boolean;borrowerType?:'student'|'staff'}) {
  if(!details)return null;
  return <section aria-label="Informasi kegiatan dan kontak" className="sl-admin-detail-card sl-admin-detail-form-info">
    <header className="sl-admin-detail-card-heading">
      <h3>Informasi kegiatan dan kontak</h3>
      <span>Data dari peminjam</span>
    </header>
    <dl className="sl-admin-detail-data-grid">{[
      ['Nama kegiatan',details.activityName],['Lokasi kegiatan',details.activityLocation],['Deskripsi kegiatan',details.activityDescription||'Tidak diisi'],
      ['Nomor telepon',details.phone],[borrowerType==='staff'?'NIP / ID Pegawai':borrowerType==='student'?'NIM':'NIM / ID peminjam',details.borrowerIdentifier||'Tidak diisi'],[borrowerType==='staff'?'Unit kerja / fakultas':borrowerType==='student'?'Program studi':'Program studi / unit',details.unit||'Tidak diisi'],
    ].map(([label,value])=><div key={label} className={label==='Deskripsi kegiatan'?'sl-admin-detail-field sl-admin-detail-field-wide':'sl-admin-detail-field'}>
      <dt>{label}</dt>
      <dd className="whitespace-pre-wrap">{value}</dd>
      {label==='Nomor telepon'&&phoneAction&&<dd className="sl-admin-detail-contact-action">{phoneAction}</dd>}
    </div>)}</dl>
    <div className="sl-admin-detail-notes">
      <p>{room ? ROOM_ACKNOWLEDGEMENT_TEXT : ITEM_LOAN_CONSENT_TEXT}</p>
      <p>Konfirmasi {details.acknowledgement.version} · {campusTime(details.acknowledgedAt)}. Ini catatan informatif, bukan persetujuan legal atau keputusan Admin.</p>
    </div>
    <p className="sl-admin-detail-disclosure">Kontak, ID, dan unit adalah data isian peminjam dan belum diverifikasi sebagai identitas institusional.</p>
  </section>;
}
