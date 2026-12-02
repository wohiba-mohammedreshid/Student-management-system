import { mockClasses } from '../data/mockData';
import { getStudents, updateStudent } from './studentApi';
import { getTeachers, updateTeacher } from './teacherApi';

const STORAGE_KEY = 'student-management-system.classes.v1';
function readClasses() {
  if (typeof window === 'undefined' || !window.localStorage) return mockClasses.map((schoolClass) => ({ ...schoolClass }));
  const savedClasses = window.localStorage.getItem(STORAGE_KEY);
  if (!savedClasses) return mockClasses.map((schoolClass) => ({ ...schoolClass }));
  try {
    const parsedClasses = JSON.parse(savedClasses);
    if (Array.isArray(parsedClasses)) return parsedClasses.map((schoolClass) => ({
      ...schoolClass,
      teacherIds: Array.isArray(schoolClass.teacherIds) ? [...schoolClass.teacherIds] : [],
      studentIds: Array.isArray(schoolClass.studentIds) ? [...schoolClass.studentIds] : [],
      courseIds: Array.isArray(schoolClass.courseIds) ? [...schoolClass.courseIds] : [...(mockClasses.find((item) => item.id === schoolClass.id)?.courseIds || [])],
    }));
  } catch {
    // Invalid local demo data falls back to the starter classes.
  }
  return mockClasses.map((schoolClass) => ({ ...schoolClass }));
}

function saveClasses(classes) {
  if (typeof window === 'undefined' || !window.localStorage) throw new Error('Class storage is only available in a browser.');
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(classes));
}

function makeId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `class-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function withAssignments(classes) {
  const [{ data: students }, teachers] = await Promise.all([getStudents(1, 10000), getTeachers()]);
  return classes.map((schoolClass) => ({
    ...schoolClass,
    teacherIds: teachers.filter((teacher) => (teacher.sections || []).includes(schoolClass.name)).map((teacher) => teacher.id),
    studentIds: students.filter((student) => student.section === schoolClass.name).map((student) => student.id),
  }));
}

export async function getClasses() {
  return withAssignments(readClasses());
}

function validateClass(classData, classes, excludeId) {
  const name = String(classData.name || '').trim();
  if (!name) throw new Error('Enter a class name.');
  if (classes.some((schoolClass) => schoolClass.id !== excludeId && schoolClass.name.toLowerCase() === name.toLowerCase())) {
    throw new Error('A class with this name already exists.');
  }
  if (!Array.isArray(classData.teacherIds) || !Array.isArray(classData.studentIds)) {
    throw new Error('Choose valid teacher and student assignments.');
  }
}

async function syncAssignments(previousClasses, nextClasses) {
  const managedSections = new Set([...previousClasses, ...nextClasses].map((schoolClass) => schoolClass.name));
  const teacherRecords = await getTeachers();
  for (const teacher of teacherRecords) {
    const unrelatedSections = (teacher.sections || []).filter((section) => !managedSections.has(section));
    const assignedSections = nextClasses.filter((schoolClass) => schoolClass.teacherIds.includes(teacher.id)).map((schoolClass) => schoolClass.name);
    const sections = [...new Set([...unrelatedSections, ...assignedSections])];
    if (sections.join('|') !== (teacher.sections || []).join('|')) {
      await updateTeacher(teacher.id, { ...teacher, sections });
    }
  }

  const assignedStudentClass = new Map();
  nextClasses.forEach((schoolClass) => schoolClass.studentIds.forEach((studentId) => {
    if (assignedStudentClass.has(studentId)) throw new Error('Each student can belong to one class at a time.');
    assignedStudentClass.set(studentId, schoolClass.name);
  }));
  const { data: students } = await getStudents(1, 10000);
  for (const student of students) {
    const assignedSection = assignedStudentClass.get(student.id) || (managedSections.has(student.section) ? 'Unassigned' : student.section);
    if (assignedSection !== student.section) {
      await updateStudent(student.id, { ...student, section: assignedSection });
    }
  }
}

function normalizeClass(classData, existing = {}) {
  return {
    id: existing.id || makeId(),
    name: String(classData.name).trim(),
    grade: String(classData.grade || '').trim(),
    room: String(classData.room || '').trim(),
    teacherIds: [...new Set(classData.teacherIds)],
    studentIds: [...new Set(classData.studentIds)],
    courseIds: Array.isArray(classData.courseIds) ? [...new Set(classData.courseIds)] : [...(existing.courseIds || [])],
  };
}

export async function createClass(classData) {
  const classes = await getClasses();
  validateClass(classData, classes);
  const selectedStudents = new Set(classData.studentIds);
  const nextClasses = [
    ...classes.map((schoolClass) => ({ ...schoolClass, studentIds: schoolClass.studentIds.filter((id) => !selectedStudents.has(id)) })),
    normalizeClass(classData),
  ];
  validateClass(classData, nextClasses.slice(0, -1));
  saveClasses(nextClasses);
  await syncAssignments(classes, nextClasses);
  return (await getClasses()).find((schoolClass) => schoolClass.name === String(classData.name).trim());
}

export async function updateClass(id, classData) {
  const classes = await getClasses();
  const existing = classes.find((schoolClass) => schoolClass.id === id);
  if (!existing) throw new Error('Class not found.');
  validateClass(classData, classes, id);
  const selectedStudents = new Set(classData.studentIds);
  const nextClasses = classes.map((schoolClass) => {
    if (schoolClass.id === id) return normalizeClass(classData, existing);
    return { ...schoolClass, studentIds: schoolClass.studentIds.filter((studentId) => !selectedStudents.has(studentId)) };
  });
  saveClasses(nextClasses);
  await syncAssignments(classes, nextClasses);
  return (await getClasses()).find((schoolClass) => schoolClass.id === id);
}

export async function deleteClass(id) {
  const classes = await getClasses();
  if (classes.length <= 1) throw new Error('Keep at least one class in the school.');
  const nextClasses = classes.filter((schoolClass) => schoolClass.id !== id);
  if (nextClasses.length === classes.length) throw new Error('Class not found.');
  saveClasses(nextClasses);
  await syncAssignments(classes, nextClasses);
  return { success: true };
}
