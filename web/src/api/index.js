// The only door to data. Screens import from here.
// Each function calls the Express API in server/ (see http.js). Nothing here touches Postgres.
export { onDataChange, onUnauthorized, emitDataChange } from './events.js';
export { getMe, login, logout, getDemoAccounts, getCurrentStudent } from './auth.js';
export { getCategories, getFoundItems, getFoundItem } from './items.js';
export { createLostReport, createFoundReport } from './reports.js';
export { createClaim, getMyClaimFor, getMyStatus } from './claims.js';
export {
  getDashboardStats, getActionItems, acceptFoundReport, rejectFoundReport,
  notifyOwner, dismissMatch, approveClaim, rejectClaim, markCollected, getLostReports, getMatchCandidates,
} from './admin.js';
export { getLostItems } from './lostItems.js';
export { getNotificationCount } from './notifications.js';
