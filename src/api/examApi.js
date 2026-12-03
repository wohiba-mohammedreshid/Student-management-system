import { apiRequest } from './httpApi';
import { getCourses } from './courseApi';

export async function getExams() {
  const { data } = await apiRequest('/records/examinations');
  return data;
}

export async function createExam(examData) {
  const courses = await getCourses();
  const exams = await getExams();
  const name = String(examData.name || '').trim();
  if (!name) throw new Error('Enter an examination name.');
  if (exams.some((exam) => exam.name.toLowerCase() === name.toLowerCase() && exam.academicYear === String(examData.academicYear))) throw new Error('An examination with this name already exists for that year.');
  if (!Array.isArray(examData.courseIds) || !examData.courseIds.length) throw new Error('Choose at least one subject for this examination.');
  if (examData.courseIds.some((id) => !courses.some((course) => course.id === id))) throw new Error('Choose valid examination subjects.');
  const { data: created } = await apiRequest('/records/examinations', {
    method: 'POST',
    body: JSON.stringify({
      name,
      term: String(examData.term || '').trim(),
      academicYear: String(examData.academicYear || '').trim(),
      startDate: examData.startDate || '',
      endDate: examData.endDate || '',
      description: String(examData.description || '').trim(),
      status: examData.status === 'Completed' ? 'Completed' : 'Open',
      courseIds: [...new Set(examData.courseIds)],
    }),
  });
  return (await getExams()).find((exam) => exam.id === created.id) || created;
}
