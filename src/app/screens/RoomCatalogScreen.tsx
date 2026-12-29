import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Building2, ChevronLeft, ChevronRight, LocateFixed, MapPin, Search } from 'lucide-react';
import { getRoomRentalDemo, type CatalogRoom } from '../api';
import { campusMap, campusVenues, tuch, type RoomRequestMode, type VenueId } from '../data/campus-venues';
import type { CampusCameraCommand, MapSelectionId } from '../components/CampusMap3D';
import { RoomRentalDemo } from '../components/RoomRentalDemo';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { ScheduleContainer } from '../integrations/ScheduleContainer';
import telkomAerial from 'figma:asset/0e86c95630b818072ace687907edb996034e5029.png';
import { useLanguage } from '../i18n/LanguageProvider';

const CampusMap3D = lazy(() => import('../components/CampusMap3D'));
const campusPhotoSource = 'https://telkomuniversity.ac.id/wp-content/uploads/2024/08/Buku-Saku-Mahasiswa-Baru-2023_compressed.pdf';
const venuePhotos: Record<VenueId, { src: string; source: string; credit: string; alt: string }> = {
  tuch: { src: '/images/venues/tuch-photo.png', source: '', credit: 'TUCH · Telkom University', alt: 'Suasana wisuda di dalam Telkom University Convention Hall' },
  tult: { src: '/images/venues/tult-photo.jpg', source: 'https://smb.telkomuniversity.ac.id/wp-content/uploads/2023/03/Brosur-Magister-Telkom-University-2023.pdf', credit: 'Foto: Telkom University', alt: 'Gedung Telkom University Landmark Tower dilihat dari udara' },
  btp: { src: '/images/venues/btp-photo.jpg', source: 'https://commons.wikimedia.org/wiki/File:Gedung_Bandung_Techno_Park_Telkom_University.jpg', credit: 'Foto: Wikimedia Commons', alt: 'Gedung Bandung Techno Park' },
  damar: { src: '/images/venues/damar-photo.png', source: '', credit: 'Gedung Damar', alt: 'Auditorium Gedung Damar dengan kursi merah' },
  gsg: { src: '/images/venues/gsg-photo.png', source: '', credit: 'GSG · Telkom University', alt: 'Panggung di dalam Gedung Serba Guna Telkom University' },
  sport: { src: '/images/venues/sport-photo.jpg', source: campusPhotoSource, credit: 'Foto: Telkom University', alt: 'Bangunan Sport Center Telkom University' },
  studentcenter: { src: '/images/venues/studentcenter-photo.jpg', source: campusPhotoSource, credit: 'Foto: Telkom University', alt: 'Lapangan bulu tangkis dalam Student Center' },
  tennis: { src: '/images/venues/tennis-photo.jpg', source: campusPhotoSource, credit: 'Foto: Telkom University', alt: 'Lapangan tenis Telkom University' },
};
const additionalPhotos: Partial<typeof venuePhotos> = {
  tuch: { src: '/images/venues/tuch-photo-2.png', source: '', credit: 'TUCH · Telkom University', alt: 'Panggung acara di dalam Telkom University Convention Hall' },
  tult: { src: telkomAerial, source: 'https://telkomuniversity.ac.id/', credit: 'Telkom University', alt: 'Kawasan kampus Telkom University dan Landmark Tower dari udara' },
  btp: { src: '/images/venues/btp-photo-2.jpg', source: 'https://commons.wikimedia.org/wiki/File:Bandung_Techno_Park_Telkom_University_View.jpg', credit: 'Wikimedia Commons', alt: 'Kawasan Bandung Techno Park dari udara' },
  damar: { src: '/images/venues/damar-photo-2.jpg', source: 'https://smb.telkomuniversity.ac.id/fasilitas', credit: 'Telkom University', alt: 'Auditorium Damar dilihat dari area tempat duduk' },
  gsg: { src: '/images/venues/gsg-photo-2.png', source: '', credit: 'GSG · Telkom University', alt: 'Tampak depan Gedung Serba Guna Telkom University' },
  sport: { src: '/images/venues/sport-photo-2.jpg', source: 'https://smb.telkomuniversity.ac.id/fasilitas', credit: 'Telkom University', alt: 'Lapangan futsal di Sport Center Telkom University' },
  studentcenter: { src: '/images/venues/studentcenter-photo-2.jpg', source: 'https://smb.telkomuniversity.ac.id/fasilitas', credit: 'Telkom University', alt: 'Lapangan bulu tangkis Student Center Telkom University' },
  tennis: { src: '/images/venues/tennis-photo-2.jpg', source: 'https://smb.telkomuniversity.ac.id/fasilitas', credit: 'Telkom University', alt: 'Lapangan tenis Telkom University dari sudut lain' },
};
const thirdPhotos: Partial<typeof venuePhotos> = {
  tuch: { src: '/images/venues/tuch-photo-3.png', source: '', credit: 'TUCH · Telkom University', alt: 'Tampak luar Telkom University Convention Hall' },
  gsg: { src: '/images/venues/gsg-photo-3.png', source: '', credit: 'GSG · Telkom University', alt: 'Interior lobi Gedung Serba Guna Telkom University' },
};
const mapUnavailable = <p className="sl-map-message" role="status">Peta 3D belum dapat ditampilkan. Daftar gedung tetap tersedia.</p>;
const tokongNanasMapInfo = {
  abbreviation: 'Tokong Nanas',
  name: 'Gedung Tokong Nanas Telkom University',
  building: 'Landmark kampus · model 3D ilustratif',
  googleMaps: 'https://www.google.com/maps/search/?api=1&query=Gedung+Tokong+Nanas+Telkom+University',
};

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
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const [cameraCommand, setCameraCommand] = useState<CampusCameraCommand>({ venue: null, revision: 0 });
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const photoSwipeStart = useRef<{ x: number; y: number } | null>(null);
  const detailRef = useRef<HTMLDivElement | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [photoPaused, setPhotoPaused] = useState(false);
  const selected = campusVenues.find(venue => venue.id === cameraCommand.venue);
  const selectedMapInfo = cameraCommand.venue === 'tokongnanas' ? tokongNanasMapInfo : selected;
  const mapVenue = selectedMapInfo ?? tuch;
  const normalized = query.trim().toLowerCase();
  const activeRooms = rooms.filter(room => room.status_operasional === 'aktif');
  const results = campusVenues.map(venue => {
    const publicRooms = activeRooms.filter(room => venue.publicRoomIds.includes(room.id_ruangan));
    const referenceBuilding = venue.id === 'sport' ? 'SPORT CENTER' : venue.id === 'studentcenter' ? 'STUDENT CENTER' : venue.id === 'tennis' ? 'TENNIS HALL' : '';
    const venueMatches = [venue.name, venue.abbreviation, venue.building].join(' ').toLowerCase().includes(normalized) ||
      (!!referenceBuilding && terrasRooms.some(room => room.building === referenceBuilding && room.name.toLowerCase().includes(normalized)));
    const matches = publicRooms.filter(room =>
      room.kapasitas >= Number(minimum) && (venueMatches || (room.nama_ruangan + ' ' + room.kode_ruangan).toLowerCase().includes(normalized)));
    return { venue, publicRooms, matches, visible: venueMatches || matches.length > 0 };
  });
  const visibleBuildings = results.filter(result => result.visible && result.venue.modes.includes(mode));
  const activeVenueIndex = Math.max(0, visibleBuildings.findIndex(result => result.venue.id === selected?.id));
  const activeBuilding = visibleBuildings[activeVenueIndex];
  const selectedResult = visibleBuildings.find(result => result.venue.id === selected?.id);
  const photos = selectedResult ? [venuePhotos[selectedResult.venue.id], additionalPhotos[selectedResult.venue.id], thirdPhotos[selectedResult.venue.id]].filter((photo): photo is (typeof venuePhotos)[VenueId] => !!photo) : [];
  const activePhoto = photos[photoIndex] ?? photos[0];
  useEffect(() => {
    setPhotoIndex(0);
    if (detailRef.current) detailRef.current.scrollTop = 0;
  }, [selectedResult?.venue.id]);
  useEffect(() => {
    if (photos.length < 2 || photoPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => { if (!document.hidden) setPhotoIndex(index => (index + 1) % photos.length); }, 5000);
    return () => window.clearInterval(timer);
  }, [photos.length, selectedResult?.venue.id, photoPaused]);
  const selectedRoom = selectedResult?.matches.find(room => room.id_ruangan === roomId);
  const facilities = selectedRoom?.fasilitas ?? activeRooms.find(room => room.id_ruangan === selected?.requestRoomId)?.fasilitas;
  const mappedTerrasBuilding = selected?.id === 'btp' ? 'BATEK (BTP)' : selected?.id === 'sport' ? 'SPORT CENTER' : selected?.id === 'studentcenter' ? 'STUDENT CENTER' : selected?.id === 'tennis' ? 'TENNIS HALL' : selected?.abbreviation;
  const mappedTerrasRooms = terrasRooms.filter(room => room.building === mappedTerrasBuilding &&
    (selected?.id !== 'sport' || ['Lapangan Futsal','Lapangan Basket','Lapangan Volley'].includes(room.name)));
  const referenceOnly = selectedResult && ['sport','studentcenter','tennis'].includes(selectedResult.venue.id);
  const actionLabel = mode === 'student'
    ? tr(`Ajukan pinjam ${selected?.abbreviation ?? ''}`.trim(), `Request ${selected?.abbreviation ?? ''} booking`.trim())
    : tr(`Ajukan sewa ${selected?.abbreviation ?? ''}`.trim(), `Request ${selected?.abbreviation ?? ''} rental`.trim());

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

  function stepVenue(direction: number) {
    if (visibleBuildings.length < 2) return;
    const nextIndex = (activeVenueIndex + direction + visibleBuildings.length) % visibleBuildings.length;
    changeCamera(visibleBuildings[nextIndex].venue.id);
  }

  function selectFromMap(id: MapSelectionId) {
    changeCamera(id, true);
    setMobileView('list');
  }

  return <div className="sl-catalog-page sl-rooms-page">
    <header className="sl-shell sl-page-title">
      <h1>{tr('Katalog Ruangan', 'Room Catalog')}</h1>
      <p>{tr('Cari ruang untuk sewa umum atau ajukan peminjaman untuk kegiatan mahasiswa.', 'Find a room to rent or request a room for student activities.')}</p>
    </header>
    <div className="sl-shell sl-catalog-content">
      <section className="sl-campus" aria-labelledby="campus-title" data-mobile-view={mobileView}>
        <div className="sl-campus-mobile-switch" role="group" aria-label="Tampilan katalog ruangan">
          <button type="button" aria-pressed={mobileView === 'list'} onClick={() => setMobileView('list')}>{tr('Daftar', 'List')}</button>
          <button type="button" aria-pressed={mobileView === 'map'} onClick={() => setMobileView('map')}>{tr('Peta', 'Map')}</button>
        </div>
        <div className="sl-campus-map">
          <header className="sl-campus-map-header">
            <h2 id="campus-title">{tr('Peta Kampus 3D', '3D Campus Map')}</h2>
            <div className="sl-map-extent" role="group" aria-label="Jangkauan peta">
              <button type="button" onClick={() => changeCamera(null, true)}><LocateFixed size={17} aria-hidden="true" /> {tr('Seluruh kampus', 'Full campus')}</button>
            </div>
          </header>
          <MapBoundary>
            <Suspense fallback={<p className="sl-map-message" role="status">{tr('Memuat peta kampus…', 'Loading campus map…')}</p>}>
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
            <span>{tr('Model 3D ilustratif', 'Illustrative 3D model')}</span>
            <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a>
            <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a>
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
          </div>
        </div>
        <aside className="sl-campus-panel" aria-label="Pilihan dan informasi gedung">
          <div id="campus-panel-content" className="sl-campus-panel-content">
            <div className="sl-room-modes" role="group" aria-label="Jenis penggunaan ruangan">
              <button type="button" aria-pressed={mode === 'public'} onClick={() => changeCamera(
                selected?.modes.includes('public') ? selected.id : 'tuch', true, undefined, 'public')}>{tr('Sewa Umum', 'Public Rental')}</button>
              <button type="button" aria-pressed={mode === 'student'} onClick={() => changeCamera(
                selected?.modes.includes('student') ? selected.id : 'damar', true, undefined, 'student')}>{tr('Pinjam Mahasiswa', 'Student Booking')}</button>
            </div>
            <label htmlFor="room-search">{tr('Cari gedung atau ruangan', 'Search buildings or rooms')}</label>
            <div className="relative">
              <Search className="sl-catalog-search-icon" aria-hidden="true" />
              <input id="room-search" className="sl-catalog-search-input" type="search" value={query}
                placeholder={mode === 'public' ? 'TUCH, GSG, Sport Center…' : 'Damar, GSG, TULT, Sport Center…'} onChange={event => setQuery(event.target.value)} />
            </div>
            {results.some(result => result.publicRooms.length > 0) && <div>
              <label htmlFor="room-capacity">{tr('Kapasitas minimum', 'Minimum capacity')}</label>
              <input id="room-capacity" type="number" min="0" className="sl-catalog-kind" value={minimum} onChange={event => setMinimum(event.target.value)} />
            </div>}
            <div className="sl-campus-venue-toolbar">
              <span id="campus-venue-position" aria-live="polite">{visibleBuildings.length} {tr('gedung · pilihan', 'buildings · selected')} {visibleBuildings.length ? activeVenueIndex + 1 : 0}</span>
              <div className="sl-campus-venue-controls">
                <button type="button" aria-label="Gedung sebelumnya" aria-describedby="campus-venue-position" disabled={visibleBuildings.length < 2} onClick={() => stepVenue(-1)}><ChevronLeft size={19} aria-hidden="true" /></button>
                <button type="button" aria-label="Gedung berikutnya" aria-describedby="campus-venue-position" disabled={visibleBuildings.length < 2} onClick={() => stepVenue(1)}><ChevronRight size={19} aria-hidden="true" /></button>
              </div>
            </div>
            <div className="sl-campus-venue-list" onTouchStart={event => { swipeStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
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
            {activeBuilding && <button key={activeBuilding.venue.id} type="button" className="sl-campus-venue"
              data-venue-option={activeBuilding.venue.id} aria-pressed={selected?.id === activeBuilding.venue.id} onClick={() => changeCamera(activeBuilding.venue.id)}>
              <Building2 size={22} aria-hidden="true" />
              <span><strong>{activeBuilding.venue.name} ({activeBuilding.venue.abbreviation})</strong>
                <small>{activeBuilding.venue.building}</small>
                {mode === 'public' && <small>{['sport','studentcenter','tennis'].includes(activeBuilding.venue.id) ? tr('Jadwal dan izin melalui TERRAS', 'Schedule and permission via TERRAS') : activeBuilding.venue.id === 'btp' ? tr('Paket tertentu mulai Rp2.700.000/hari', 'Selected packages from Rp2,700,000/day') : tr('Tarif dikonfirmasi pengelola', 'Rates confirmed by staff')}</small>}</span>
            </button>}
            {visibleBuildings.length === 0 && <p role="status" className="sl-campus-empty">{tr('Tidak ada gedung atau ruangan yang cocok.', 'No matching buildings or rooms.')}</p>}
            </div>
            {!selectedResult && <p className="sl-campus-select-hint">{tr('Pilih gedung dari daftar atau pin pada peta untuk melihat fasilitas dan cara pengajuan.', 'Choose a building from the list or map to see facilities and how to apply.')}</p>}
            {selectedResult && <div className="sl-campus-venue-detail" ref={detailRef} data-venue-detail={selectedResult.venue.id}>
                <figure className="sl-campus-venue-photo" onMouseEnter={() => setPhotoPaused(true)} onMouseLeave={() => setPhotoPaused(false)} onFocusCapture={() => setPhotoPaused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPhotoPaused(false); }}
                  onTouchStart={event => { photoSwipeStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
                  onTouchEnd={event => { if (!photoSwipeStart.current || photos.length < 2) return; const dx = event.changedTouches[0].clientX - photoSwipeStart.current.x; const dy = event.changedTouches[0].clientY - photoSwipeStart.current.y; photoSwipeStart.current = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) setPhotoIndex(index => (index + (dx < 0 ? 1 : photos.length - 1)) % photos.length); }}>
                  <div className="sl-campus-photo-frame">
                    <img key={activePhoto.src} src={activePhoto.src} alt={activePhoto.alt} loading="eager" />
                    {photos.length > 1 && <div className="sl-campus-photo-controls">
                      <button type="button" aria-label="Foto sebelumnya" onClick={() => setPhotoIndex(index => (index + photos.length - 1) % photos.length)}><ChevronLeft size={22} aria-hidden="true" /></button>
                      <span aria-live="polite">{photoIndex + 1} / {photos.length}</span>
                      <button type="button" aria-label="Foto berikutnya" onClick={() => setPhotoIndex(index => (index + 1) % photos.length)}><ChevronRight size={22} aria-hidden="true" /></button>
                    </div>}
                  </div>
                </figure>
                <div className="sl-campus-detail-summary">
                  <p><strong>{mappedTerrasRooms.length ? tr(`${mappedTerrasRooms.length} ruang tercatat di TERRAS.`, `${mappedTerrasRooms.length} rooms listed in TERRAS.`) : tr('Daftar fasilitas belum tersedia di TERRAS.', 'Facility list is not yet available in TERRAS.')}</strong> {referenceOnly ? tr('Periksa jadwal dan izin melalui TERRAS.', 'Check schedules and permissions via TERRAS.') : mode === 'student' ? tr('Peminjaman mahasiswa tanpa pembayaran.', 'Student bookings are free of charge.') : selectedResult.venue.id === 'btp' ? tr('Paket tertentu mulai Rp2.700.000/hari.', 'Selected packages from Rp2,700,000/day.') : tr('Tarif dan jadwal dikonfirmasi pengelola.', 'Rates and schedules are confirmed by staff.')}</p>
                  <Dialog>
                    <DialogTrigger className="sl-campus-detail-open">{tr('Lihat fasilitas dan ketentuan', 'View facilities and terms')} <ArrowUpRight size={17} aria-hidden="true" /></DialogTrigger>
                    <DialogContent className="sl-campus-info-dialog" style={{ width: 'min(720px, calc(100vw - 32px))', maxWidth: 'none', maxHeight: 'calc(100dvh - 32px)' }}>
                      <DialogHeader>
                        <DialogTitle>{selectedResult.venue.name}</DialogTitle>
                        <DialogDescription>{tr('Fasilitas dan ketentuan', 'Facilities and terms')} {mode === 'student' ? tr('peminjaman mahasiswa', 'for student bookings') : tr('sewa umum', 'for public rentals')}.</DialogDescription>
                      </DialogHeader>
                      <div className="sl-campus-info-content">
                <div className="sl-campus-venue-links">
                  <a href={selectedResult.venue.information} target="_blank" rel="noreferrer">
                    {tr('Informasi resmi', 'Official information')} {selectedResult.venue.abbreviation} <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                </div>
                {mappedTerrasRooms.length > 0 && <section className="sl-campus-facilities" aria-label={`Fasilitas ${selectedResult.venue.abbreviation}`}>
                  <div className="sl-campus-facilities-heading"><div><span>{tr('Data fasilitas dari TERRAS', 'Facility data from TERRAS')}</span><h3>{tr('Fasilitas di', 'Facilities at')} {selectedResult.venue.abbreviation}</h3></div><strong>{mappedTerrasRooms.length} {tr('ruang', 'rooms')}</strong></div>
                  <ul className="sl-campus-facility-list">{mappedTerrasRooms.map(room => <li key={room.id}><span>{room.name}</span><small><strong>{room.capacity.toLocaleString('id-ID')}</strong> {tr('orang', 'people')}</small></li>)}</ul>
                  <p className="sl-campus-facility-note">{tr('Izin penggunaan dan jadwal perlu dikonfirmasi kepada pengelola.', 'Permission and schedules must be confirmed with staff.')}</p>
                </section>}
                {!mappedTerrasRooms.length && <p>{tr('Daftar fasilitas belum tersedia di TERRAS. Periksa informasi resmi gedung.', 'A facility list is not yet available in TERRAS. Check the official building information.')}</p>}
                {referenceOnly ? <><h3>{selectedResult.venue.name}</h3><p>Fasilitas di atas adalah referensi dari TERRAS. Periksa jadwal dan tata cara peminjaman di sana; pengajuan fasilitas olahraga belum diproses melalui formulir SmartLend.</p></> : mode === 'student' ? <>
                  <h3>{tr('Peminjaman untuk mahasiswa', 'Student bookings')}</h3>
                  <p>{tr('Ajukan kegiatan kampus tanpa pembayaran. Siapkan KTM dan proposal kegiatan jika ada.', 'Request a room for campus activities at no charge. Have your student ID and event proposal ready, if available.')}</p>
                  {selectedResult.venue.id === 'tult' && <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"><strong>Kelas TULT yang dapat diajukan</strong><ol className="mt-2 list-inside list-decimal space-y-1"><li>TULT-06-07 · Lantai 6 · 40 orang</li><li>TULT-06-09 · Lantai 6 · 40 orang</li><li>TULT-06-10 · Lantai 6 · 40 orang</li></ol><p className="mt-2 text-xs text-slate-600">Data prototipe; ketersediaan terhadap jadwal kuliah dikonfirmasi pengelola.</p></div>}
                </> : selectedResult.venue.id === 'btp' ? <>
                  <h3>{tr('Tarif sewa umum BTP', 'BTP public rental rate')}</h3>
                  <p><strong>Rp2.700.000 / {tr('hari', 'day')}</strong> · Smart Meeting Room Sound &amp; Display.</p>
                  <p>{tr('Tarif paket tercantum di situs BTP. Konfirmasi ketersediaan dan tarif akhir kepada pengelola.', 'The package rate is listed on the BTP website. Confirm availability and the final rate with staff.')}</p>
                </> : <>
                  <h3>{tr('Ruangan untuk umum', 'Rooms for public rental')}</h3>
                  <p><strong>{tr('Tarif sewa:', 'Rental rate:')}</strong> {tr('Dikonfirmasi pengelola setelah permohonan ditinjau. Jumlah dan petunjuk pembayaran disampaikan melalui kontak yang Anda isi.', 'Confirmed by staff after reviewing your request. The amount and payment instructions will be sent to your contact details.')}</p>
                  {selectedResult.venue.publicRoomIds.length > 0 && loading ? <p role="status">Memuat katalog ruangan…</p>
                    : selectedResult.venue.publicRoomIds.length > 0 && error ? <p role="status">Katalog ruangan belum dapat ditampilkan.</p>
                    : !selectedResult.publicRooms.length ? <p>Tarif dan jadwal {selectedResult.venue.abbreviation} perlu dikonfirmasi kepada pengelola.</p>
                    : !selectedResult.matches.length ? <p>Tidak ada ruangan yang sesuai dengan filter.</p>
                    : <ul className="sl-campus-room-list">{selectedResult.matches.map(room => <li key={room.id_ruangan}>
                      <button type="button" aria-pressed={roomId === room.id_ruangan} onClick={() => {
                        changeCamera(selectedResult.venue.id);
                        setRoomId(room.id_ruangan);
                      }}>{room.nama_ruangan}</button>
                    </li>)}</ul>}
                </>}
                {!!facilities?.length && <>
                  <h3>{tr('Fasilitas tetap', 'Fixed facilities')}</h3>
                  <ul className="sl-campus-room-list">{facilities.map(facility =>
                    <li key={facility.id_barang}>{facility.nama_barang} · {facility.jumlah} {facility.satuan}</li>)}</ul>
                </>}
                {selectedRoom && <div className="sl-campus-room-detail">
                  <h4>{selectedRoom.nama_ruangan}</h4>
                  <p>{selectedRoom.lokasi} · {tr('Kapasitas', 'Capacity')} {selectedRoom.kapasitas} {tr('orang', 'people')}</p>
                  <Dialog>
                    <DialogTrigger className="sl-campus-schedule">{tr('Lihat jadwal tercatat', 'View recorded schedule')}</DialogTrigger>
                    <DialogContent className="overflow-y-auto bg-white p-4 sm:p-6"
                      style={{ width: 'min(960px, calc(100vw - 32px))', maxWidth: 'none', maxHeight: 'calc(100dvh - 32px)' }}>
                      <DialogHeader className="pr-8">
                        <DialogTitle>{tr('Jadwal', 'Schedule for')} {selectedRoom.nama_ruangan}</DialogTitle>
                        <DialogDescription>{tr('Ketersediaan perlu dikonfirmasi kepada pengelola.', 'Availability must be confirmed with staff.')}</DialogDescription>
                      </DialogHeader>
                      <ScheduleContainer room={selectedRoom} />
                    </DialogContent>
                  </Dialog>
                </div>}
                      </div>
                    </DialogContent>
                  </Dialog>
                  <section className="sl-campus-process" aria-labelledby="campus-process-title">
                    <div className="sl-campus-process-heading">
                      <div>
                        <span className="sl-campus-process-kicker">{tr('Alur pengajuan', 'Request flow')}</span>
                        <h4 id="campus-process-title">{tr('Yang terjadi setelah kamu mengajukan', 'What happens after you submit')}</h4>
                      </div>
                      <span className="sl-campus-process-mode">{mode === 'student' ? tr('Pinjam mahasiswa', 'Student booking') : tr('Sewa umum', 'Public rental')}</span>
                    </div>
                    <ol className="sl-campus-process-list">
                      <li>
                        <span className="sl-campus-process-index" aria-hidden="true">01</span>
                        <span><strong>{tr('Lengkapi data', 'Complete details')}</strong><small>{tr('Isi kontak, kegiatan, proposal, identitas, dan jadwal.', 'Enter contact, activity, proposal, identity, and schedule details.')}</small></span>
                      </li>
                      <li>
                        <span className="sl-campus-process-index" aria-hidden="true">02</span>
                        <span><strong>{tr('Menunggu pemeriksaan', 'Under review')}</strong><small>{tr('Pengelola memeriksa kelengkapan dan jadwal ruang.', 'Staff review the request and room schedule.')}</small></span>
                      </li>
                      <li>
                        <span className="sl-campus-process-index" aria-hidden="true">03</span>
                        <span><strong>{tr('Terima konfirmasi', 'Receive confirmation')}</strong><small>{referenceOnly ? tr('Jadwal dan izin dilanjutkan melalui TERRAS.', 'Schedules and permissions continue through TERRAS.') : tr('Tarif dan keputusan disampaikan melalui kontakmu.', 'Rates and decisions are sent through your contact details.')}</small></span>
                      </li>
                    </ol>
                    <p className="sl-campus-process-note">{mode === 'student'
                      ? tr('Pengajuan diproses setelah data dan dokumen lengkap.', 'Your request is processed after the details and documents are complete.')
                      : tr('Pengajuan belum menjadi reservasi sebelum disetujui pengelola.', 'A request is not a reservation until it is approved by staff.')}</p>
                  </section>
                </div>
            </div>}
            {selectedResult && <div className="sl-campus-panel-action">
              {referenceOnly ? <a className="sl-campus-demo-button" href="https://logas.id/booking/guest" target="_blank" rel="noopener noreferrer">{actionLabel}</a>
                : selectedResult.venue.id === 'btp' ? <a className="sl-campus-demo-button" href={selectedResult.venue.information} target="_blank" rel="noopener noreferrer">{actionLabel}</a>
                : <RoomRentalDemo key={selectedResult.venue.id + ':' + mode} venue={selectedResult.venue.id} label={selectedResult.venue.abbreviation}
                    actionLabel={actionLabel}
                    mode={mode} available={intake && intake.enabled && (mode === 'student' ? intake.studentDocuments
                      : selectedResult.venue.id === 'tuch' || intake.sharedVenues)} />}
            </div>}
            <a className="sl-campus-official-map" href={campusMap} target="_blank" rel="noreferrer">{tr('Denah resmi kampus', 'Official campus map')} <ArrowUpRight size={16} aria-hidden="true" /></a>
          </div>
        </aside>
      </section>
    </div>
  </div>;
}
