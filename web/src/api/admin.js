// SDC staff dashboard: counts, "Needs action" list and the staff actions.
import { http, withQuery } from './http.js';
import { emitDataChange } from './events.js';

export const getDashboardStats = () => http('/api/admin/stats');

// All lost reports with the reporter's details (staff only). Filters: status, id_kategori, q.
export const getLostReports = ({ status = '', id_kategori = '', q = '' } = {}) =>
  http(withQuery('/api/admin/lost-reports', { status, id_kategori, q: q.trim() }));

// Stored items that a lost report can be matched with (same category first).
export const getMatchCandidates = (id_laporan_hilang) => http(`/api/admin/lost-reports/${id_laporan_hilang}/candidates`);

// Match suggestions staff rejected. Kept only in this tab's memory (not in the ERD, so no
// table): they come back after a page refresh. Accepted limitation for now.
const dismissed = new Set();

export async function getActionItems() {
  const tasks = await http('/api/admin/tasks');
  return tasks.filter((t) => t.type !== 'match' || !dismissed.has(t.key));
}

export async function dismissMatch(id_laporan_hilang, id_barang) {
  dismissed.add(`match-${id_laporan_hilang}-${id_barang}`);
  emitDataChange();
}

// Staff actions. The server checks the status change, runs it in one transaction and
// records the staff member from the login.
async function act(path, body) {
  const result = await http(`/api/admin${path}`, { method: 'POST', body: body ?? {} });
  emitDataChange();
  return result;
}

// Accept: the report becomes a stored item (with its photo).
export const acceptFoundReport = (id) => act(`/found-reports/${id}/accept`);
export const rejectFoundReport = (id) => act(`/found-reports/${id}/reject`);

// Match the lost report with the item. The owner is notified IN THE APP ONLY (My Status
// shows the match with a "Submit a claim" link); no email or WhatsApp is sent.
export const notifyOwner = (id_laporan_hilang, id_barang) => act('/matches', { id_laporan_hilang, id_barang });

// Approve also rejects other open claims on the same item.
export const approveClaim = (id) => act(`/claims/${id}/approve`);
export const rejectClaim = (id) => act(`/claims/${id}/reject`);
export const markCollected = (id) => act(`/claims/${id}/collect`);
