/**
 * SmartLend estimates for public room rentals. These are not official
 * Telkom University rates; the manager confirms the final rate.
 */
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

const btpSmartMeetingTariff = 2_700_000;

export function estimatedRoomTariff({ venueId, code, name } = {}) {
  if (venueId === 'btp') {
    const packageName = String(code ?? '') + ' ' + String(name ?? '');
    return /smart\s*meeting/i.test(packageName) ? btpSmartMeetingTariff : null;
  }

  if (venueId === 'sport') {
    if (sportTariffs[code]) return sportTariffs[code];
    const roomName = String(name ?? '').toLocaleLowerCase('id');
    if (roomName.includes('futsal')) return sportTariffs['SPORT-FUTSAL'];
    if (roomName.includes('basket')) return sportTariffs['SPORT-BASKET'];
    if (roomName.includes('voli') || roomName.includes('volley')) return sportTariffs['SPORT-VOLLEY'];
    return null;
  }

  if (flatVenueTariffs[venueId]) return flatVenueTariffs[venueId];
  const facility = (String(venueId ?? '') + ' ' + String(code ?? '') + ' ' + String(name ?? '')).toLocaleLowerCase('id');
  if (facility.includes('tuch') || facility.includes('convention hall')) return flatVenueTariffs.tuch;
  if (facility.includes('gsg') || facility.includes('gedung serba guna')) return flatVenueTariffs.gsg;
  if (facility.includes('selaru') || facility.includes('aula fit')) return flatVenueTariffs.selaru;
  if (facility.includes('kawalusu') || facility.includes('aula fks')) return flatVenueTariffs.kawalusu;
  if (facility.includes('damar')) return flatVenueTariffs.damar;
  if (facility.includes('studentcenter') || facility.includes('badminton')) return flatVenueTariffs.studentcenter;
  if (facility.includes('tennis')) return flatVenueTariffs.tennis;
  return null;
}

export function publicVenueTariffSummary(venueId) {
  if (venueId === 'sport') {
    return { kind: 'from', amount: Math.min(...Object.values(sportTariffs)) };
  }
  if (venueId === 'btp') {
    return { kind: 'package', amount: btpSmartMeetingTariff };
  }
  if (venueId === 'studentcenter' && flatVenueTariffs.studentcenter) {
    return { kind: 'per-room', amount: flatVenueTariffs.studentcenter };
  }
  if (venueId === 'tennis' && flatVenueTariffs.tennis) {
    return { kind: 'per-room', amount: flatVenueTariffs.tennis };
  }
  const amount = flatVenueTariffs[venueId];
  return amount ? { kind: 'flat', amount } : null;
}

// Keep existing importers compatible while new UI uses the estimate-specific name.
export const officialRoomTariff = estimatedRoomTariff;

export function roomTariffIsDeferred(venueId) {
  return venueId === 'btp';
}
