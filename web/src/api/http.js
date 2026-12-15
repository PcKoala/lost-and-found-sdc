// fetch() wrapper for the Express API. Every screen's data goes through here.
// The session is an httpOnly cookie: JavaScript never sees it, the browser just sends it.
import { emitUnauthorized } from './events.js';

// Empty = same origin (the Vite dev server proxies /api to the API).
const BASE = import.meta.env.VITE_API_URL ?? '';

// path: '/api/...'. notFound: value to return on 404 instead of throwing.
// authCheck: false for calls where 401 is a normal answer (login, "who am I").
export async function http(path, { method = 'GET', body, notFound, authCheck = true } = {}) {
  const isForm = body instanceof FormData; // multipart (photo upload): the browser sets the boundary
  const headers = { Accept: 'application/json' };
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(BASE + path, {
      method, headers, credentials: 'include',
      body: body === undefined || isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Check that the API is running (npm run dev).');
  }
  if (res.status === 404 && notFound !== undefined) return notFound;
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && authCheck) emitUnauthorized();
    throw Object.assign(new Error(data?.error || `Request failed (${res.status}).`), { status: res.status });
  }
  return data;
}

// '/api/items' + { q: 'key', id_kategori: '' } -> '/api/items?q=key'
export function withQuery(path, params) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
  return qs ? `${path}?${qs}` : path;
}
