import { apiRequest } from './httpApi';
import { getStudents } from './studentApi';
import { getCourses } from './courseApi';

export const gradeScale = [
  { minimum: 90, grade: 'A+' }, { minimum: 85, grade: 'A' }, { minimum: 80, grade: 'A-' },
  { minimum: 75, grade: 'B+' }, { minimum: 70, grade: 'B' }, { minimum: 65, grade: 'B-' },
  { minimum: 60, grade: 'C+' }, { minimum: 55, grade: 'C' }, { minimum: 50, grade: 'C-' },
  { minimum: 40, grade: 'D' }, { minimum: 0, grade: 'F' },
];

export function getLetterGrade(score) {
  const value = Number(score);
  if (!Number.isFinite(value) || value < 0 || value > 100) return 'N/A';
  return gradeScale.find((band) => value >= band.minimum).grade;
}

export async function getGrades(studentId, examId = null) {
  const { data } = await apiRequest('/records/results');
  return data.filter((result) => result.studentId === studentId && (!examId || result.examId === examId));
}

export async function getAllGradeRows() {
  const [{ data: students }, { data: results }] = await Promise.all([
    getStudents(1, 1000),
    apiRequest('/records/results'),
  ]);
  return results.flatMap((grade) => {
    const student = students.find((record) => record.id === grade.studentId);
    return student ? [{ ...grade, studentName: student.name, email: student.email, section: student.section, studentStatus: student.status }] : [];
  });
}

export async function saveGrade(_teacherId, studentId, course, score, exam = null) {
  if (score === '' || score === null || score === undefined) throw new Error('Enter a score from 0 to 100.');
  const numericScore = Number(score);
  if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100) throw new Error('Enter a score from 0 to 100.');

  const [{ data: students }, courses, { data: results }] = await Promise.all([
    getStudents(1, 1000),
    getCourses(),
    apiRequest('/records/results'),
  ]);
  const student = students.find((record) => record.id === studentId);
  if (!student) throw new Error('Student not found.');
  if (!(student.courses || []).includes(course)) throw new Error('A result can only be entered for a course the student is enrolled in.');
  if (exam?.status === 'Completed') throw new Error('Marks cannot be changed after this examination is completed.');
  const courseRecord = courses.find((record) => record.name === course);
  if (!courseRecord) throw new Error('Course not found.');
  if (exam && !(exam.courses || []).some((examCourse) => examCourse.id === courseRecord.id)) throw new Error('This subject is not included in the selected examination.');

  const result = {
    studentId,
    course,
    courseId: courseRecord.id,
    examId: exam?.id || null,
    examName: exam?.name || 'General result',
    score: numericScore,
    grade: getLetterGrade(numericScore),
    updatedAt: new Date().toISOString(),
  };
  const existing = results.find((item) => item.studentId === studentId && item.course === course && (item.examId || null) === (exam?.id || null));
  if (existing) {
    const response = await apiRequest(`/records/results/${encodeURIComponent(existing.id)}`, { method: 'PATCH', body: JSON.stringify(result) });
    return { ...response.data, notificationSummary: response.notificationSummary };
  }
  const response = await apiRequest('/records/results', { method: 'POST', body: JSON.stringify(result) });
  return { ...response.data, notificationSummary: response.notificationSummary };
}
