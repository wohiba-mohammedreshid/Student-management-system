import { apiRequest } from './httpApi';

const UPDATE_EVENT = 'sms-settings-updated';
const institutionDefaults = { name: 'Greenfield Academy', email: 'hello@greenfield.edu', phone: '+1 (555) 010-2040', address: '125 Campus Way, Brookside', academicYear: String(new Date().getFullYear()) };
const userDefaults = { profile: {}, account: { loginAlerts: true, sessionTimeout: '30' }, notifications: { attendance: true, results: true, announcements: true, email: false }, theme: 'light' };

let institutionCache = { ...institutionDefaults };
const userCache = new Map();

function mergeUserSettings(saved = {}) {
  return {
    ...userDefaults,
    ...saved,
    profile: { ...userDefaults.profile, ...(saved.profile || {}) },
    account: { ...userDefaults.account, ...(saved.account || {}) },
    notifications: { ...userDefaults.notifications, ...(saved.notifications || {}) },
  };
}

function announce() {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
}

export async function loadSettings(userId) {
  const result = await apiRequest('/settings');
  institutionCache = { ...institutionDefaults, ...(result.institution || {}) };
  userCache.set(userId, mergeUserSettings(result.userSettings || {}));
  return { institution: getInstitutionSettings(), userSettings: getUserSettings(userId) };
}

export function getInstitutionSettings() {
  return { ...institutionCache };
}

export function getUserSettings(userId) {
  return mergeUserSettings(userCache.get(userId) || {});
}

export function getSettingsEventName() { return UPDATE_EVENT; }

export async function saveSettings({ userId, institution, userSettings }) {
  const body = {
    ...(institution ? { institution } : {}),
    ...(userSettings ? { userSettings } : {}),
  };
  await apiRequest('/settings', { method: 'PATCH', body: JSON.stringify(body) });
  if (institution) institutionCache = { ...institutionDefaults, ...institution };
  if (userId && userSettings) userCache.set(userId, mergeUserSettings(userSettings));
  announce();
}
