import { apiRequest } from './httpApi';
import { getStudents, updateStudent } from './studentApi';
import { getClasses, updateClass } from './classApi';

async function listCourses() {
  const { data } = await apiRequest('/records/courses');
  const classes = await getClasses();
  return data.map((course) => ({
    ...course,
    classIds: classes.filter((schoolClass) => (schoolClass.courseIds || []).includes(course.id)).map((schoolClass) => schoolClass.id),
  }));
}

function validateCourse(courseData, courses, classes, excludeId) {
  const name = String(courseData.name || '').trim();
  if (!name) throw new Error('Enter a course name.');
  if (courses.some((course) => course.id !== excludeId && course.name.toLowerCase() === name.toLowerCase())) throw new Error('A course with this name already exists.');
  if (!Array.isArray(courseData.classIds) || !courseData.classIds.length) throw new Error('Choose at least one class for this course.');
  if (courseData.classIds.some((id) => !classes.some((schoolClass) => schoolClass.id === id))) throw new Error('Choose valid class assignments.');
}

async function syncClassAssignments(courseId, selectedIds) {
  const selected = new Set(selectedIds);
  const classes = await getClasses();
  for (const schoolClass of classes) {
    const courseIds = selected.has(schoolClass.id)
      ? [...new Set([...(schoolClass.courseIds || []), courseId])]
      : (schoolClass.courseIds || []).filter((id) => id !== courseId);
    if (courseIds.length !== (schoolClass.courseIds || []).length || courseIds.some((id) => !(schoolClass.courseIds || []).includes(id)) || (schoolClass.courseIds || []).some((id) => !courseIds.includes(id))) {
      await updateClass(schoolClass.id, { ...schoolClass, courseIds });
    }
  }
}

async function renameStudentCourse(previousName, nextName) {
  if (previousName === nextName) return;
  const { data: students } = await getStudents(1, 1000);
  for (const student of students) {
    if ((student.courses || []).includes(previousName)) {
      const courses = student.courses.map((course) => course === previousName ? nextName : course);
      await updateStudent(student.id, { ...student, courses: [...new Set(courses)] });
    }
  }
  const { data: results } = await apiRequest('/records/results');
  for (const result of results) {
    if (result.course === previousName) await apiRequest(`/records/results/${encodeURIComponent(result.id)}`, { method: 'PATCH', body: JSON.stringify({ course: nextName }) });
  }
}

export async function getCourses() {
  return listCourses();
}

export async function createCourse(courseData) {
  const [courses, classes] = await Promise.all([listCourses(), getClasses()]);
  validateCourse(courseData, courses, classes);
  const body = {
    name: String(courseData.name).trim(),
    code: String(courseData.code || '').trim(),
    description: String(courseData.description || '').trim(),
    classIds: [...new Set(courseData.classIds)],
  };
  const { data: course } = await apiRequest('/records/courses', { method: 'POST', body: JSON.stringify(body) });
  await syncClassAssignments(course.id, body.classIds);
  return (await listCourses()).find((record) => record.id === course.id);
}

export async function updateCourse(id, courseData) {
  const [courses, classes] = await Promise.all([listCourses(), getClasses()]);
  const existing = courses.find((course) => course.id === id);
  if (!existing) throw new Error('Course not found.');
  validateCourse(courseData, courses, classes, id);
  const body = {
    name: String(courseData.name).trim(),
    code: String(courseData.code || '').trim(),
    description: String(courseData.description || '').trim(),
    classIds: [...new Set(courseData.classIds)],
  };
  const { data } = await apiRequest(`/records/courses/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) });
  await renameStudentCourse(existing.name, body.name);
  await syncClassAssignments(id, body.classIds);
  return (await listCourses()).find((course) => course.id === id) || data;
}
