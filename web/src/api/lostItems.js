// Lost Items page (students): open lost reports of all students. The server never sends the
// reporter's name, NIM, email, phone or WhatsApp preference here; `mine` marks your own.
import { http, withQuery } from './http.js';

export const getLostItems = ({ q = '', id_kategori = '' } = {}) =>
  http(withQuery('/api/students/lost-items', { q: q.trim(), id_kategori }));
