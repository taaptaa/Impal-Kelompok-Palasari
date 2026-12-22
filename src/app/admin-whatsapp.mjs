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

export function whatsappDecisionLink({ phone, number, status, rejectionReason, room }) {
  if (status !== 'disetujui' && status !== 'ditolak') return null;
  const recipient = internationalPhone(phone);
  if (!recipient) return null;

  const approved = status === 'disetujui';
  const reason = approved ? '' : rejectionReason?.trim();
  const subject = room?.requestMode === 'public' ? 'sewa ruangan' : room ? 'peminjaman ruangan mahasiswa' : 'peminjaman barang';
  const followUp = room
    ? [
        room.requestMode === 'public' && room.tariff != null ? `Tarif sewa yang telah dikonfirmasi: ${formatRoomTariff(room.tariff)}.` : '',
        room.requestMode === 'public'
          ? room.paymentInstruction || (room.tariff == null
            ? 'Mohon menunggu konfirmasi tarif dan petunjuk pembayaran resmi dari pengelola sebelum melakukan pembayaran.'
            : 'Mohon lakukan pembayaran setelah pengelola menyampaikan petunjuk pembayaran resmi.')
          : 'Silakan berkoordinasi dengan pengelola terkait penggunaan ruangan sesuai jadwal yang disetujui.',
      ]
    : ['Petugas Gudang akan menyiapkan barang yang tercantum dalam pengajuan. Mohon menunggu konfirmasi kesiapan barang sebelum datang untuk pengambilan.'];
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
