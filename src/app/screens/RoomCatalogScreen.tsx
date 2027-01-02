import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, Building2, ChevronLeft, ChevronRight, Info, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { getRoomRentalDemo, type CatalogRoom } from '../api';
import { campusMap, campusVenues, tuch, type RoomRequestMode, type VenueId } from '../data/campus-venues';
import { tultRequestRooms } from '../data/tult-request-rooms.mjs';
import { publicRoomRequestOptions, studentRoomRequestOptions } from '../data/public-room-request-options.mjs';
import type { CampusCameraCommand, MapSelectionId } from '../components/CampusMap3D';
import { RoomRentalDemo } from '../components/RoomRentalDemo';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { ScheduleContainer } from '../integrations/ScheduleContainer';
import { Skeleton } from '../components/ui/skeleton';
import { useLanguage } from '../i18n/LanguageProvider';
import { formatRoomTariff } from '../admin-whatsapp.mjs';
import { publicVenueTariffSummary } from '../room-rental-tariffs.mjs';

const CampusMap3D = lazy(() => import('../components/CampusMap3D'));
const campusPhotoSource = 'https://telkomuniversity.ac.id/wp-content/uploads/2024/08/Buku-Saku-Mahasiswa-Baru-2023_compressed.pdf';
const venuePhotos: Record<VenueId, { src: string; source: string; credit: string; alt: string }> = {
  tuch: { src: '/images/venues/tuch-photo.png', source: '', credit: 'TUCH · Telkom University', alt: 'Suasana wisuda di dalam Telkom University Convention Hall' },
  tult: { src: '/images/venues/tult-aula-1.png', source: '', credit: 'Foto aula TULT', alt: 'Barisan kursi auditorium merah dan meja rapat di Aula TULT Lantai 16' },
  btp: { src: '/images/venues/btp-photo.jpg', source: 'https://commons.wikimedia.org/wiki/File:Gedung_Bandung_Techno_Park_Telkom_University.jpg', credit: 'Foto: Wikimedia Commons', alt: 'Gedung Bandung Techno Park' },
  damar: { src: '/images/venues/damar-photo.png', source: '', credit: 'Gedung Damar', alt: 'Auditorium Gedung Damar dengan kursi merah' },
  gsg: { src: '/images/venues/gsg-photo-2.png', source: '', credit: 'GSG · Telkom University', alt: 'Gedung Serba Guna dan area depan kampus' },
  sport: { src: '/images/venues/sport-photo.jpg', source: campusPhotoSource, credit: 'Foto: Telkom University', alt: 'Bangunan Sport Center Telkom University' },
  studentcenter: { src: '/images/venues/studentcenter-photo.jpg', source: campusPhotoSource, credit: 'Foto: Telkom University', alt: 'Lapangan bulu tangkis dalam Student Center' },
  tennis: { src: '/images/venues/tennis-user-a.png', source: '', credit: '', alt: 'Lapangan tenis Telkom University dari sudut pertama' },
  kawalusu: { src: '/images/venues/kawalusu-photo.png', source: '', credit: 'Aula FKS · Gedung Kawalusu', alt: 'Aula FKS Lantai 5 di Gedung Kawalusu' },
  selaru: { src: '/images/venues/selaru-photo.png', source: '', credit: 'Aula FIT · Gedung Selaru', alt: 'Aula FIT Lantai 4 di Gedung Selaru' },
};
const additionalPhotos: Partial<typeof venuePhotos> = {
  tuch: { src: '/images/venues/tuch-photo-2.png', source: '', credit: 'TUCH · Telkom University', alt: 'Panggung acara di dalam Telkom University Convention Hall' },
  tult: { src: '/images/venues/tult-aula-2.png', source: '', credit: 'Foto aula TULT', alt: 'Aula TULT Lantai 16 dilihat dari sisi meja rapat' },
  btp: { src: '/images/venues/btp-photo-2.jpg', source: 'https://commons.wikimedia.org/wiki/File:Bandung_Techno_Park_Telkom_University_View.jpg', credit: 'Wikimedia Commons', alt: 'Kawasan Bandung Techno Park dari udara' },
  damar: { src: '/images/venues/damar-photo-2.jpg', source: 'https://smb.telkomuniversity.ac.id/fasilitas', credit: 'Telkom University', alt: 'Auditorium Damar dilihat dari area tempat duduk' },
  gsg: { src: '/images/venues/gsg-photo-3.png', source: '', credit: 'GSG · Telkom University', alt: 'Tampak depan Gedung Serba Guna Telkom University' },
  sport: { src: '/images/venues/sport-photo-2.jpg', source: 'https://smb.telkomuniversity.ac.id/fasilitas', credit: 'Telkom University', alt: 'Lapangan futsal di Sport Center Telkom University' },
  studentcenter: { src: '/images/venues/studentcenter-photo-2.jpg', source: 'https://smb.telkomuniversity.ac.id/fasilitas', credit: 'Telkom University', alt: 'Lapangan bulu tangkis Student Center Telkom University' },
  tennis: { src: '/images/venues/tennis-user-b.png', source: '', credit: '', alt: 'Lapangan tenis Telkom University dari sudut kedua' },
};
const thirdPhotos: Partial<typeof venuePhotos> = {
  tuch: { src: '/images/venues/tuch-photo-3.png', source: '', credit: 'TUCH · Telkom University', alt: 'Tampak luar Telkom University Convention Hall' },
  tult: { src: '/images/venues/tult-aula-3.png', source: '', credit: 'Foto aula TULT', alt: 'Meja rapat dan tempat duduk auditorium di Aula TULT Lantai 16' },
  btp: { src: '/images/venues/btp-mulmed-ged-c.png', source: '', credit: 'Ruang MULMED Ged. C · BATEK (BTP)', alt: 'Ruang MULMED Gedung C di Bandung Techno Park dengan meja kuliah dan jendela lebar' },
};
const fourthPhotos: Partial<typeof venuePhotos> = {
  btp: { src: '/images/venues/btp-mulmed-ged-a.png', source: '', credit: 'Ruang MULMED Ged. A · BATEK (BTP)', alt: 'Ruang MULMED Gedung A di Bandung Techno Park dengan kursi auditorium menghadap layar' },
};
const tultClassroomPhoto: (typeof venuePhotos)['tult'] = {
  src: '/images/venues/tult-classroom.png', source: '', credit: 'Foto ruang kelas TULT',
  alt: 'Ruang kelas TULT dengan meja kuliah, kursi hijau, dan layar presentasi',
};
const mapUnavailable = <p className="sl-map-message" role="status">Peta 3D belum dapat ditampilkan. Daftar gedung tetap tersedia.</p>;

class MapBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? mapUnavailable : this.props.children; }
}

interface Props {
  rooms: CatalogRoom[];
  loading: boolean;
  error: string;
}

interface TerrasRoom { id: number; name: string; building: string; capacity: number }

export function RoomCatalogScreen({ rooms, loading, error }: Props) {
  const { tr } = useLanguage();
  const pageHeading = useRef<HTMLHeadingElement | null>(null);
  const [terrasRooms, setTerrasRooms] = useState<TerrasRoom[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/terras-rooms', { signal: controller.signal }).then(response => response.ok ? response.json() : Promise.reject())
      .then((data: { rooms: TerrasRoom[] }) => { if (!controller.signal.aborted) setTerrasRooms(data.rooms); })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const [intake, setIntake] = useState<Awaited<ReturnType<typeof getRoomRentalDemo>> | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    getRoomRentalDemo(controller.signal).then(options => {
      if (!controller.signal.aborted) setIntake(options);
    }).catch(() => {
      if (!controller.signal.aborted) setIntake({ enabled: false, studentDocuments: false, sharedVenues: false });
    });
    return () => controller.abort();
  }, []);
  const [query, setQuery] = useState('');
  const [minimum, setMinimum] = useState('');
  const [roomId, setRoomId] = useState<number | null>(null);
  const [mode, setMode] = useState<RoomRequestMode>('public');
  const [cameraCommand, setCameraCommand] = useState<CampusCameraCommand>({ venue: 'tult', revision: 0 });
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const photoSwipeStart = useRef<{ x: number; y: number } | null>(null);
  const detailRef = useRef<HTMLDivElement | null>(null);
  const directorySelectionPending = useRef(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  useEffect(() => { pageHeading.current?.focus({ preventScroll: true }); }, []);
  const selected = campusVenues.find(venue => venue.id === cameraCommand.venue);
  const mapVenue = selected ?? tuch;
  const normalized = query.trim().toLowerCase();
  const activeRooms = rooms.filter(room => room.status_operasional === 'aktif');
  const requestRoomOptions = mode === 'student' ? studentRoomRequestOptions : publicRoomRequestOptions;
  const results = campusVenues.map(venue => {
    const publicRooms = activeRooms.filter(room => venue.publicRoomIds.includes(room.id_ruangan));
    const referenceBuilding = venue.id === 'sport' ? 'SPORT CENTER' : venue.id === 'studentcenter' ? 'STUDENT CENTER' : venue.id === 'tennis' ? 'TENNIS HALL' : '';
    const venueMatches = [venue.name, venue.abbreviation, venue.building].join(' ').toLowerCase().includes(normalized) ||
      (!!referenceBuilding && terrasRooms.some(room => room.building === referenceBuilding && room.name.toLowerCase().includes(normalized)));
    const matches = publicRooms.filter(room =>
      room.kapasitas >= Number(minimum) && (venueMatches || (room.nama_ruangan + ' ' + room.kode_ruangan).toLowerCase().includes(normalized)));
    const roomOptionCount = venue.id === 'tult'
      ? tultRequestRooms.filter(room => room.modes.includes(mode)).length
      : requestRoomOptions[venue.id as keyof typeof publicRoomRequestOptions]?.length ?? 0;
    return { venue, publicRooms, matches, roomOptionCount, publicTariff: publicVenueTariffSummary(venue.id), visible: venueMatches || matches.length > 0 };
  });
  const visibleBuildings = results.filter(result => result.visible && result.venue.modes.includes(mode));
  const activeVenueIndex = Math.max(0, visibleBuildings.findIndex(result => result.venue.id === selected?.id));
  const selectedResult = visibleBuildings.find(result => result.venue.id === selected?.id);
  const photos = selectedResult ? [
    ...(mode === 'student' && selectedResult.venue.id === 'tult' ? [tultClassroomPhoto] : []),
    venuePhotos[selectedResult.venue.id], additionalPhotos[selectedResult.venue.id], thirdPhotos[selectedResult.venue.id], fourthPhotos[selectedResult.venue.id],
  ].filter((photo): photo is (typeof venuePhotos)[VenueId] => !!photo) : [];
  const activePhoto = photos[photoIndex] ?? photos[0];
  useEffect(() => {
    setPhotoIndex(0);
    if (detailRef.current) detailRef.current.scrollTop = 0;
    if (directorySelectionPending.current) {
      directorySelectionPending.current = false;
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      detailRef.current?.scrollIntoView({ behavior, block: 'start' });
    }
  }, [selectedResult?.venue.id, mode]);
  const selectedRoom = selectedResult?.matches.find(room => room.id_ruangan === roomId);
  const facilities = selectedRoom?.fasilitas ?? activeRooms.find(room => room.id_ruangan === selected?.requestRoomId)?.fasilitas;
  const mappedTerrasBuilding = selected?.id === 'btp' ? 'BATEK (BTP)' : selected?.id === 'sport' ? 'SPORT CENTER' : selected?.id === 'studentcenter' ? 'STUDENT CENTER' : selected?.id === 'tennis' ? 'TENNIS HALL' : selected?.id === 'kawalusu' ? 'KAWALUSU' : selected?.id === 'selaru' ? 'SELARU' : selected?.abbreviation;
  const mappedTerrasRooms = terrasRooms.filter(room => selected?.id !== 'tult' && room.building === mappedTerrasBuilding &&
    (selected?.id !== 'sport' || ['Lapangan Futsal','Lapangan Basket','Lapangan Voli'].includes(room.name)) &&
    (selected?.id !== 'gsg' || (mode === 'public' ? room.name === 'Aula Besar Lt 1' : ['Aula Besar Lt 1', 'Lapangan Upacara'].includes(room.name))) &&
    (mode !== 'public' || selected?.id !== 'tult' || room.name === 'Aula TULT Lt 16'));
  const actionVenueLabel = selected?.id === 'gsg' && mode === 'public' ? tr('Auditorium GSG', 'GSG Auditorium')
    : selected?.id === 'tult' && mode === 'public' ? tr('Auditorium TULT', 'TULT Auditorium') : selected?.abbreviation ?? '';
  const actionLabel = mode === 'student'
    ? tr(`Ajukan pinjam ${selected?.abbreviation ?? ''}`.trim(), `Request ${selected?.abbreviation ?? ''} booking`.trim())
    : tr(`Ajukan sewa ${actionVenueLabel}`.trim(), `Request ${actionVenueLabel} rental`.trim());
  const isPublicTult = mode === 'public' && selectedResult?.venue.id === 'tult';
  const facilityDetail = selectedResult && activePhoto ? <>
    <section key={selectedResult.venue.id} className="sl-room-detail" ref={detailRef} aria-labelledby="room-detail-title" data-venue-detail={selectedResult.venue.id}>
      <div className="sl-room-detail-main">
        <figure className="sl-room-detail-photo"
          onTouchStart={event => { photoSwipeStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
          onTouchEnd={event => {
            if (!photoSwipeStart.current || photos.length < 2) return;
            const dx = event.changedTouches[0].clientX - photoSwipeStart.current.x;
            const dy = event.changedTouches[0].clientY - photoSwipeStart.current.y;
            photoSwipeStart.current = null;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) setPhotoIndex(index => (index + (dx < 0 ? 1 : photos.length - 1)) % photos.length);
          }}>
          <div className="sl-room-detail-photo-frame">
            <img key={activePhoto.src} src={activePhoto.src} alt={activePhoto.alt} loading="eager" />
            {photos.length > 1 && <div className="sl-room-detail-photo-controls">
              <button type="button" aria-label={tr('Foto sebelumnya', 'Previous photo')} onClick={() => setPhotoIndex(index => (index + photos.length - 1) % photos.length)}><ChevronLeft size={22} aria-hidden="true" /></button>
              <span aria-live="polite">{photoIndex + 1} {tr('dari', 'of')} {photos.length}</span>
              <button type="button" aria-label={tr('Foto berikutnya', 'Next photo')} onClick={() => setPhotoIndex(index => (index + 1) % photos.length)}><ChevronRight size={22} aria-hidden="true" /></button>
            </div>}
          </div>
        </figure>
        <div className="sl-room-detail-info">
          <span className="sl-room-detail-kicker">{tr('Detail fasilitas', 'Facility details')}</span>
          <h2 id="room-detail-title">{selectedResult.venue.name}</h2>
          <p className="sl-room-detail-location">{selectedResult.venue.building} · Telkom University</p>
          <dl className="sl-room-facts">
            <div><dt>{tr('Jenis fasilitas', 'Facility type')}</dt><dd>{selectedResult.venue.building}</dd></div>
            {mappedTerrasRooms.length > 0 && <div><dt>{tr('Ruang tercatat', 'Listed rooms')}</dt><dd>{mappedTerrasRooms.length} {tr('ruang', mappedTerrasRooms.length === 1 ? 'room' : 'rooms')}</dd></div>}
            {mode === 'public' && selectedResult.publicTariff && <div><dt>{selectedResult.venue.id === 'btp' || selectedResult.venue.id === 'tult' ? tr('Tarif sewa umum', 'Public rental rate') : tr('Tarif sewa umum (estimasi)', 'Public rental rate (estimate)')}</dt><dd>
              <>
                {selectedResult.publicTariff.kind === 'from' && <>{tr('Mulai dari', 'From')} </>}
                {formatRoomTariff(selectedResult.publicTariff.amount)} / {selectedResult.publicTariff.kind === 'per-room'
                  ? tr('lapangan / pengajuan', 'court / request')
                  : tr('pengajuan', 'request')}
                <small>{selectedResult.publicTariff.kind === 'from'
                  ? tr('Pilih jenis lapangan untuk melihat estimasi tarifnya. Tarif flat per pengajuan.', 'Choose a court type to see its estimate. Flat rate per request.')
                  : selectedResult.publicTariff.kind === 'per-room'
                    ? tr('Tarif estimasi flat untuk satu lapangan per pengajuan.', 'Estimated flat rate for one court per request.')
                  : selectedResult.venue.id === 'btp' || selectedResult.venue.id === 'tult'
                      ? tr('Tarif tetap flat per pengajuan.', 'Fixed flat rate per request.')
                      : tr('Estimasi flat per pengajuan; durasi tidak mengubah tarif.', 'Estimated flat rate per request; duration does not change the rate.')}</small>
              </>
            </dd></div>}
            {mode === 'student' && <div><dt>{tr('Pinjam mahasiswa', 'Student booking')}</dt><dd><span className="sl-room-student-note">{tr('Tanpa biaya. Jadwal dan ketersediaan diperiksa pengelola.', 'No charge. Staff review scheduling and availability.')}</span></dd></div>}
          </dl>
          <div className="sl-room-detail-links">
            <a href={selectedResult.venue.information} target="_blank" rel="noreferrer">{tr('Informasi resmi', 'Official information')} <ArrowUpRight size={16} aria-hidden="true" /></a>
            <a href={selectedResult.venue.googleMaps} target="_blank" rel="noopener noreferrer">{tr('Buka Google Maps', 'Open Google Maps')} <ArrowUpRight size={16} aria-hidden="true" /></a>
          </div>
          {(selectedResult.venue.id === 'gsg' && mode === 'public' || selectedResult.venue.id === 'tult' && mode === 'public') && <p className="sl-room-detail-note">{selectedResult.venue.id === 'gsg'
            ? tr('Sewa umum hanya tersedia untuk Aula Besar Lt 1 (auditorium). Ruang GSG lainnya tidak disewakan untuk umum.', 'Public rental is limited to the main hall on Level 1 (auditorium). Other GSG rooms are not available for public rental.')
            : tr('Sewa umum hanya tersedia untuk Aula TULT Lantai 16 (auditorium). Ruang kelas TULT tidak disewakan untuk umum.', 'Public rental is limited to the TULT Level 16 auditorium. TULT classrooms are not available for public rental.')}</p>}
        </div>
      </div>
      <div className="sl-room-detail-extra">
        {mappedTerrasRooms.length > 0 && <section className="sl-room-detail-facilities" aria-label={`${tr('Fasilitas di', 'Facilities at')} ${selectedResult.venue.abbreviation}`}>
          <div className="sl-room-detail-section-heading"><div><span>{tr('Daftar ruang', 'Room list')}</span><h3>{tr('Ruang dan kapasitas', 'Rooms and capacity')}</h3></div><strong>{mappedTerrasRooms.length} {tr('ruang', mappedTerrasRooms.length === 1 ? 'room' : 'rooms')}</strong></div>
          <ul className="sl-campus-facility-list">{mappedTerrasRooms.map(room => <li key={room.id}><span>{room.name}</span><small><strong>{room.capacity.toLocaleString('id-ID')}</strong> {tr('orang', 'people')}</small></li>)}</ul>
          <p className="sl-campus-facility-note">{tr('Izin penggunaan dan jadwal perlu dikonfirmasi kepada pengelola.', 'Permission and schedules must be confirmed with staff.')}</p>
        </section>}
        {!mappedTerrasRooms.length && selectedResult.venue.id !== 'tult' && <p className="sl-room-detail-empty">{tr('Rincian ruang belum dicantumkan. Pengelola akan mengonfirmasi ruang yang digunakan setelah pengajuan.', 'Room details are not listed. Staff will confirm the space after you submit a request.')}</p>}
        {selectedResult.venue.id === 'tult' && <section className="sl-room-detail-facilities" aria-label={tr('Ruangan yang dapat diajukan di TULT', 'TULT rooms available to request')}>
          <div className="sl-room-detail-section-heading"><div><span>{mode === 'student' ? tr('Pinjam mahasiswa', 'Student booking') : tr('Sewa umum', 'Public rental')}</span><h3>{mode === 'student' ? tr('Aula dan kelas yang dapat diajukan', 'Auditorium and classrooms available to request') : tr('Ruang yang dapat disewa', 'Room available to rent')}</h3></div><strong>{tultRequestRooms.filter(room => room.modes.includes(mode)).length} {tr('ruang', 'rooms')}</strong></div>
          <ul className="sl-campus-facility-list">{tultRequestRooms.filter(room => room.modes.includes(mode)).map(room => <li key={room.code}><span>{room.name}</span><small><strong>{room.capacity.toLocaleString('id-ID')}</strong> {tr('orang', 'people')}</small></li>)}</ul>
          {mode === 'student' && <p className="sl-campus-facility-note">{tr('Mahasiswa dapat mengajukan aula lantai 16 atau kelas TULT-07-07, TULT-07-09, dan TULT-07-10 di lantai 7. Jadwal kuliah dan ketersediaan dikonfirmasi pengelola.', 'Students can request the Level 16 auditorium or classrooms TULT-07-07, TULT-07-09, and TULT-07-10 on Level 7. Staff confirm class schedules and availability.')}</p>}
        </section>}
        {!!facilities?.length && <section className="sl-room-detail-facilities"><div className="sl-room-detail-section-heading"><div><span>{tr('Inventaris ruang', 'Room inventory')}</span><h3>{tr('Fasilitas tetap', 'Fixed facilities')}</h3></div></div><ul className="sl-campus-facility-list">{facilities.map(facility => <li key={facility.id_barang}><span>{facility.nama_barang}</span><small>{facility.jumlah} {facility.satuan}</small></li>)}</ul></section>}
        {selectedRoom && <section className="sl-room-detail-facilities"><div className="sl-room-detail-section-heading"><div><span>{tr('Ruang dipilih', 'Selected room')}</span><h3>{selectedRoom.nama_ruangan}</h3></div></div><p>{selectedRoom.lokasi} · {tr('Kapasitas', 'Capacity')} {selectedRoom.kapasitas} {tr('orang', 'people')}</p><Dialog><DialogTrigger className="sl-campus-schedule">{tr('Lihat jadwal tercatat', 'View recorded schedule')}</DialogTrigger><DialogContent className="overflow-y-auto bg-white p-4 sm:p-6" style={{ width: 'min(960px, calc(100vw - 32px))', maxWidth: 'none', maxHeight: 'calc(100dvh - 32px)' }}><DialogHeader className="pr-8"><DialogTitle>{tr('Jadwal', 'Schedule for')} {selectedRoom.nama_ruangan}</DialogTitle><DialogDescription>{tr('Ketersediaan perlu dikonfirmasi kepada pengelola.', 'Availability must be confirmed with staff.')}</DialogDescription></DialogHeader><ScheduleContainer room={selectedRoom} /></DialogContent></Dialog></section>}
      </div>
    </section>
    <section className="sl-campus-process" aria-labelledby="campus-process-title">
      <div className="sl-campus-process-heading"><div>
        <span className="sl-campus-process-kicker">{isPublicTult ? tr('Sewa umum · Auditorium TULT', 'Public rental · TULT Auditorium') : tr('Cara pengajuan', 'Request process')}</span>
        <h2 id="campus-process-title">{isPublicTult ? tr('Bagaimana proses pengajuan sewa?', 'How does the rental request work?') : tr('Apa yang terjadi setelah diajukan', 'What happens after you submit')}</h2>
        {isPublicTult && <p className="sl-campus-process-intro">{tr('Pilih jadwal, kirim permohonan, lalu tunggu keputusan pengelola.', 'Choose a schedule, submit your request, then wait for the manager’s decision.')}</p>}
      </div>{!isPublicTult && <span className="sl-campus-process-mode">{mode === 'student' ? tr('Pinjam mahasiswa', 'Student booking') : tr('Sewa umum', 'Public rental')}</span>}</div>
      <ol className="sl-campus-process-list">
        <li><span className="sl-campus-process-index" aria-hidden="true">01</span><span><strong>{isPublicTult ? tr('Pilih jadwal dan isi formulir', 'Choose a schedule and complete the form') : tr('Lengkapi formulir', 'Complete the form')}</strong><small>{isPublicTult ? tr('Isi kontak, kegiatan, serta waktu penggunaan ruangan.', 'Enter your contact details, event, and room use time.') : mode === 'student' ? tr('Isi kontak, kegiatan, jadwal, proposal, dan identitas mahasiswa.', 'Enter your contact, activity, schedule, proposal, and student ID document.') : tr('Isi kontak, kegiatan, jadwal, proposal, dan identitas penanggung jawab.', "Enter the contact, activity, schedule, proposal, and contact person's ID document.")}</small></span></li>
        <li><span className="sl-campus-process-index" aria-hidden="true">02</span><span><strong>{isPublicTult ? tr('Pengelola meninjau', 'The manager reviews it') : tr('Menunggu pemeriksaan', 'Under review')}</strong><small>{isPublicTult ? tr('Jadwal dan data pengajuan diperiksa.', 'The schedule and request details are reviewed.') : tr('Pengelola memeriksa kelengkapan, jadwal, dan ketersediaan ruang.', 'Staff review request details, schedule, and room availability.')}</small></span></li>
        <li><span className="sl-campus-process-index" aria-hidden="true">03</span><span><strong>{isPublicTult ? tr('Terima keputusan dan arahan bayar', 'Receive a decision and payment instructions') : tr('Menerima konfirmasi', 'Receive confirmation')}</strong><small>{isPublicTult ? tr('Informasi dikirim ke kontak yang kamu cantumkan.', 'The information is sent to the contact details you provided.') : mode === 'student' ? tr('Keputusan pengajuan disampaikan melalui kontak yang diisi.', 'The decision is sent through the contact details provided.') : tr('Tarif dan keputusan disampaikan melalui kontak yang diisi.', 'Rates and the decision are sent through the contact details provided.')}</small></span></li>
      </ol>
      <p className="sl-campus-process-note"><Info size={17} aria-hidden="true" />{mode === 'student' ? tr('Pengajuan diproses setelah data dan dokumen lengkap.', 'Your request is processed after details and documents are complete.') : tr('Pengajuan belum menjadi reservasi sebelum disetujui pengelola.', 'A request is not a reservation until approved by staff.')}</p>
      <div className="sl-room-detail-action"><RoomRentalDemo key={selectedResult.venue.id + ':' + mode} venue={selectedResult.venue.id} venueName={selectedResult.venue.name} label={actionVenueLabel} actionLabel={actionLabel} mode={mode} available={intake && intake.enabled && (mode === 'student' ? intake.studentDocuments : selectedResult.venue.id === 'tuch' || intake.sharedVenues)} roomOptions={selectedResult.venue.id === 'tult' ? tultRequestRooms.filter(room => room.modes.includes(mode)) : (mode === 'student' ? studentRoomRequestOptions : publicRoomRequestOptions)[selectedResult.venue.id as keyof typeof publicRoomRequestOptions]} facilityPhoto={{ src: venuePhotos[selectedResult.venue.id].src, alt: venuePhotos[selectedResult.venue.id].alt }} classroomPhoto={selectedResult.venue.id === 'tult' ? tultClassroomPhoto : undefined} /></div>
    </section>
  </> : null;

  function changeCamera(venue: MapSelectionId | null, clearFilters = false, view?: CampusCameraCommand['view'], nextMode = mode) {
    setCameraCommand(previous => ({ venue, view, revision: previous.revision + 1 }));
    setRoomId(null);
    const next = campusVenues.find(entry => entry.id === venue);
    if (next) {
      setMode(next.modes.includes(nextMode) ? nextMode : next.modes[0]);
    }
    if (clearFilters) {
      setQuery('');
      setMinimum('');
    }
  }

  function selectVenueFromDirectory(venue: VenueId) {
    if (selected?.id === venue) {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      detailRef.current?.scrollIntoView({ behavior, block: 'start' });
      return;
    }
    directorySelectionPending.current = true;
    changeCamera(venue);
  }

  function stepVenue(direction: number) {
    if (visibleBuildings.length < 2) return;
    const nextIndex = (activeVenueIndex + direction + visibleBuildings.length) % visibleBuildings.length;
    changeCamera(visibleBuildings[nextIndex].venue.id);
  }

  function selectFromMap(id: MapSelectionId) {
    changeCamera(id, true);
  }

  return <div className="sl-catalog-page sl-rooms-page">
    <header className="sl-shell sl-page-title">
      <h1 ref={pageHeading} id="room-catalog-title" tabIndex={-1}>{tr('Katalog Ruangan', 'Room Catalog')}</h1>
      <p>{tr('Cari ruang untuk sewa umum atau ajukan peminjaman untuk kegiatan mahasiswa.', 'Find a room to rent or request a room for student activities.')}</p>
    </header>
    <div className="sl-shell sl-catalog-content">
      <section className="sl-campus" aria-labelledby="campus-title">
        <div className="sl-campus-map">
          <header className="sl-campus-map-header">
            <h2 id="campus-title">{tr('Peta Kampus 3D', '3D Campus Map')}</h2>
            <div className="sl-map-extent" role="group" aria-label="Jangkauan peta">
              <button type="button" onClick={() => changeCamera(null, true)}><LocateFixed size={17} aria-hidden="true" /> {tr('Seluruh kampus', 'Full campus')}</button>
            </div>
          </header>
          <MapBoundary>
              <Suspense fallback={<div className="sl-map-message sl-map-loading" role="status" aria-label={tr('Memuat peta kampus', 'Loading campus map')}>
                <div className="sl-map-loading-scene" aria-hidden="true">
                  <Skeleton className="sl-map-loading-park" />
                  <Skeleton className="sl-map-loading-road sl-map-loading-road-a" />
                  <Skeleton className="sl-map-loading-road sl-map-loading-road-b" />
                  <Skeleton className="sl-map-loading-block sl-map-loading-block-a" />
                  <Skeleton className="sl-map-loading-block sl-map-loading-block-b" />
                  <Skeleton className="sl-map-loading-pin sl-map-loading-pin-a" />
                  <Skeleton className="sl-map-loading-pin sl-map-loading-pin-b" />
                </div>
                <span>{tr('Menyiapkan peta kampus…', 'Preparing campus map…')}</span>
              </div>}>
              <CampusMap3D cameraCommand={cameraCommand} onSelect={selectFromMap} onCampusOverview={() => changeCamera(null, true)} />
            </Suspense>
          </MapBoundary>
          <div className="sl-campus-map-switch">
            {selected && <p className="text-sm text-slate-700"><strong>{selected.name}</strong><span className="block text-xs text-slate-500">{selected.building} · Telkom University</span></p>}
            <a className="sl-campus-open-maps" href={mapVenue.googleMaps} target="_blank" rel="noopener noreferrer"
              aria-label={`Buka ${mapVenue.abbreviation} di Google Maps`}>
              <MapPin size={16} aria-hidden="true" /> {tr('Buka di Google Maps', 'Open in Google Maps')}
            </a>
          </div>
          <div className="sl-campus-attribution">
            <span>{tr('Model 3D ilustratif', 'Illustrative 3D map')}</span>
            <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a>
            <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a>
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
          </div>
        </div>
        <aside className="sl-campus-panel" aria-labelledby="campus-directory-title">
          <div id="campus-panel-content" className="sl-campus-panel-content">
            <div className="sl-campus-directory-heading">
              <div><span className="sl-campus-directory-kicker">{tr('Direktori fasilitas kampus', 'Campus facilities directory')}</span><h2 id="campus-directory-title">{tr('Pilih gedung atau ruangan', 'Choose a building or room')}</h2><p>{tr('Bandingkan lokasi dan tarif, lalu pilih fasilitas untuk melihat detailnya.', 'Compare locations and rates, then choose a facility to see its details.')}</p></div>
            </div>
            <div className="sl-room-modes" role="group" aria-label="Jenis penggunaan ruangan">
              <button type="button" aria-pressed={mode === 'public'} onClick={() => changeCamera(
                selected?.modes.includes('public') ? selected.id : 'tuch', true, undefined, 'public')}>{tr('Sewa Umum', 'Public Rental')}</button>
              <button type="button" aria-pressed={mode === 'student'} onClick={() => changeCamera(
                selected?.modes.includes('student') ? selected.id : 'damar', true, undefined, 'student')}>{tr('Pinjam Mahasiswa', 'Student Booking')}</button>
            </div>
            <div className="sl-campus-directory-search">
            <div className="sl-campus-search-main">
              <label htmlFor="room-search">{tr('Cari gedung atau ruangan', 'Search buildings or rooms')}</label>
              <div className="relative sl-room-search-field">
                <Search className="sl-catalog-search-icon" aria-hidden="true" />
                <input id="room-search" className="sl-catalog-search-input" type="search" value={query} aria-controls="campus-venue-list"
                  placeholder={mode === 'public' ? 'TUCH, GSG, Sport Center…' : 'Damar, GSG, TULT, Sport Center…'} onChange={event => setQuery(event.target.value)} />
                {query && <button type="button" className="sl-clear-search" aria-label={tr('Hapus pencarian gedung atau ruangan', 'Clear building or room search')} onClick={() => setQuery('')}><X size={18} aria-hidden="true" /></button>}
              </div>
            </div>
            {results.some(result => result.publicRooms.length > 0) && <div className="sl-campus-capacity-filter">
              <label htmlFor="room-capacity">{tr('Kapasitas minimum', 'Minimum capacity')}</label>
              <input id="room-capacity" type="number" min="0" className="sl-catalog-kind" value={minimum} onChange={event => setMinimum(event.target.value)} />
            </div>}
            </div>
            <div className="sl-campus-venue-toolbar">
              <span id="campus-venue-position" aria-live="polite">{visibleBuildings.length} {tr('gedung tersedia · pilihan', 'buildings available · selected')} {visibleBuildings.length ? activeVenueIndex + 1 : 0}</span>
              <div className="sl-campus-venue-controls">
                <button type="button" aria-label="Gedung sebelumnya" aria-describedby="campus-venue-position" disabled={visibleBuildings.length < 2} onClick={() => stepVenue(-1)}><ChevronLeft size={19} aria-hidden="true" /></button>
                <button type="button" aria-label="Gedung berikutnya" aria-describedby="campus-venue-position" disabled={visibleBuildings.length < 2} onClick={() => stepVenue(1)}><ChevronRight size={19} aria-hidden="true" /></button>
              </div>
            </div>
            <ul id="campus-venue-list" className="sl-campus-venue-list" aria-label={tr('Daftar fasilitas', 'Facility list')} tabIndex={0} onTouchStart={event => { swipeStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
              onTouchEnd={event => {
                if (!swipeStart.current) return;
                const deltaX = event.changedTouches[0].clientX - swipeStart.current.x;
                const deltaY = event.changedTouches[0].clientY - swipeStart.current.y;
                swipeStart.current = null;
                if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
                  event.preventDefault();
                  stepVenue(deltaX < 0 ? 1 : -1);
                }
              }} onTouchCancel={() => { swipeStart.current = null; }}>
            {visibleBuildings.map(result => <li key={result.venue.id}><button type="button" className="sl-campus-venue"
              data-venue-option={result.venue.id} aria-pressed={selected?.id === result.venue.id} onClick={() => selectVenueFromDirectory(result.venue.id)}>
              <Building2 size={22} aria-hidden="true" />
              <span className="sl-campus-venue-copy"><strong>{result.venue.name} ({result.venue.abbreviation})</strong>
                <small>{result.venue.building}</small>
                {result.roomOptionCount > 0 && <small className="sl-campus-venue-room-count">{result.roomOptionCount} {tr('pilihan ruang', 'room options')}</small>}
                {mode === 'public' && result.publicTariff && <small className="sl-campus-venue-rate">
                  <span>{result.venue.id === 'btp' || result.venue.id === 'tult' ? tr('Tarif sewa umum', 'Public rental rate') : tr('Tarif sewa umum (estimasi)', 'Public rental rate (estimate)')}</span>
                  <strong>{result.publicTariff.kind === 'from' && <>{tr('Mulai dari', 'From')} </>}{formatRoomTariff(result.publicTariff.amount)} / {result.publicTariff.kind === 'per-room'
                    ? tr('lapangan / pengajuan', 'court / request')
                    : tr('pengajuan', 'request')}</strong>
                </small>}</span>
                <span className="sl-campus-venue-action">{tr('Lihat detail', 'View details')} <ArrowRight size={17} aria-hidden="true" /></span>
            </button></li>)}
            {visibleBuildings.length === 0 && <li><p role="status" className="sl-campus-empty">{tr('Tidak ada gedung atau ruangan yang cocok.', 'No matching buildings or rooms.')}</p></li>}
            </ul>
            {!selectedResult && <p className="sl-campus-select-hint">{tr('Pilih fasilitas dari daftar atau peta untuk melihat foto dan detailnya.', 'Choose a facility from the list or map to see its photo and details.')}</p>}
            <a className="sl-campus-official-map" href={campusMap} target="_blank" rel="noreferrer">{tr('Denah resmi kampus', 'Official campus map')} <ArrowUpRight size={16} aria-hidden="true" /></a>
          </div>
        </aside>
      </section>
      {facilityDetail}
    </div>
  </div>;
}
