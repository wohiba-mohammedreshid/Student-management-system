import { mockTeachers } from '../data/mockData';
import { getSectionNames } from './sectionCatalog';

const STORAGE_KEY = 'student-management-system.teachers.v1';

function readTeachers() {
  if (typeof window === 'undefined' || !window.localStorage) return mockTeachers.map((teacher) => ({ ...teacher, subjects: [...teacher.subjects], sections: [...teacher.sections] }));

  const savedTeachers = window.localStorage.getItem(STORAGE_KEY);
  if (savedTeachers === null) {
    const initialTeachers = mockTeachers.map((teacher) => ({ ...teacher, subjects: [...teacher.subjects], sections: [...teacher.sections] }));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initialTeachers));
    return initialTeachers;
  }

  try {
    const teachers = JSON.parse(savedTeachers);
    if (Array.isArray(teachers)) return teachers.map((teacher) => {
      const starter = mockTeachers.find((sample) => sample.id === teacher.id);
      return {
        ...teacher,
        subjects: Array.isArray(teacher.subjects) ? [...teacher.subjects] : [],
        sections: Array.isArray(teacher.sections) ? [...teacher.sections] : [...(starter?.sections || [])],
      };
    });
  } catch {
    // Replace invalid demo storage with the starter roster.
  }

  const initialTeachers = mockTeachers.map((teacher) => ({ ...teacher, subjects: [...teacher.subjects], sections: [...teacher.sections] }));
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initialTeachers));
  return initialTeachers;
}

function saveTeachers(teachers) {
  if (typeof window === 'undefined' || !window.localStorage) throw new Error('Teacher storage is only available in a browser.');
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(teachers));
}

export async function getTeachers() {
  return readTeachers();
}

export async function createTeacher(teacherData) {
  if (!teacherData.sections?.length || teacherData.sections.some((section) => !getSectionNames().includes(section))) {
    throw new Error('Assign the teacher to at least one valid section.');
  }
  const teachers = readTeachers();
  const id = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `teacher-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const teacher = { ...teacherData, id, subjects: [...(teacherData.subjects || [])], sections: [...(teacherData.sections || [])] };
  saveTeachers([teacher, ...teachers]);
  return teacher;
}

export async function updateTeacher(id, teacherData) {
  if (!Array.isArray(teacherData.sections) || teacherData.sections.some((section) => !getSectionNames().includes(section))) {
    throw new Error('Assign the teacher to at least one valid section.');
  }
  const teachers = readTeachers();
  if (!teachers.some((teacher) => teacher.id === id)) throw new Error('Teacher not found.');
  const updatedTeacher = { ...teacherData, id, subjects: [...(teacherData.subjects || [])], sections: [...(teacherData.sections || [])] };
  saveTeachers(teachers.map((teacher) => teacher.id === id ? updatedTeacher : teacher));
  return updatedTeacher;
}

export async function deleteTeacher(id) {
  const teachers = readTeachers();
  const remainingTeachers = teachers.filter((teacher) => teacher.id !== id);
  if (remainingTeachers.length === teachers.length) throw new Error('Teacher not found.');
  saveTeachers(remainingTeachers);
  return { success: true };
}
