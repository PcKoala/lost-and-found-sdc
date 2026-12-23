// SDC staff dashboard: counts, "Needs action" list and the staff actions.
import { http, withQuery } from './http.js';
import { emitDataChange } from './events.js';

export const getDashboardStats = () => http('/api/admin/stats');

// All lost reports with the reporter's details (staff only). Filters: status, id_kategori, q.
export const getLostReports = ({ status = '', id_kategori = '', q = '' } = {}) =>
  http(withQuery('/api/admin/lost-reports', { status, id_kategori, q: q.trim() }));

export const getActionItems = () => http('/api/admin/tasks');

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

export const markLostFound = (id) => act(`/lost-reports/${id}/found`);
export const returnLostItem = (id) => act(`/lost-reports/${id}/return`);

// Approve also rejects other open claims on the same item.
export const approveClaim = (id) => act(`/claims/${id}/approve`);
export const rejectClaim = (id) => act(`/claims/${id}/reject`);
export const markCollected = (id) => act(`/claims/${id}/collect`);
