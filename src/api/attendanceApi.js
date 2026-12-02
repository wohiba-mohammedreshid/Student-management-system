const STORAGE_KEY = 'student-management-system.attendance.v1';

function readAttendanceRecords() {
  if (typeof window === 'undefined' || !window.localStorage) return {};

  const savedRecords = window.localStorage.getItem(STORAGE_KEY);
  if (!savedRecords) return {};

  try {
    const records = JSON.parse(savedRecords);
    return records && typeof records === 'object' && !Array.isArray(records) ? records : {};
  } catch {
    return {};
  }
}

export async function getAttendance(date) {
  const records = readAttendanceRecords();
  return { ...(records[date] || {}) };
}

export async function getAttendanceHistory(fromDate, toDate) {
  const records = readAttendanceRecords();
  return Object.entries(records)
    .filter(([date]) => (!fromDate || date >= fromDate) && (!toDate || date <= toDate))
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, statuses]) => ({ date, statuses: { ...statuses } }));
}

export async function saveAttendance(date, studentStatuses) {
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('Attendance storage is only available in a browser.');
  }

  const records = readAttendanceRecords();
  records[date] = Object.fromEntries(
    Object.entries(studentStatuses).filter(([, status]) => status)
  );
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  return { ...records[date] };
}
