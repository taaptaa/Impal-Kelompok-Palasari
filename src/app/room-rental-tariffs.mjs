const flatVenueTariffs = Object.freeze({
  tuch: 35_000_000,
  gsg: 18_000_000,
  selaru: 15_000_000,
  damar: 5_000_000,
  kawalusu: 5_000_000,
  studentcenter: 100_000,
  tennis: 150_000,
});

const sportTariffs = Object.freeze({
  'SPORT-FUTSAL': 250_000,
  'SPORT-BASKET': 250_000,
  'SPORT-VOLLEY': 175_000,
});

export function officialRoomTariff({ venueId, code, name } = {}) {
  if (venueId === 'btp') return null;
  if (venueId === 'sport') {
    if (sportTariffs[code]) return sportTariffs[code];
    const room = String(name ?? '').toLocaleLowerCase('id');
    if (room.includes('futsal')) return sportTariffs['SPORT-FUTSAL'];
    if (room.includes('basket')) return sportTariffs['SPORT-BASKET'];
    if (room.includes('voli') || room.includes('volley')) return sportTariffs['SPORT-VOLLEY'];
    return null;
  }
  if (flatVenueTariffs[venueId]) return flatVenueTariffs[venueId];
  const facility = `${venueId ?? ''} ${code ?? ''} ${name ?? ''}`.toLocaleLowerCase('id');
  if (facility.includes('tuch') || facility.includes('convention hall')) return flatVenueTariffs.tuch;
  if (facility.includes('gsg') || facility.includes('gedung serba guna')) return flatVenueTariffs.gsg;
  if (facility.includes('selaru') || facility.includes('aula fit')) return flatVenueTariffs.selaru;
  if (facility.includes('kawalusu') || facility.includes('aula fks')) return flatVenueTariffs.kawalusu;
  if (facility.includes('damar')) return flatVenueTariffs.damar;
  if (facility.includes('studentcenter') || facility.includes('badminton')) return flatVenueTariffs.studentcenter;
  if (facility.includes('tennis')) return flatVenueTariffs.tennis;
  return null;
}

export function roomTariffIsDeferred(venueId) {
  return venueId === 'btp';
}
