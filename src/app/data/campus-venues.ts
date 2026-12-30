import { roomRequestModes } from '../room-request-modes.mjs';

export type VenueId = 'tuch' | 'tult' | 'btp' | 'damar' | 'gsg' | 'sport' | 'studentcenter' | 'tennis' | 'kawalusu' | 'selaru';
export type RoomRequestMode = 'public' | 'student';

interface CampusVenue {
  id: VenueId;
  abbreviation: string;
  name: string;
  building: string;
  osmId: number;
  position: [number, number];
  publicRoomIds: readonly number[];
  information: string;
  googleMaps: string;
  modes: readonly RoomRequestMode[];
  requestRoomId?: number;
  pinHeight: number;
}

export const tuch: CampusVenue = {
  id: 'tuch',
  abbreviation: 'TUCH',
  name: 'Telkom University Convention Hall',
  building: 'Gedung Benggala',
  osmId: 359378607,
  position: [221, -201],
  publicRoomIds: [] as readonly number[],
  information: 'https://telkomuniversity.ac.id/en/telkom-university-convention-hall/',
  googleMaps: 'https://www.google.com/maps/search/?api=1&query=Telkom+University+Convention+Hall%2C+Jl.+Telekomunikasi+No.+20%2C+Sukapura%2C+Dayeuhkolot%2C+Kabupaten+Bandung',
  modes: roomRequestModes.tuch,
  requestRoomId: 9101,
  pinHeight: 28,
};

export const tult: CampusVenue = {
  id: 'tult',
  abbreviation: 'TULT',
  name: 'Telkom University Landmark Tower',
  building: 'Gedung perkuliahan',
  osmId: 1257717375,
  position: [-99, -494],
  publicRoomIds: [],
  information: 'https://mee.telkomuniversity.ac.id/fasilitas-perkuliahan/',
  googleMaps: 'https://www.google.com/maps/search/?api=1&query=Telkom+University+Landmark+Tower%2C+Sukapura%2C+Bandung',
  modes: roomRequestModes.tult,
  requestRoomId: 9102,
  pinHeight: 82,
};

const mapsSearch = (name: string) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(name);
const btp: CampusVenue = {
  id: 'btp', abbreviation: 'BTP', name: 'Bandung Techno Park', building: 'Ruang rapat dan perkantoran',
  osmId: 616273504, position: [141, -325], publicRoomIds: [],
  information: 'https://btp.telkomuniversity.ac.id/landing/business-operation-and-support/',
  googleMaps: mapsSearch('Bandung Techno Park Telkom University'),
  modes: roomRequestModes.btp, pinHeight: 17,
};
const damar: CampusVenue = {
  id: 'damar', abbreviation: 'Damar', name: 'Gedung Damar', building: 'Auditorium · Gedung K',
  osmId: 1293369802, position: [106, 170], publicRoomIds: [],
  information: 'https://telkomuniversity.ac.id/en/gedung-k-damar/',
  googleMaps: mapsSearch('Gedung Damar (K) Telkom University'),
  modes: roomRequestModes.damar, requestRoomId: 9103, pinHeight: 15,
};
const gsg: CampusVenue = {
  id: 'gsg', abbreviation: 'GSG', name: 'Gedung Serba Guna', building: 'Gedung Pelampong · Gedung H',
  osmId: 193240902, position: [147, 345], publicRoomIds: [],
  information: 'https://telkomuniversity.ac.id/en/fasilitas-kamus/',
  googleMaps: mapsSearch('Gedung Serba Guna (GSG) Telkom University'),
  modes: roomRequestModes.gsg, requestRoomId: 9104, pinHeight: 15,
};

const sport: CampusVenue = {
  id: 'sport', abbreviation: 'Sport Center', name: 'Telkom University Sport Center',
  building: 'Lapangan Futsal · Basket · Volley', osmId: 1293369790,
  position: [-32, -190], publicRoomIds: [],
  information: 'https://logas.id/booking/guest',
  googleMaps: mapsSearch('Telkom University Sport Center Dayeuhkolot'),
  modes: roomRequestModes.sport, pinHeight: 10,
};

const studentcenter: CampusVenue = {
  id: 'studentcenter', abbreviation: 'Student Center', name: 'Telkom University Student Center',
  building: 'Lapangan Bulutangkis A · B', osmId: 359378614,
  position: [45, 442], publicRoomIds: [],
  information: 'https://logas.id/booking/guest',
  googleMaps: mapsSearch('Student Center Telkom University Bandung'),
  modes: roomRequestModes.studentcenter, pinHeight: 13,
};

const tennis: CampusVenue = {
  id: 'tennis', abbreviation: 'Tennis Hall', name: 'Lapangan Tennis Telkom University',
  building: 'Lapangan Tennis A · B', osmId: -2,
  position: [96, 445], publicRoomIds: [],
  information: 'https://logas.id/booking/guest',
  googleMaps: mapsSearch('Lapangan Tennis Telkom University Dayeuhkolot'),
  modes: roomRequestModes.tennis, pinHeight: 3,
};

const kawalusu: CampusVenue = {
  id: 'kawalusu', abbreviation: 'Kawalusu', name: 'Gedung Kawalusu',
  building: 'Aula FKS · Lantai 5', osmId: 197341484, position: [397, -168], publicRoomIds: [],
  information: mapsSearch('Gedung Kawalusu Telkom University'),
  googleMaps: mapsSearch('Gedung Kawalusu Telkom University'),
  modes: roomRequestModes.kawalusu, requestRoomId: 9109, pinHeight: 17,
};

const selaru: CampusVenue = {
  id: 'selaru', abbreviation: 'Selaru', name: 'Gedung Selaru',
  building: 'Aula FIT · Lantai 4', osmId: 196663976, position: [390, -20], publicRoomIds: [],
  information: mapsSearch('Gedung Selaru Telkom University'),
  googleMaps: mapsSearch('Gedung Selaru Telkom University'),
  modes: roomRequestModes.selaru, requestRoomId: 9110, pinHeight: 17,
};

export const campusVenues = [tuch, btp, tult, damar, gsg, sport, studentcenter, tennis, kawalusu, selaru];

export const campusMap = 'https://telkomuniversity.ac.id/wp-content/uploads/2024/08/Buku-Saku-Mahasiswa-Baru-2023_compressed.pdf#page=12';

export const campusLandmarks = [
  { name: 'Gedung Bangkit', x: 161, y: 65, height: 9 },
];
