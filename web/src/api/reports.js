// Lost and found reports written by students. Sent as multipart form data so the photo
// travels with the report; the server checks it (jpg/png/webp, max 5 MB) and stores it.
// The server takes the student from the session cookie, never from these fields.
import { http } from './http.js';
import { emitDataChange } from './events.js';

export const getHistory = () => http('/api/students/history');

function toForm(data, flags) {
  const form = new FormData();
  for (const key of ['nama_barang', 'id_kategori', 'tanggal', 'lokasi', 'deskripsi', 'no_hp']) {
    if (data[key] != null && data[key] !== '') form.append(key, data[key]);
  }
  for (const [key, value] of Object.entries(flags)) form.append(key, value ? 'true' : 'false');
  if (data.foto) form.append('foto', data.foto);
  return form;
}

export async function createLostReport(data) {
  const row = await http('/api/students/me/lost-reports',
    { method: 'POST', body: toForm(data, { kontak_wa: data.kontak_wa }) });
  emitDataChange();
  return row;
}

export async function createFoundReport(data) {
  const row = await http('/api/students/me/found-reports',
    { method: 'POST', body: toForm(data, { diserahkan_ke_sdc: data.diserahkan_ke_sdc }) });
  emitDataChange();
  return row;
}
