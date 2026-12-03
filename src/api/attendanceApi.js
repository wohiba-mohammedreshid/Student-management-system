import { apiRequest } from './httpApi';

export async function getAttendance(date) {
  const { data } = await apiRequest(`/attendance?date=${encodeURIComponent(date)}`);
  return data;
}

export async function getAttendanceHistory(fromDate, toDate) {
  const query = new URLSearchParams({ from: fromDate || '', to: toDate || '' });
  const { data } = await apiRequest(`/attendance/history?${query.toString()}`);
  return data;
}

export async function saveAttendance(date, studentStatuses) {
  const { data } = await apiRequest(`/attendance?date=${encodeURIComponent(date)}`, {
    method: 'PUT',
    body: JSON.stringify({ date, statuses: studentStatuses }),
  });
  return data;
}
