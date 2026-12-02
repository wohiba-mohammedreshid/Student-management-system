import { getStudents } from './studentApi';
import { getTeachers } from './teacherApi';

const SESSION_KEY = 'student-management-system.demo-session';
const rolePasswords = {
  admin: 'admin123',
  teacher: 'teacher123',
  student: 'student123',
};

export async function signInDemoAccount({ role, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  if (password !== rolePasswords[role]) throw new Error('Email or password is not correct.');

  if (role === 'admin' && normalizedEmail === 'admin@school.demo') {
    return { id: 'demo-admin', role, email: normalizedEmail, name: 'School Administrator' };
  }

  if (role === 'teacher') {
    const teachers = await getTeachers();
    const teacher = teachers.find((record) => record.status === 'Active' && record.email.toLowerCase() === normalizedEmail);
    if (teacher) return { id: teacher.id, role, email: teacher.email, name: teacher.name };
  }

  if (role === 'student') {
    const { data: students } = await getStudents(1, 10000);
    const student = students.find((record) => record.status === 'Active' && record.email.toLowerCase() === normalizedEmail);
    if (student) return { id: student.id, role, email: student.email, name: student.name };
  }

  throw new Error('Email or password is not correct.');
}

export function loadDemoSession() {
  if (typeof window === 'undefined' || !window.sessionStorage) return null;
  try {
    const user = JSON.parse(window.localStorage.getItem(SESSION_KEY) || window.sessionStorage.getItem(SESSION_KEY));
    return user && ['admin', 'teacher', 'student'].includes(user.role) ? user : null;
  } catch {
    return null;
  }
}

export function saveDemoSession(user, remember = Boolean(user.rememberSession)) {
  const storage = remember ? window.localStorage : window.sessionStorage;
  const otherStorage = remember ? window.sessionStorage : window.localStorage;
  storage.setItem(SESSION_KEY, JSON.stringify({ ...user, rememberSession: remember }));
  otherStorage.removeItem(SESSION_KEY);
}

export function clearDemoSession() {
  window.sessionStorage.removeItem(SESSION_KEY);
  window.localStorage.removeItem(SESSION_KEY);
}
