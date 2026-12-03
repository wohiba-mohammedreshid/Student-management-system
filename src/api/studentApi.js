import { apiRequest } from './httpApi';

export async function getStudents(page = 1, limit = 10, search = '') {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), search: String(search || '') });
  return apiRequest(`/students?${query.toString()}`);
}

export async function createStudent(studentData) {
  const { data } = await apiRequest('/students', { method: 'POST', body: JSON.stringify(studentData) });
  return data;
}

export async function updateStudent(id, studentData) {
  const { data } = await apiRequest(`/students/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(studentData) });
  return data;
}

export async function deleteStudent(id) {
  await apiRequest(`/students/${encodeURIComponent(id)}`, { method: 'DELETE' });
  return { success: true };
}
