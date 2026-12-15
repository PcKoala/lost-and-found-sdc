// Where each role lands after login (and when opening the other role's pages).
export const ROLE_HOME = { student: '/', staff: '/admin' };

// 'Binus Malang' -> 'BINUS Malang'
export const brand = (campus = '') => campus.replace(/^binus/i, 'BINUS');
