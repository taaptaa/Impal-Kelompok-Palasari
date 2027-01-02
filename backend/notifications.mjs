const relevantNotifications = `(
  n.pesan LIKE 'Pengajuan barang baru:%' OR
  n.pesan LIKE 'Peminjaman barang disetujui:%' OR
  n.pesan LIKE 'Kendala persiapan barang:%'
)`;
import { getRow,getRows,isPostgres,runStatement } from './db.mjs';

export async function notifyRole(db, role, loanId, message, at = new Date().toISOString()) {
  const recipients = await getRows(db,"SELECT id_pengguna FROM pengguna WHERE peran=? AND aktif=1 ORDER BY id_pengguna",role);
  if (!recipients.length) return 0;
  if (isPostgres(db)) {
    for (const recipient of recipients) await runStatement(db,'INSERT INTO notifikasi(id_pengguna,id_peminjaman,pesan,dibuat_pada,dibaca) VALUES(?,?,?,?,0)',recipient.id_pengguna,loanId,message,at);
  } else {
    let nextId = Number((await getRow(db,'SELECT COALESCE(MAX(id_notifikasi),0)+1 AS nextId FROM notifikasi')).nextId);
    for (const recipient of recipients) await runStatement(db,'INSERT INTO notifikasi(id_notifikasi,id_pengguna,id_peminjaman,pesan,dibuat_pada,dibaca) VALUES(?,?,?,?,?,0)',nextId++,recipient.id_pengguna,loanId,message,at);
  }
  return recipients.length;
}

export class StaffNotificationService {
  constructor(db) { this.db = db; }

  async list(userId) {
    return (await getRows(this.db,`
      SELECT n.id_notifikasi AS id,n.id_peminjaman AS loanId,p.kode_peminjaman AS number,
        n.pesan AS message,n.dibuat_pada AS createdAt,n.dibaca AS read
      FROM notifikasi n JOIN peminjaman p USING (id_peminjaman)
      WHERE n.id_pengguna=? AND ${relevantNotifications}
      ORDER BY n.id_notifikasi DESC LIMIT 30
    `,userId)).map(row => ({
      ...row,
      title: row.message.startsWith('Pengajuan barang baru:') ? 'Pengajuan barang baru'
        : row.message.startsWith('Kendala persiapan barang:') ? 'Kendala persiapan barang' : 'Peminjaman barang disetujui',
      read: !!row.read,
    }));
  }

  async markRead(userId, notificationId) {
    if (!Number.isSafeInteger(notificationId) || notificationId < 1) return false;
    const notification = await getRow(this.db,`
      SELECT 1 FROM notifikasi n WHERE n.id_notifikasi=? AND n.id_pengguna=? AND ${relevantNotifications}
    `,notificationId, userId);
    if (!notification) return false;
    await runStatement(this.db,'UPDATE notifikasi SET dibaca=1 WHERE id_notifikasi=? AND id_pengguna=?',notificationId, userId);
    return true;
  }
}
