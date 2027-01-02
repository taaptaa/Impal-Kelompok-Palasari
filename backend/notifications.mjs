const relevantNotifications = `(
  n.pesan LIKE 'Pengajuan barang baru:%' OR
  n.pesan LIKE 'Peminjaman barang disetujui:%'
)`;

export function notifyRole(db, role, loanId, message, at = new Date().toISOString()) {
  const recipients = db.prepare("SELECT id_pengguna FROM pengguna WHERE peran=? AND aktif=1 ORDER BY id_pengguna").all(role);
  if (!recipients.length) return 0;
  let nextId = Number(db.prepare('SELECT COALESCE(MAX(id_notifikasi),0)+1 AS nextId FROM notifikasi').get().nextId);
  const insert = db.prepare('INSERT INTO notifikasi(id_notifikasi,id_pengguna,id_peminjaman,pesan,dibuat_pada,dibaca) VALUES(?,?,?,?,?,0)');
  for (const recipient of recipients) insert.run(nextId++, recipient.id_pengguna, loanId, message, at);
  return recipients.length;
}

export class StaffNotificationService {
  constructor(db) { this.db = db; }

  list(userId) {
    return this.db.prepare(`
      SELECT n.id_notifikasi AS id,n.id_peminjaman AS loanId,p.kode_peminjaman AS number,
        n.pesan AS message,n.dibuat_pada AS createdAt,n.dibaca AS read
      FROM notifikasi n JOIN peminjaman p USING (id_peminjaman)
      WHERE n.id_pengguna=? AND ${relevantNotifications}
      ORDER BY n.id_notifikasi DESC LIMIT 30
    `).all(userId).map(row => ({
      ...row,
      title: row.message.startsWith('Pengajuan barang baru:') ? 'Pengajuan barang baru' : 'Peminjaman barang disetujui',
      read: !!row.read,
    }));
  }

  markRead(userId, notificationId) {
    if (!Number.isSafeInteger(notificationId) || notificationId < 1) return false;
    const notification = this.db.prepare(`
      SELECT 1 FROM notifikasi n WHERE n.id_notifikasi=? AND n.id_pengguna=? AND ${relevantNotifications}
    `).get(notificationId, userId);
    if (!notification) return false;
    this.db.prepare('UPDATE notifikasi SET dibaca=1 WHERE id_notifikasi=? AND id_pengguna=?').run(notificationId, userId);
    return true;
  }
}
