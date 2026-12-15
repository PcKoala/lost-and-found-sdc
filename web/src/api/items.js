// Public item data (Found Items, Item Detail). The server never sends barang.deskripsi
// here: distinctive features stay hidden and are only used by staff to verify claims.
import { http, withQuery } from './http.js';

export const getCategories = () => http('/api/categories');

// Items currently stored at SDC, newest first. Filters: q (name), id_kategori.
export const getFoundItems = ({ q = '', id_kategori = '' } = {}) =>
  http(withQuery('/api/items', { q: q.trim(), id_kategori }));

// One item, or null when it does not exist.
export const getFoundItem = (id_barang) => http(`/api/items/${encodeURIComponent(id_barang)}`, { notFound: null });
