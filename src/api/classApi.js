import { apiRequest } from './httpApi';
import { getStudents, updateStudent } from './studentApi';
import { getTeachers, updateTeacher } from './teacherApi';

async function listClasses() {
  const { data } = await apiRequest('/records/classes');
  return data;
}

function validateClass(classData, classes, excludeId) {
  const name = String(classData.name || '').trim();
  if (!name) throw new Error('Enter a class name.');
  if (classes.some((schoolClass) => schoolClass.id !== excludeId && schoolClass.name.toLowerCase() === name.toLowerCase())) throw new Error('A class with this name already exists.');
  if (!Array.isArray(classData.teacherIds) || !Array.isArray(classData.studentIds)) throw new Error('Choose valid teacher and student assignments.');
}

function normalizeClass(classData, id) {
  return {
    name: String(classData.name).trim(),
    grade: String(classData.grade || '').trim(),
    room: String(classData.room || '').trim(),
    teacherIds: [...new Set(classData.teacherIds || [])],
    studentIds: [...new Set(classData.studentIds || [])],
    courseIds: [...new Set(classData.courseIds || [])],
    ...(id ? { id } : {}),
  };
}

async function syncAssignments(previousClasses, nextClasses) {
  const managedSections = new Set([...previousClasses, ...nextClasses].map((schoolClass) => schoolClass.name));
  const teachers = await getTeachers();
  for (const teacher of teachers) {
    const unrelated = (teacher.sections || []).filter((section) => !managedSections.has(section));
    const assigned = nextClasses.filter((schoolClass) => schoolClass.teacherIds.includes(teacher.id)).map((schoolClass) => schoolClass.name);
    const sections = [...new Set([...unrelated, ...assigned])];
    if (sections.join('|') !== (teacher.sections || []).join('|')) await updateTeacher(teacher.id, { ...teacher, sections });
  }

  const assignedStudentClass = new Map();
  nextClasses.forEach((schoolClass) => schoolClass.studentIds.forEach((studentId) => {
    if (assignedStudentClass.has(studentId)) throw new Error('Each student can belong to one class at a time.');
    assignedStudentClass.set(studentId, schoolClass.name);
  }));
  const { data: students } = await getStudents(1, 1000);
  for (const student of students) {
    const section = assignedStudentClass.get(student.id) || (managedSections.has(student.section) ? 'Unassigned' : student.section);
    if (section !== student.section) await updateStudent(student.id, { ...student, section });
  }
}

async function persistClassAssignments(previousClasses, nextClasses) {
  const nextById = new Map(nextClasses.map((schoolClass) => [schoolClass.id, schoolClass]));
  for (const schoolClass of previousClasses) {
    const updated = nextById.get(schoolClass.id);
    if (updated && JSON.stringify(updated.studentIds) !== JSON.stringify(schoolClass.studentIds)) {
      await apiRequest(`/records/classes/${encodeURIComponent(schoolClass.id)}`, { method: 'PATCH', body: JSON.stringify(updated) });
    }
  }
}

export async function getClasses() {
  return listClasses();
}

export async function createClass(classData) {
  const classes = await listClasses();
  validateClass(classData, classes);
  const createdResponse = await apiRequest('/records/classes', { method: 'POST', body: JSON.stringify(normalizeClass(classData)) });
  const created = createdResponse.data;
  const selected = new Set(created.studentIds);
  const nextClasses = [...classes.map((schoolClass) => ({ ...schoolClass, studentIds: schoolClass.studentIds.filter((id) => !selected.has(id)) })), created];
  await persistClassAssignments(classes, nextClasses);
  await syncAssignments(classes, nextClasses);
  return created;
}

export async function updateClass(id, classData) {
  const classes = await listClasses();
  const existing = classes.find((schoolClass) => schoolClass.id === id);
  if (!existing) throw new Error('Class not found.');
  validateClass(classData, classes, id);
  const selected = new Set(classData.studentIds);
  const nextClasses = classes.map((schoolClass) => schoolClass.id === id
    ? { ...normalizeClass(classData, id) }
    : { ...schoolClass, studentIds: schoolClass.studentIds.filter((studentId) => !selected.has(studentId)) });
  const { data } = await apiRequest(`/records/classes/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(normalizeClass(classData, id)) });
  await persistClassAssignments(classes, nextClasses);
  await syncAssignments(classes, nextClasses);
  return data;
}

export async function deleteClass(id) {
  const classes = await listClasses();
  if (classes.length <= 1) throw new Error('Keep at least one class in the school.');
  const nextClasses = classes.filter((schoolClass) => schoolClass.id !== id);
  if (nextClasses.length === classes.length) throw new Error('Class not found.');
  await apiRequest(`/records/classes/${encodeURIComponent(id)}`, { method: 'DELETE' });
  await syncAssignments(classes, nextClasses);
  return { success: true };
}
