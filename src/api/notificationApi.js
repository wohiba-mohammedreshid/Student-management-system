import { apiRequest } from './httpApi';

export function getNotifications() {
  return apiRequest('/notifications');
}

export async function markNotificationRead(notificationId) {
  const { data } = await apiRequest(`/notifications/${encodeURIComponent(notificationId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ read: true }),
  });
  return data;
}

export function markAllNotificationsRead() {
  return apiRequest('/notifications/read-all', { method: 'PATCH' });
}

export async function getAnnouncements() {
  const { data } = await apiRequest('/announcements');
  return data;
}

export async function createAnnouncement({ title, message }) {
  return apiRequest('/announcements', {
    method: 'POST',
    body: JSON.stringify({ title, message }),
  });
}
