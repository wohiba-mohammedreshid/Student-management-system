import { sectionCatalog } from './sectionCatalog';

const STORAGE_KEY = 'student-management-system.students.v1';

const starterStudents = [
  { id: 'demo-001', name: 'Student 1', email: 'student1@example.com', phone: '000-000-0001', enrollmentDate: '2024-01-15T00:00:00.000Z', status: 'Active', section: 'Section A', courses: ['Mathematics', 'Science'] },
  { id: 'demo-002', name: 'Student 2', email: 'student2@example.com', phone: '000-000-0002', enrollmentDate: '2024-02-02T00:00:00.000Z', status: 'Active', section: 'Section A', courses: ['English', 'History'] },
  { id: 'demo-003', name: 'Student 3', email: 'student3@example.com', phone: '000-000-0003', enrollmentDate: '2024-02-19T00:00:00.000Z', status: 'Inactive', section: 'Section A', courses: ['Science'] },
  { id: 'demo-004', name: 'Student 4', email: 'student4@example.com', phone: '000-000-0004', enrollmentDate: '2024-03-11T00:00:00.000Z', status: 'Active', section: 'Section A', courses: ['Mathematics', 'Art'] },
  { id: 'demo-005', name: 'Student 5', email: 'student5@example.com', phone: '000-000-0005', enrollmentDate: '2024-04-08T00:00:00.000Z', status: 'Graduated', section: 'Section B', courses: ['English', 'Computer Studies'] },
  { id: 'demo-006', name: 'Student 6', email: 'student6@example.com', phone: '000-000-0006', enrollmentDate: '2024-05-20T00:00:00.000Z', status: 'Active', section: 'Section B', courses: ['Geography', 'Science'] },
  { id: 'demo-007', name: 'Student 7', email: 'student7@example.com', phone: '000-000-0007', enrollmentDate: '2024-06-03T00:00:00.000Z', status: 'Inactive', section: 'Section B', courses: ['Mathematics'] },
  { id: 'demo-008', name: 'Student 8', email: 'student8@example.com', phone: '000-000-0008', enrollmentDate: '2024-07-17T00:00:00.000Z', status: 'Active', section: 'Section B', courses: ['History', 'Art'] },
  { id: 'demo-009', name: 'Student 9', email: 'student9@example.com', phone: '000-000-0009', enrollmentDate: '2024-08-25T00:00:00.000Z', status: 'Graduated', section: 'Section C', courses: ['Computer Studies'] },
  { id: 'demo-010', name: 'Student 10', email: 'student10@example.com', phone: '000-000-0010', enrollmentDate: '2024-09-09T00:00:00.000Z', status: 'Active', section: 'Section C', courses: ['English', 'Science'] },
  { id: 'demo-011', name: 'Student 11', email: 'student11@example.com', phone: '000-000-0011', enrollmentDate: '2024-10-14T00:00:00.000Z', status: 'Active', section: 'Section C', courses: ['Geography'] },
  { id: 'demo-012', name: 'Student 12', email: 'student12@example.com', phone: '000-000-0012', enrollmentDate: '2024-11-21T00:00:00.000Z', status: 'Inactive', section: 'Section C', courses: ['Mathematics', 'Computer Studies'] },
];

const copyStudents = (students) => students.map((student, index) => ({
  ...student,
  section: student.section || sectionCatalog[index % sectionCatalog.length],
  courses: Array.isArray(student.courses) ? [...student.courses] : [],
}));

function readStudents() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return copyStudents(starterStudents);
  }

  const savedStudents = window.localStorage.getItem(STORAGE_KEY);
  if (savedStudents === null) {
    const initialStudents = copyStudents(starterStudents);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initialStudents));
    return initialStudents;
  }

  try {
    const parsedStudents = JSON.parse(savedStudents);
    if (Array.isArray(parsedStudents)) return copyStudents(parsedStudents);
  } catch {
    // Reset invalid saved data to the starter demo records.
  }

  const initialStudents = copyStudents(starterStudents);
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
  if (!sectionCatalog.includes(studentData.section)) throw new Error('Choose a valid student section.');
  const students = readStudents();
  const id = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `student-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const newStudent = { ...studentData, id, section: studentData.section || 'Unassigned', courses: [...(studentData.courses || [])] };
  saveStudents([newStudent, ...students]);
  return newStudent;
}

export async function updateStudent(id, studentData) {
  if (!sectionCatalog.includes(studentData.section)) throw new Error('Choose a valid student section.');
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
