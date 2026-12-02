const INSTITUTION_KEY = 'student-management-system.institution.v1';
const USER_SETTINGS_KEY = 'student-management-system.user-settings.v1';
const UPDATE_EVENT = 'sms-settings-updated';

const institutionDefaults = { name: 'Greenfield Academy', email: 'hello@greenfield.edu', phone: '+1 (555) 010-2040', address: '125 Campus Way, Brookside', academicYear: String(new Date().getFullYear()) };
const userDefaults = { profile: {}, account: { loginAlerts: true, sessionTimeout: '30' }, notifications: { attendance: true, results: true, announcements: true, email: false }, theme: 'light' };

function readJson(key, fallback) {
  try { const saved = window.localStorage.getItem(key); return saved ? JSON.parse(saved) : fallback; }
  catch { return fallback; }
}
function announce() { window.dispatchEvent(new CustomEvent(UPDATE_EVENT)); }

export function getInstitutionSettings() {
  if (typeof window === 'undefined') return { ...institutionDefaults };
  return { ...institutionDefaults, ...readJson(INSTITUTION_KEY, {}) };
}
export function getUserSettings(userId) {
  if (typeof window === 'undefined') return { ...userDefaults };
  const all = readJson(USER_SETTINGS_KEY, {});
  const saved = all && typeof all === 'object' ? all[userId] || {} : {};
  return { ...userDefaults, ...saved, profile: { ...userDefaults.profile, ...(saved.profile || {}) }, account: { ...userDefaults.account, ...(saved.account || {}) }, notifications: { ...userDefaults.notifications, ...(saved.notifications || {}) } };
}
export function getSettingsEventName() { return UPDATE_EVENT; }
export function saveSettings({ userId, institution, userSettings }) {
  if (typeof window === 'undefined' || !window.localStorage) throw new Error('Settings are only available in a browser.');
  if (institution) window.localStorage.setItem(INSTITUTION_KEY, JSON.stringify(institution));
  if (userId && userSettings) {
    const all = readJson(USER_SETTINGS_KEY, {});
    all[userId] = userSettings;
    window.localStorage.setItem(USER_SETTINGS_KEY, JSON.stringify(all));
  }
  announce();
}
