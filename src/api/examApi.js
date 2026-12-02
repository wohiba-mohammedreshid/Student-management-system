import { getCourses } from './courseApi';

const STORAGE_KEY = 'student-management-system.exams.v1';

function starterExams(courses) {
  return [{ id: 'exam-term-3-2026', name: 'Term 3 Assessment', term: 'Term 3', academicYear: '2026', startDate: '', endDate: '', description: 'Demo examination for recording subject marks.', status: 'Open', courseIds: courses.map((course) => course.id), createdAt: '2026-11-01T00:00:00.000Z' }];
}

function readExams(courses) {
  if (typeof window === 'undefined' || !window.localStorage) return starterExams(courses);
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return starterExams(courses);
  try {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed)) return parsed.map((exam) => ({ ...exam, courseIds: Array.isArray(exam.courseIds) ? [...exam.courseIds] : [] }));
  } catch {
    // Invalid demo data falls back to a ready-to-use sample examination.
  }
  return starterExams(courses);
}

function saveExams(exams) {
  if (typeof window === 'undefined' || !window.localStorage) throw new Error('Examination storage is only available in a browser.');
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(exams));
}

export async function getExams() {
  const courses = await getCourses();
  const exams = readExams(courses);
  return exams.map((exam) => ({ ...exam, courses: exam.courseIds.map((id) => courses.find((course) => course.id === id)).filter(Boolean) }));
}

export async function createExam(examData) {
  const courses = await getCourses();
  const exams = readExams(courses);
  const name = String(examData.name || '').trim();
  if (!name) throw new Error('Enter an examination name.');
  if (exams.some((exam) => exam.name.toLowerCase() === name.toLowerCase() && exam.academicYear === String(examData.academicYear))) throw new Error('An examination with this name already exists for that year.');
  if (!Array.isArray(examData.courseIds) || !examData.courseIds.length) throw new Error('Choose at least one subject for this examination.');
  if (examData.courseIds.some((id) => !courses.some((course) => course.id === id))) throw new Error('Choose valid examination subjects.');
  const exam = {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `exam-${Date.now()}`,
    name,
    term: String(examData.term || '').trim(),
    academicYear: String(examData.academicYear || '').trim(),
    startDate: examData.startDate || '',
    endDate: examData.endDate || '',
    description: String(examData.description || '').trim(),
    status: examData.status === 'Completed' ? 'Completed' : 'Open',
    courseIds: [...new Set(examData.courseIds)],
    createdAt: new Date().toISOString(),
  };
  saveExams([...exams, exam]);
  return (await getExams()).find((record) => record.id === exam.id);
}
