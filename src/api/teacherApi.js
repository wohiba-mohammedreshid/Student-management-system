import { apiRequest } from './httpApi';

export async function getTeachers() {
  const { data } = await apiRequest('/records/teachers');
  return data;
}

export async function createTeacher(teacherData) {
  const { data } = await apiRequest('/records/teachers', { method: 'POST', body: JSON.stringify(teacherData) });
  return data;
}

export async function updateTeacher(id, teacherData) {
  const { data } = await apiRequest(`/records/teachers/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(teacherData) });
  return data;
}

export async function deleteTeacher(id) {
  await apiRequest(`/records/teachers/${encodeURIComponent(id)}`, { method: 'DELETE' });
  return { success: true };
}
