// Claims and the student's "My Status" overview.
import { http } from './http.js';
import { emitDataChange } from './events.js';

// The current student's latest claim on an item, or null.
export const getMyClaimFor = (id_barang) =>
  http(`/api/students/me/claims?id_barang=${encodeURIComponent(id_barang)}`);

// Submit a claim for an item, as multipart form data so the optional proof photo (bukti_foto)
// travels with it; the server checks it (jpg/png/webp, max 5 MB) and keeps it private.
// The server takes the student from the login, not from here.
export const createClaim = async (data) => {
  const form = new FormData();
  for (const key of ['id_barang', 'ciri_khusus', 'waktu_lokasi_hilang', 'bukti_kepemilikan']) form.append(key, data[key]);
  if (data.bukti_foto) form.append('bukti_foto', data.bukti_foto);
  const row = await http('/api/students/me/claims', { method: 'POST', body: form });
  emitDataChange();
  return row;
};

// Everything the current student has submitted: { claims, lostReports, foundReports }.
export const getMyStatus = () => http('/api/students/me/status');
