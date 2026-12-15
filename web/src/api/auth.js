// Login session. The server sets an httpOnly cookie; this file never touches it.
import { http } from './http.js';

// { role: 'student' | 'staff', user } or null when not logged in.
export async function getMe() {
  try {
    return await http('/api/auth/me', { authCheck: false });
  } catch (err) {
    if (err.status === 401) return null;
    throw err;
  }
}

export const login = (identifier, password) =>
  http('/api/auth/login', { method: 'POST', body: { identifier, password }, authCheck: false });

export const logout = () => http('/api/auth/logout', { method: 'POST', authCheck: false });

// Seeded accounts to try (ids and names only). Empty unless the server runs with DEMO_MODE=true.
export const getDemoAccounts = () => http('/api/auth/demo-accounts', { notFound: [], authCheck: false });

// The logged-in student's full profile (fresh: the phone number can change after a report).
export const getCurrentStudent = () => http('/api/students/me');
