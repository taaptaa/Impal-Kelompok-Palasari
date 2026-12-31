/** Public room choices shown before the SmartLend rental form. Capacities follow the facility reference data. */
export const publicRoomRequestOptions = Object.freeze({
  gsg: Object.freeze([
    Object.freeze({ code: 'GSG-AULA-BESAR-LT1', name: 'Aula Besar Lt 1 (Auditorium)', capacity: 800 }),
  ]),
  btp: Object.freeze([
    Object.freeze({ code: 'BTP-MULMED-A', name: 'Ruang MULMED Ged. A', capacity: 60 }),
    Object.freeze({ code: 'BTP-MULMED-C', name: 'Ruang MULMED Ged. C', capacity: 80 }),
  ]),
  sport: Object.freeze([
    Object.freeze({ code: 'SPORT-FUTSAL', name: 'Lapangan Futsal', capacity: 50 }),
    Object.freeze({ code: 'SPORT-VOLLEY', name: 'Lapangan Volley', capacity: 50 }),
    Object.freeze({ code: 'SPORT-BASKET', name: 'Lapangan Basket', capacity: 50 }),
  ]),
  studentcenter: Object.freeze([
    Object.freeze({ code: 'STUDENTCENTER-BADMINTON-A', name: 'Lapangan Bulutangkis A', capacity: 12 }),
    Object.freeze({ code: 'STUDENTCENTER-BADMINTON-B', name: 'Lapangan Bulutangkis B', capacity: 12 }),
  ]),
  tennis: Object.freeze([
    Object.freeze({ code: 'TENNIS-A', name: 'Lapangan Tennis A', capacity: 10 }),
    Object.freeze({ code: 'TENNIS-B', name: 'Lapangan Tennis B', capacity: 10 }),
  ]),
});

/** Room choices allowed for student bookings. Shared facilities reuse the same rooms in both modes. */
export const studentRoomRequestOptions = Object.freeze({
  btp: publicRoomRequestOptions.btp,
  gsg: Object.freeze([
    Object.freeze({ code: 'GSG-AULA-BESAR-LT1', name: 'Aula Besar Lt 1 (Auditorium)', capacity: 800 }),
    Object.freeze({ code: 'GSG-LAPANGAN-UPACARA', name: 'Lapangan Upacara', capacity: 3000 }),
  ]),
  sport: publicRoomRequestOptions.sport,
  studentcenter: publicRoomRequestOptions.studentcenter,
  tennis: publicRoomRequestOptions.tennis,
});
