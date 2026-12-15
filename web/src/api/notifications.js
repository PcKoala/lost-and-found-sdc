// Number on the bell in the header.
import { getActionItems } from './admin.js';
import { getMyStatus } from './claims.js';

export async function getNotificationCount(role) {
  if (role === 'staff') return (await getActionItems()).length;
  const { claims, lostReports } = await getMyStatus();
  const matched = lostReports.filter((l) => l.status_laporan === 'cocok').length;
  const readyToCollect = claims.filter((k) => k.status_klaim === 'disetujui' && !k.tanggal_serah_terima).length;
  return matched + readyToCollect;
}
