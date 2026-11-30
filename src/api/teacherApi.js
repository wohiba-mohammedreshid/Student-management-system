import { sectionCatalog } from './sectionCatalog';

const STORAGE_KEY = 'student-management-system.teachers.v1';

const starterTeachers = [
  { id: 'demo-teacher-001', name: 'Teacher 1', email: 'teacher1@example.com', phone: '000-100-0001', subjects: ['Mathematics', 'Science'], sections: ['Section A', 'Section B'], status: 'Active' },
  { id: 'demo-teacher-002', name: 'Teacher 2', email: 'teacher2@example.com', phone: '000-100-0002', subjects: ['English', 'History'], sections: ['Section B', 'Section C'], status: 'Active' },
  { id: 'demo-teacher-003', name: 'Teacher 3', email: 'teacher3@example.com', phone: '000-100-0003', subjects: ['Art', 'Geography'], sections: ['Section C'], status: 'Inactive' },
];

function readTeachers() {
  if (typeof window === 'undefined' || !window.localStorage) return starterTeachers.map((teacher) => ({ ...teacher, subjects: [...teacher.subjects], sections: [...teacher.sections] }));

  const savedTeachers = window.localStorage.getItem(STORAGE_KEY);
  if (savedTeachers === null) {
    const initialTeachers = starterTeachers.map((teacher) => ({ ...teacher, subjects: [...teacher.subjects], sections: [...teacher.sections] }));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initialTeachers));
    return initialTeachers;
  }

  try {
    const teachers = JSON.parse(savedTeachers);
    if (Array.isArray(teachers)) return teachers.map((teacher) => {
      const starter = starterTeachers.find((sample) => sample.id === teacher.id);
      return {
        ...teacher,
        subjects: Array.isArray(teacher.subjects) ? [...teacher.subjects] : [],
        sections: Array.isArray(teacher.sections) ? [...teacher.sections] : [...(starter?.sections || [])],
      };
    });
  } catch {
    // Replace invalid demo storage with the starter roster.
  }

  const initialTeachers = starterTeachers.map((teacher) => ({ ...teacher, subjects: [...teacher.subjects], sections: [...teacher.sections] }));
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
  if (!teacherData.sections?.length || teacherData.sections.some((section) => !sectionCatalog.includes(section))) {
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
  if (!teacherData.sections?.length || teacherData.sections.some((section) => !sectionCatalog.includes(section))) {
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
