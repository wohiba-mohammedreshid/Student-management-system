const configuredApiBaseUrl = (process.env.REACT_APP_API_BASE_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');
const API_BASE_URL = (() => {
  if (typeof window === 'undefined' || !/^https?:\/\//i.test(configuredApiBaseUrl)) return configuredApiBaseUrl;

  const apiUrl = new URL(configuredApiBaseUrl);
  const localHosts = ['localhost', '127.0.0.1'];
  const frontendHost = window.location.hostname.toLowerCase();
  if (localHosts.includes(apiUrl.hostname) && localHosts.includes(frontendHost)) {
    apiUrl.hostname = frontendHost;
  }
  return apiUrl.toString().replace(/\/$/, '');
})();

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  if (response.status === 204) return null;
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error?.message || `Request failed (${response.status}).`);
  return result;
}
