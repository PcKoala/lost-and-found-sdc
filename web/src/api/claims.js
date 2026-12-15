// Claims and the student's "My Status" overview.
import { http } from './http.js';
import { emitDataChange } from './events.js';

// The current student's latest claim on an item, or null.
export const getMyClaimFor = (id_barang) =>
  http(`/api/students/me/claims?id_barang=${encodeURIComponent(id_barang)}`);

// Submit a claim for an item. The server takes the student from the login, not from here.
export const createClaim = async (data) => {
  const row = await http('/api/students/me/claims', { method: 'POST', body: data });
  emitDataChange();
  return row;
};

// Everything the current student has submitted: { claims, lostReports, foundReports }.
export const getMyStatus = () => http('/api/students/me/status');
