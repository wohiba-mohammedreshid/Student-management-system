import { getStudents } from './studentApi';
import { getTeachers } from './teacherApi';

const STORAGE_KEY = 'student-management-system.teacher-results.v2';

export const gradeScale = [
  { minimum: 90, grade: 'A+' },
  { minimum: 85, grade: 'A' },
  { minimum: 80, grade: 'A-' },
  { minimum: 75, grade: 'B+' },
  { minimum: 70, grade: 'B' },
  { minimum: 65, grade: 'B-' },
  { minimum: 60, grade: 'C+' },
  { minimum: 55, grade: 'C' },
  { minimum: 50, grade: 'C-' },
  { minimum: 40, grade: 'D' },
  { minimum: 0, grade: 'F' },
];

export function getLetterGrade(score) {
  const value = Number(score);
  if (!Number.isFinite(value) || value < 0 || value > 100) return 'N/A';
  return gradeScale.find((band) => value >= band.minimum).grade;
}

function readResults() {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  const savedResults = window.localStorage.getItem(STORAGE_KEY);
  if (!savedResults) return {};
  try {
    const results = JSON.parse(savedResults);
    return results && typeof results === 'object' && !Array.isArray(results) ? results : {};
  } catch {
    return {};
  }
}

export async function getGrades(studentId, examId = null) {
  const results = readResults();
  const studentGrades = Array.isArray(results[studentId]) ? results[studentId].map((result) => ({ ...result })) : [];
  return examId ? studentGrades.filter((result) => result.examId === examId) : studentGrades;
}

export async function getAllGradeRows() {
  const [{ data: students }, results] = await Promise.all([getStudents(1, 10000), Promise.resolve(readResults())]);
  return students.flatMap((student) => (results[student.id] || []).map((grade) => ({
    ...grade,
    studentId: student.id,
    studentName: student.name,
    email: student.email,
    section: student.section,
    studentStatus: student.status,
  })));
}

export async function saveGrade(teacherId, studentId, course, score, exam = null) {
  if (score === '' || score === null || score === undefined) {
    throw new Error('Enter a score from 0 to 100.');
  }
  const numericScore = Number(score);
  if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100) {
    throw new Error('Enter a score from 0 to 100.');
  }
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('Grade storage is only available in a browser.');
  }

  const { data: students } = await getStudents(1, 10000);
  const student = students.find((record) => record.id === studentId);
  if (!student) throw new Error('Student not found.');
  const teachers = await getTeachers();
  const teacher = teachers.find((record) => record.id === teacherId && record.status === 'Active');
  if (!teacher) throw new Error('Active teacher not found.');
  if (!(teacher.sections || []).includes(student.section)) {
    throw new Error('This teacher is not assigned to the student’s section.');
  }
  if (!(student.courses || []).includes(course)) {
    throw new Error('A result can only be entered for a course the student is enrolled in.');
  }
  if (exam?.status === 'Completed') throw new Error('Marks cannot be changed after this examination is completed.');
  if (exam && !(exam.courses || []).some((examCourse) => examCourse.name === course)) {
    throw new Error('This subject is not included in the selected examination.');
  }

  const results = readResults();
  const result = {
    course,
    examId: exam?.id || null,
    examName: exam?.name || 'General result',
    score: numericScore,
    grade: getLetterGrade(numericScore),
    updatedAt: new Date().toISOString(),
  };
  const studentResults = Array.isArray(results[studentId]) ? results[studentId] : [];
  results[studentId] = [...studentResults.filter((entry) => !(entry.course === course && (entry.examId || null) === (exam?.id || null))), result];
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(results));
  return { ...result };
}
