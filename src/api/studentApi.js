import { mockStudents } from '../data/mockData';
import { getSectionNames, sectionCatalog } from './sectionCatalog';

const STORAGE_KEY = 'student-management-system.students.v1';

const copyStudents = (students) => students.map((student, index) => ({
  ...student,
  section: student.section || sectionCatalog[index % sectionCatalog.length],
  courses: Array.isArray(student.courses) ? [...student.courses] : [],
}));

function readStudents() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return copyStudents(mockStudents);
  }

  const savedStudents = window.localStorage.getItem(STORAGE_KEY);
  if (savedStudents === null) {
    const initialStudents = copyStudents(mockStudents);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initialStudents));
    return initialStudents;
  }

  try {
    const parsedStudents = JSON.parse(savedStudents);
    if (Array.isArray(parsedStudents)) return copyStudents(parsedStudents);
  } catch {
    // Reset invalid saved data to the starter demo records.
  }

  const initialStudents = copyStudents(mockStudents);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initialStudents));
  return initialStudents;
}

function saveStudents(students) {
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('Student storage is only available in a browser.');
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

export async function getStudents(page = 1, limit = 10, search = '') {
  const safeLimit = Math.max(1, Number.parseInt(limit, 10) || 10);
  const requestedPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const query = String(search).trim().toLowerCase();
  const allStudents = readStudents();
  const filteredStudents = query
    ? allStudents.filter((student) => [
      student.name,
      student.email,
      student.phone,
      student.status,
      student.section,
      ...(student.courses || []),
    ].join(' ').toLowerCase().includes(query))
    : allStudents;

  const total = filteredStudents.length;
  const pageCount = Math.max(1, Math.ceil(total / safeLimit));
  const safePage = Math.min(requestedPage, pageCount);
  const start = (safePage - 1) * safeLimit;

  return {
    data: filteredStudents.slice(start, start + safeLimit),
    total,
    page: safePage,
    limit: safeLimit,
  };
}

export async function createStudent(studentData) {
  if (!getSectionNames().includes(studentData.section)) throw new Error('Choose a valid student class.');
  const students = readStudents();
  const id = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `student-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const newStudent = { ...studentData, id, section: studentData.section || 'Unassigned', courses: [...(studentData.courses || [])] };
  saveStudents([newStudent, ...students]);
  return newStudent;
}

export async function updateStudent(id, studentData) {
  if (studentData.section !== 'Unassigned' && !getSectionNames().includes(studentData.section)) throw new Error('Choose a valid student class.');
  const students = readStudents();
  const exists = students.some((student) => student.id === id);
  if (!exists) throw new Error('Student not found.');

  const updatedStudent = { ...studentData, id, section: studentData.section || 'Unassigned', courses: [...(studentData.courses || [])] };
  saveStudents(students.map((student) => student.id === id ? updatedStudent : student));
  return updatedStudent;
}

export async function deleteStudent(id) {
  const students = readStudents();
  const remainingStudents = students.filter((student) => student.id !== id);
  if (remainingStudents.length === students.length) throw new Error('Student not found.');
  saveStudents(remainingStudents);
  return { success: true };
}
