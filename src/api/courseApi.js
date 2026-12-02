import { getStudents, updateStudent } from './studentApi';
import { getClasses, updateClass } from './classApi';
import { courseCatalog } from './courseCatalog';

const STORAGE_KEY = 'student-management-system.courses.v1';
const GRADE_STORAGE_KEY = 'student-management-system.teacher-results.v2';
const initialCourseClasses = {
  Mathematics: ['class-section-a', 'class-section-b', 'class-section-c'],
  Science: ['class-section-a', 'class-section-b', 'class-section-c'],
  English: ['class-section-a', 'class-section-b', 'class-section-c'],
  History: ['class-section-a', 'class-section-b'],
  Art: ['class-section-a', 'class-section-b'],
  Geography: ['class-section-b', 'class-section-c'],
  'Computer Studies': ['class-section-b', 'class-section-c'],
};

function makeId(name) {
  return `course-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function readCourses() {
  if (typeof window === 'undefined' || !window.localStorage) return courseCatalog.map((name) => ({ id: makeId(name), name, code: '', description: '', classIds: initialCourseClasses[name] || [] }));
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return courseCatalog.map((name) => ({ id: makeId(name), name, code: '', description: '', classIds: initialCourseClasses[name] || [] }));
  try {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed)) return parsed.map((course) => ({ ...course, classIds: Array.isArray(course.classIds) ? [...course.classIds] : [] }));
  } catch {
    // Invalid demo records use the starter course catalog.
  }
  return courseCatalog.map((name) => ({ id: makeId(name), name, code: '', description: '', classIds: initialCourseClasses[name] || [] }));
}

function saveCourses(courses) {
  if (typeof window === 'undefined' || !window.localStorage) throw new Error('Course storage is only available in a browser.');
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
}

function validateCourse(courseData, courses, classes, excludeId) {
  const name = String(courseData.name || '').trim();
  if (!name) throw new Error('Enter a course name.');
  if (courses.some((course) => course.id !== excludeId && course.name.toLowerCase() === name.toLowerCase())) throw new Error('A course with this name already exists.');
  if (!Array.isArray(courseData.classIds) || !courseData.classIds.length) throw new Error('Choose at least one class for this course.');
  if (courseData.classIds.some((id) => !classes.some((schoolClass) => schoolClass.id === id))) throw new Error('Choose valid class assignments.');
}

async function syncClassAssignments(courseId, previousIds, nextIds) {
  const selected = new Set(nextIds);
  const previous = new Set(previousIds);
  const classes = await getClasses();
  for (const schoolClass of classes) {
    const hasCourse = schoolClass.courseIds.includes(courseId);
    const shouldHaveCourse = selected.has(schoolClass.id);
    if (hasCourse !== shouldHaveCourse || (previous.has(schoolClass.id) && !selected.has(schoolClass.id))) {
      const courseIds = shouldHaveCourse
        ? [...new Set([...schoolClass.courseIds, courseId])]
        : schoolClass.courseIds.filter((id) => id !== courseId);
      await updateClass(schoolClass.id, { ...schoolClass, courseIds });
    }
  }
}

async function renameStudentCourse(previousName, nextName) {
  if (previousName === nextName) return;
  const { data: students } = await getStudents(1, 10000);
  for (const student of students) {
    if ((student.courses || []).includes(previousName)) {
      const courses = student.courses.map((course) => course === previousName ? nextName : course);
      await updateStudent(student.id, { ...student, courses: [...new Set(courses)] });
    }
  }
  try {
    const results = JSON.parse(window.localStorage.getItem(GRADE_STORAGE_KEY) || '{}');
    let changed = false;
    Object.keys(results).forEach((studentId) => {
      if (!Array.isArray(results[studentId])) return;
      results[studentId] = results[studentId].map((result) => {
        if (result.course !== previousName) return result;
        changed = true;
        return { ...result, course: nextName };
      });
    });
    if (changed) window.localStorage.setItem(GRADE_STORAGE_KEY, JSON.stringify(results));
  } catch {
    // A damaged grade record should not block updating the course itself.
  }
}

export async function getCourses() {
  const [courses, classes] = await Promise.all([Promise.resolve(readCourses()), getClasses()]);
  return courses.map((course) => ({
    ...course,
    classIds: classes.filter((schoolClass) => schoolClass.courseIds.includes(course.id)).map((schoolClass) => schoolClass.id),
  }));
}

export async function createCourse(courseData) {
  const [courses, classes] = await Promise.all([getCourses(), getClasses()]);
  validateCourse(courseData, courses, classes);
  const baseId = makeId(courseData.name);
  const course = {
    id: courses.some((record) => record.id === baseId) ? `${baseId}-${Date.now()}` : baseId,
    name: String(courseData.name).trim(),
    code: String(courseData.code || '').trim(),
    description: String(courseData.description || '').trim(),
    classIds: [...new Set(courseData.classIds)],
  };
  const nextCourses = [...courses, course];
  saveCourses(nextCourses);
  await syncClassAssignments(course.id, [], course.classIds);
  return (await getCourses()).find((record) => record.id === course.id);
}

export async function updateCourse(id, courseData) {
  const [courses, classes] = await Promise.all([getCourses(), getClasses()]);
  const existing = courses.find((course) => course.id === id);
  if (!existing) throw new Error('Course not found.');
  validateCourse(courseData, courses, classes, id);
  const updatedCourse = {
    ...existing,
    name: String(courseData.name).trim(),
    code: String(courseData.code || '').trim(),
    description: String(courseData.description || '').trim(),
    classIds: [...new Set(courseData.classIds)],
  };
  saveCourses(courses.map((course) => course.id === id ? updatedCourse : course));
  await renameStudentCourse(existing.name, updatedCourse.name);
  await syncClassAssignments(id, existing.classIds, updatedCourse.classIds);
  return (await getCourses()).find((course) => course.id === id);
}
