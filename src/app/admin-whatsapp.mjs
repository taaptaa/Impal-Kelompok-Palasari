import { officialRoomTariff } from './room-rental-tariffs.mjs';

function internationalPhone(phone) {
  const raw = phone?.trim();
  if (!raw || !/^\+?[0-9 ().-]+$/.test(raw)) return null;

  let digits = raw.replace(/[^0-9]/g, '');
  if (!raw.startsWith('+')) {
    if (/^08/.test(digits)) digits = `62${digits.slice(1)}`;
    else if (/^8/.test(digits)) digits = `62${digits}`;
    else if (!/^628/.test(digits)) return null;
  }
  if (digits.startsWith('62') && !/^628[0-9]{7,11}$/.test(digits)) return null;
  return /^[1-9][0-9]{7,14}$/.test(digits) ? digits : null;
}

export const formatRoomTariff = tariff => 'Rp' + new Intl.NumberFormat('id-ID').format(tariff);
export const SMARTLEND_OPERATIONAL_MAP_URL = 'https://www.google.com/maps/place/Masjid+Syamsul+%27Ulum,+Telkom+University/@-6.9762679,107.631758,213m/data=!3m1!1e3!4m6!3m5!1s0x2e68e9ae37697087:0x51667d11fb745888!8m2!3d-6.9758138!4d107.6322573!16s%2Fg%2F12hrb_g11?entry=ttu';
export const SMARTLEND_OFFICIAL_PAYMENT_METHODS = Object.freeze([
  Object.freeze({ name: 'OVO', label: 'Nomor OVO', account: '082110048363' }),
  Object.freeze({ name: 'SeaBank', label: 'Nomor rekening SeaBank', account: '901816141837' }),
]);
export function officialRoomPaymentInstruction() {
  return `Pembayaran resmi SmartLend melalui ${SMARTLEND_OFFICIAL_PAYMENT_METHODS.map(method => `${method.label} ${method.account}`).join(' atau ')}.`;
}

export function whatsappDecisionLink({ phone, number, status, rejectionReason, room }) {
  if (status !== 'disetujui' && status !== 'ditolak') return null;
  const recipient = internationalPhone(phone);
  if (!recipient) return null;

  const approved = status === 'disetujui';
  const reason = approved ? '' : rejectionReason?.trim();
  const subject = room?.requestMode === 'public' ? 'sewa ruangan' : room ? 'peminjaman ruangan mahasiswa' : 'peminjaman barang';
  const tariff = room?.tariff ?? (room?.requestMode === 'public'
    ? officialRoomTariff({venueId:room.venueId,code:room.code,name:room.name})
    : null);
  if (approved && room?.requestMode === 'public' && tariff === null) return null;
  const paymentInstruction = officialRoomPaymentInstruction();
  const followUp = room
    ? [
        room.requestMode === 'public' ? `Tarif katalog sewa untuk satu kali pemakaian: ${formatRoomTariff(tariff)}.` : '',
        room.requestMode === 'public'
          ? paymentInstruction
          : 'Silakan datang ke Kantor Operasional SmartLend sesuai jadwal yang disetujui untuk konfirmasi akses ruangan.',
        `Lokasi Kantor Operasional SmartLend (Google Maps): ${SMARTLEND_OPERATIONAL_MAP_URL}`,
      ]
    : [
        'Petugas Gudang akan menyiapkan barang yang tercantum dalam pengajuan. Mohon tunggu konfirmasi dari Petugas bahwa barang sudah siap sebelum datang untuk pengambilan.',
        `Setelah menerima konfirmasi kesiapan, silakan datang ke Gudang Operasional SmartLend dan sebutkan nomor pengajuan ${number}. Lokasi (Google Maps): ${SMARTLEND_OPERATIONAL_MAP_URL}`,
      ];
  const message = [
    'Yth. Bapak/Ibu Peminjam,',
    `Kami dari Tim SmartLend Telkom University menyampaikan bahwa pengajuan ${subject} dengan nomor ${number} telah ${status} setelah ditinjau oleh Admin SmartLend.`,
    room ? `Ruangan: ${room.name}\nJadwal: ${room.period}` : '',
    reason ? `Alasan penolakan yang tercatat: ${reason}` : '',
    ...(approved ? followUp : [`Apabila Bapak/Ibu masih memerlukan ${room ? 'ruangan' : 'barang'}, silakan mengajukan permohonan baru melalui SmartLend setelah meninjau kembali kebutuhan, jadwal, dan kelengkapan pengajuan.`]),
    'Jika ada pertanyaan, Bapak/Ibu dapat membalas pesan ini dengan menyertakan nomor pengajuan.',
    'Terima kasih atas perhatian Bapak/Ibu.\n\nHormat kami,\nTim SmartLend',
  ].filter(Boolean).join('\n\n');
  return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
}

export function whatsappPreparationIssueLink({phone,number,outcome,note,items}) {
  const recipient=internationalPhone(phone);
  if(!recipient||!['lanjut','dibatalkan'].includes(outcome)||!note?.trim()||!Array.isArray(items)||!items.length)return null;
  const followUp=outcome==='lanjut'
    ? 'Pengajuan tetap disetujui. Petugas Gudang akan mengabari setelah barang siap; mohon tunggu konfirmasi sebelum mengambil barang.'
    : 'Pengajuan ini dibatalkan karena kendala persiapan. Jika masih memerlukan barang, silakan ajukan kembali setelah kebutuhan dan jadwal diperiksa.';
  const message=[
    'Yth. Peminjam SmartLend,',
    `Kami menindaklanjuti kendala persiapan pada pengajuan barang ${number}.`,
    ...items.map(item=>`${item.name}: ${item.good} layak disiapkan, ${item.damaged} rusak, ${item.shortfall} belum dapat disiapkan.${item.note?` Catatan Gudang: ${item.note}`:''}`),
    `Tindak lanjut Admin: ${note.trim()}`,
    followUp,
    `Untuk pertanyaan, balas pesan ini dengan nomor pengajuan ${number}.`,
    'Terima kasih.\n\nTim SmartLend Telkom University',
  ].join('\n\n');
  return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
}
