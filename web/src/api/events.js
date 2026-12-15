// Tiny signals between the API layer and the screens.
// emitDataChange(): data was written, so screens using useApi() reload.
// emitDataChange({ reset: true }) also clears what they show while reloading (login/logout).
// emitUnauthorized(): the server answered 401, so the session is gone (AuthContext logs out).
const listeners = new Set();
const unauthorized = new Set();

export function onDataChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emitDataChange(detail = {}) {
  listeners.forEach((fn) => fn(detail));
}

export function onUnauthorized(fn) {
  unauthorized.add(fn);
  return () => unauthorized.delete(fn);
}

export function emitUnauthorized() {
  unauthorized.forEach((fn) => fn());
}
