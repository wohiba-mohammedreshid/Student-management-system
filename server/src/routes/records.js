import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { getDb } from '../db.js';
import { allowRoles, requireSession } from '../auth.js';
import { createProfileAndAccount, deleteProfileAndAccount, isValidInitialPassword, updateProfileAndAccount } from '../profileAccounts.js';
import { notifyStudent } from '../notificationService.js';

const router = Router();
const kinds = new Set(['teachers', 'classes', 'courses', 'examinations', 'results']);
const rootFor = (schoolId) => getDb().collection('schools').doc(schoolId);

function apiError(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

function recordRows(snapshot) {
  return snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
}

async function notifyStudentSafely(notification) {
  try {
    return await notifyStudent(notification);
  } catch (error) {
    console.error('Record saved but its notification could not be created:', error.message);
    return { warning: 'The record was saved, but its notification could not be created.' };
  }
}

async function readTeacherSections(auth) {
  if (!auth.teacherProfileId) return [];
  const teacher = await rootFor(auth.schoolId).collection('teachers').doc(auth.teacherProfileId).get();
  return teacher.exists && Array.isArray(teacher.data().sections) ? teacher.data().sections : [];
}

async function filterForRole(kind, rows, auth) {
  if (auth.role === 'admin') return rows;
  if (kind === 'teachers') return rows.filter((row) => row.id === auth.teacherProfileId);
  if (kind === 'classes') {
    const section = auth.role === 'student'
      ? (await rootFor(auth.schoolId).collection('students').doc(auth.studentProfileId || '_').get()).data()?.section
      : null;
    const sections = auth.role === 'teacher' ? await readTeacherSections(auth) : [section];
    return rows.filter((row) => sections.includes(row.name));
  }
  if (kind === 'results') {
    if (auth.role === 'student') return rows.filter((row) => row.studentId === auth.studentProfileId);
    if (auth.role === 'teacher') {
      const sections = await readTeacherSections(auth);
      const students = await rootFor(auth.schoolId).collection('students').get();
      const assignedStudentIds = new Set(students.docs.filter((doc) => sections.includes(doc.data().section)).map((doc) => doc.id));
      return rows.filter((row) => assignedStudentIds.has(row.studentId));
    }
    return [];
  }
  return rows;
}

async function validateAssignments(kind, record, root) {
  if (kind === 'teachers') {
    const classes = recordRows(await root.collection('classes').get());
    const courses = recordRows(await root.collection('courses').get());
    if ((record.sections || []).some((section) => !classes.some((schoolClass) => schoolClass.name === section))) throw apiError(400, 'INVALID_ASSIGNMENT', 'Choose classes from this school.');
    if ((record.subjects || []).some((subject) => !courses.some((course) => course.name === subject))) throw apiError(400, 'INVALID_ASSIGNMENT', 'Choose courses from this school.');
  }
  if (kind === 'classes') {
    for (const [field, collection] of [['teacherIds', 'teachers'], ['studentIds', 'students'], ['courseIds', 'courses']]) {
      const records = recordRows(await root.collection(collection).get());
      if ((record[field] || []).some((id) => !records.some((item) => item.id === id))) throw apiError(400, 'INVALID_ASSIGNMENT', `Choose ${collection} from this school.`);
    }
  }
  if (kind === 'courses') {
    const classes = recordRows(await root.collection('classes').get());
    if ((record.classIds || []).some((id) => !classes.some((schoolClass) => schoolClass.id === id))) throw apiError(400, 'INVALID_ASSIGNMENT', 'Choose classes from this school.');
  }
  if (kind === 'examinations') {
    const courses = recordRows(await root.collection('courses').get());
    if ((record.courseIds || []).some((id) => !courses.some((course) => course.id === id))) throw apiError(400, 'INVALID_ASSIGNMENT', 'Choose courses from this school.');
  }
}

router.get('/records/:kind', requireSession, async (request, response, next) => {
  const { kind } = request.params;
  if (!kinds.has(kind)) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Record type not found.' } });
  try {
    if (kind === 'teachers' && !['admin', 'teacher'].includes(request.auth.role)) return response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You do not have access to this data.' } });
    const snapshot = await rootFor(request.auth.schoolId).collection(kind).get();
    let rows = await filterForRole(kind, recordRows(snapshot), request.auth);
    if (kind === 'classes') {
      const [teachers, students] = await Promise.all([
        rootFor(request.auth.schoolId).collection('teachers').get(),
        rootFor(request.auth.schoolId).collection('students').get(),
      ]);
      const teacherRows = recordRows(teachers);
      const studentRows = recordRows(students);
      rows = rows.map((schoolClass) => ({
        ...schoolClass,
        teacherIds: teacherRows.filter((teacher) => (teacher.sections || []).includes(schoolClass.name)).map((teacher) => teacher.id),
        studentIds: studentRows.filter((student) => student.section === schoolClass.name).map((student) => student.id),
      }));
    }
    if (kind === 'examinations') {
      const courses = recordRows(await rootFor(request.auth.schoolId).collection('courses').get());
      rows = rows.map((exam) => ({ ...exam, courses: (exam.courseIds || []).map((id) => courses.find((course) => course.id === id)).filter(Boolean) }));
    }
    return response.json({ data: rows });
  } catch (error) {
    return next(error);
  }
});

router.post('/records/:kind', requireSession, async (request, response, next) => {
  const { kind } = request.params;
  if (!kinds.has(kind)) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Record type not found.' } });
  const allowedRoles = kind === 'results' ? ['admin', 'teacher'] : ['admin'];
  if (!allowedRoles.includes(request.auth.role)) return response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You do not have access to this action.' } });
  try {
    const body = request.body && typeof request.body === 'object' ? request.body : {};
    const id = randomUUID();
    const record = { ...body, id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    delete record.password;
    if (kind === 'teachers') {
      record.name = String(record.name || '').trim();
      record.email = String(record.email || '').trim().toLowerCase();
      if (!record.name || !record.email.includes('@') || !['Active', 'Inactive'].includes(record.status)) {
        throw apiError(400, 'VALIDATION_ERROR', 'Enter a teacher name, valid email, and valid status.');
      }
      if (!isValidInitialPassword(body.password)) throw apiError(400, 'VALIDATION_ERROR', 'Set an initial password between 12 and 256 characters.');
      record.sections = Array.isArray(record.sections) ? [...new Set(record.sections.map(String))] : [];
      record.subjects = Array.isArray(record.subjects) ? [...new Set(record.subjects.map(String))] : [];
    }
    if (kind === 'classes' && !String(record.name || '').trim()) throw apiError(400, 'VALIDATION_ERROR', 'Enter a class name.');
    if (kind === 'courses' && !String(record.name || '').trim()) throw apiError(400, 'VALIDATION_ERROR', 'Enter a course name.');
    if (kind === 'examinations' && (!String(record.name || '').trim() || !Array.isArray(record.courseIds) || !record.courseIds.length)) throw apiError(400, 'VALIDATION_ERROR', 'Enter an examination name and select at least one course.');
    if (kind === 'results') await validateResult(record, request.auth);
    const root = rootFor(request.auth.schoolId);
    await validateAssignments(kind, record, root);
    if (kind === 'teachers') {
      await createProfileAndAccount({
        schoolId: request.auth.schoolId,
        profileCollection: 'teachers',
        profileId: id,
        profile: record,
        password: body.password,
      });
    } else {
      await root.collection(kind).doc(id).set(record);
    }
    const notificationSummary = kind === 'results'
      ? await notifyStudentSafely({
        schoolRef: root,
        studentId: record.studentId,
        eventType: 'results',
        title: `New result posted: ${record.course}`,
        message: `${record.examName || 'Your result'}: ${record.score}%${record.grade ? ` (${record.grade})` : ''}.`,
      })
      : undefined;
    return response.status(201).json({ data: record, ...(notificationSummary ? { notificationSummary } : {}) });
  } catch (error) {
    return next(error);
  }
});

router.patch('/records/:kind/:id', requireSession, async (request, response, next) => {
  const { kind, id } = request.params;
  if (!kinds.has(kind)) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Record type not found.' } });
  if (kind === 'results' ? !['admin', 'teacher'].includes(request.auth.role) : request.auth.role !== 'admin') {
    return response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You do not have access to this action.' } });
  }
  try {
    const ref = rootFor(request.auth.schoolId).collection(kind).doc(id);
    const snapshot = await ref.get();
    if (!snapshot.exists) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Record not found.' } });
    const current = snapshot.data();
    const changes = { ...(request.body || {}), updatedAt: new Date().toISOString() };
    delete changes.id;
    delete changes.password;
    const updated = { ...current, ...changes, id };
    if (kind === 'results') await validateResult(updated, request.auth);
    await validateAssignments(kind, updated, rootFor(request.auth.schoolId));
    if (kind === 'teachers') {
      updated.name = String(updated.name || '').trim();
      updated.email = String(updated.email || '').trim().toLowerCase();
      if (!updated.name || !updated.email.includes('@') || !['Active', 'Inactive'].includes(updated.status)) {
        throw apiError(400, 'VALIDATION_ERROR', 'Enter a teacher name, valid email, and valid status.');
      }
      if (request.body?.password !== undefined && request.body.password !== '' && !isValidInitialPassword(request.body.password)) {
        throw apiError(400, 'VALIDATION_ERROR', 'Set a password between 12 and 256 characters.');
      }
      const teacherChanges = { ...changes, name: updated.name, email: updated.email, status: updated.status };
      await updateProfileAndAccount({
        schoolId: request.auth.schoolId,
        profileCollection: 'teachers',
        profileId: id,
        changes: teacherChanges,
        password: request.body?.password || undefined,
      });
    } else {
      await ref.set(changes, { merge: true });
    }
    const resultChanged = kind === 'results'
      && (Number(current.score) !== Number(updated.score) || current.grade !== updated.grade);
    const notificationSummary = resultChanged
      ? await notifyStudentSafely({
        schoolRef: rootFor(request.auth.schoolId),
        studentId: updated.studentId,
        eventType: 'results',
        title: `Result updated: ${updated.course}`,
        message: `${updated.examName || 'Your result'}: ${updated.score}%${updated.grade ? ` (${updated.grade})` : ''}.`,
      })
      : undefined;
    return response.json({ data: updated, ...(notificationSummary ? { notificationSummary } : {}) });
  } catch (error) {
    return next(error);
  }
});

router.delete('/records/:kind/:id', requireSession, allowRoles('admin'), async (request, response, next) => {
  const { kind, id } = request.params;
  if (!kinds.has(kind)) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Record type not found.' } });
  try {
    const ref = rootFor(request.auth.schoolId).collection(kind).doc(id);
    if (kind === 'teachers') {
      await deleteProfileAndAccount({
        schoolId: request.auth.schoolId,
        profileCollection: 'teachers',
        profileId: id,
      });
    } else {
      const snapshot = await ref.get();
      if (!snapshot.exists) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Record not found.' } });
      await ref.delete();
    }
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
});

router.get('/attendance', requireSession, async (request, response, next) => {
  try {
    const date = String(request.query.date || '').trim();
    if (!date) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Choose an attendance date.' } });
    const doc = await rootFor(request.auth.schoolId).collection('attendance').doc(date).get();
    const statuses = doc.exists && doc.data().statuses && typeof doc.data().statuses === 'object' ? { ...doc.data().statuses } : {};
    if (request.auth.role === 'student') {
      const ownStatus = statuses[request.auth.studentProfileId];
      return response.json({ data: ownStatus ? { [request.auth.studentProfileId]: ownStatus } : {} });
    }
    if (request.auth.role === 'teacher') {
      const sections = await readTeacherSections(request.auth);
      const students = await rootFor(request.auth.schoolId).collection('students').get();
      const allowedIds = new Set(students.docs.filter((student) => sections.includes(student.data().section)).map((student) => student.id));
      return response.json({ data: Object.fromEntries(Object.entries(statuses).filter(([studentId]) => allowedIds.has(studentId))) });
    }
    return response.json({ data: statuses });
  } catch (error) {
    return next(error);
  }
});

router.get('/attendance/history', requireSession, async (request, response, next) => {
  try {
    const fromDate = String(request.query.from || '');
    const toDate = String(request.query.to || '');
    const snapshot = await rootFor(request.auth.schoolId).collection('attendance').get();
    let records = snapshot.docs.map((doc) => ({ date: doc.id, statuses: doc.data().statuses || {} }))
      .filter((record) => (!fromDate || record.date >= fromDate) && (!toDate || record.date <= toDate))
      .sort((left, right) => left.date.localeCompare(right.date));
    if (request.auth.role !== 'admin') {
      const ownId = request.auth.role === 'student' ? request.auth.studentProfileId : null;
      const sections = request.auth.role === 'teacher' ? await readTeacherSections(request.auth) : [];
      const students = request.auth.role === 'teacher' ? await rootFor(request.auth.schoolId).collection('students').get() : null;
      const allowedIds = request.auth.role === 'teacher'
        ? new Set(students.docs.filter((student) => sections.includes(student.data().section)).map((student) => student.id))
        : new Set([ownId]);
      records = records.map((record) => ({ ...record, statuses: Object.fromEntries(Object.entries(record.statuses).filter(([studentId]) => allowedIds.has(studentId))) }));
    }
    return response.json({ data: records });
  } catch (error) {
    return next(error);
  }
});

router.put('/attendance', requireSession, allowRoles('admin', 'teacher'), async (request, response, next) => {
  try {
    const date = String(request.query.date || request.body?.date || '').trim();
    const statuses = request.body?.statuses;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !statuses || typeof statuses !== 'object' || Array.isArray(statuses)) {
      return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Choose a valid date and attendance records.' } });
    }
    const allowedStatuses = new Set(['Present', 'Absent', 'Late', 'Excused']);
    const filteredStatuses = Object.fromEntries(Object.entries(statuses).filter(([, status]) => allowedStatuses.has(status)));
    const attendanceRef = rootFor(request.auth.schoolId).collection('attendance').doc(date);
    const currentAttendance = await attendanceRef.get();
    const priorStatuses = currentAttendance.data()?.statuses || {};
    if (request.auth.role === 'teacher') {
      const sections = await readTeacherSections(request.auth);
      const students = await rootFor(request.auth.schoolId).collection('students').get();
      const allowedIds = new Set(students.docs.filter((student) => sections.includes(student.data().section)).map((student) => student.id));
      if (Object.keys(filteredStatuses).some((studentId) => !allowedIds.has(studentId))) return response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You can only record attendance for your assigned students.' } });
    }
    await attendanceRef.set({ date, statuses: filteredStatuses, updatedAt: new Date().toISOString(), updatedBy: request.auth.id });
    const changedEntries = Object.entries(filteredStatuses).filter(([studentId, status]) => priorStatuses[studentId] !== status);
    let notificationSummary;
    try {
      const summaries = await Promise.all(changedEntries.map(([studentId, status]) => notifyStudent({
        schoolRef: rootFor(request.auth.schoolId),
        studentId,
        eventType: 'attendance',
        title: 'Attendance updated',
        message: `Your attendance for ${date} was marked ${status}.`,
      })));
      notificationSummary = summaries.reduce((total, summary) => ({
        created: total.created + (summary.created || 0),
        emailSent: total.emailSent + (summary.emailSent || 0),
        emailFailed: total.emailFailed + (summary.emailFailed || 0),
        emailNotConfigured: total.emailNotConfigured + (summary.emailNotConfigured || 0),
      }), { created: 0, emailSent: 0, emailFailed: 0, emailNotConfigured: 0 });
    } catch (error) {
      console.error('Attendance saved but notifications could not be created:', error.message);
      notificationSummary = { warning: 'Attendance was saved, but notifications could not be created.' };
    }
    return response.json({ data: filteredStatuses, notificationSummary });
  } catch (error) {
    return next(error);
  }
});

router.get('/settings', requireSession, async (request, response, next) => {
  try {
    const root = rootFor(request.auth.schoolId);
    const [school, user] = await Promise.all([
      root.get(),
      root.collection('userSettings').doc(request.auth.id).get(),
    ]);
    return response.json({
      institution: school.data()?.institution || {},
      userSettings: user.exists ? user.data().settings || {} : {},
    });
  } catch (error) {
    return next(error);
  }
});

router.patch('/settings', requireSession, async (request, response, next) => {
  try {
    const { institution, userSettings } = request.body || {};
    const root = rootFor(request.auth.schoolId);
    if (institution !== undefined && request.auth.role !== 'admin') return response.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only an administrator can update school settings.' } });
    const writes = [];
    if (institution && typeof institution === 'object') {
      writes.push(root.set({ institution: { ...institution }, updatedAt: new Date().toISOString() }, { merge: true }));
    }
    if (userSettings && typeof userSettings === 'object') {
      const profile = userSettings.profile || {};
      const name = String(profile.name || '').trim();
      const email = String(profile.email || '').trim().toLowerCase();
      if (name && email.includes('@')) {
        const userRef = root.collection('users').doc(request.auth.id);
        if (email !== request.auth.email) {
          const duplicate = await root.collection('users').where('email', '==', email).limit(1).get();
          if (duplicate.docs.some((doc) => doc.id !== userRef.id)) return response.status(409).json({ error: { code: 'DUPLICATE_RECORD', message: 'That email is already used by another school account.' } });
        }
        writes.push(userRef.set({ name, email, updatedAt: new Date().toISOString() }, { merge: true }));
      }
      writes.push(root.collection('userSettings').doc(request.auth.id).set({ settings: { ...userSettings }, updatedAt: new Date().toISOString() }, { merge: true }));
    }
    await Promise.all(writes);
    return response.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

async function validateResult(record, auth) {
  const score = Number(record.score);
  if (!record.studentId || !record.course || !Number.isFinite(score) || score < 0 || score > 100) {
    throw apiError(400, 'VALIDATION_ERROR', 'Choose a student and course, and enter a score from 0 to 100.');
  }
  const root = rootFor(auth.schoolId);
  const student = await root.collection('students').doc(String(record.studentId)).get();
  if (!student.exists) throw apiError(404, 'NOT_FOUND', 'Student not found.');
  if (!Array.isArray(student.data().courses) || !student.data().courses.includes(record.course)) {
    throw apiError(400, 'INVALID_COURSE', 'This student is not enrolled in the selected course.');
  }
  if (auth.role === 'teacher') {
    const sections = await readTeacherSections(auth);
    if (!sections.includes(student.data().section)) throw apiError(403, 'FORBIDDEN', 'You are not assigned to this student.');
  }
  if (record.examId) {
    const exam = await root.collection('examinations').doc(String(record.examId)).get();
    if (!exam.exists || exam.data().status === 'Completed') throw apiError(400, 'INVALID_EXAM', 'This examination is unavailable for changes.');
    if (!record.courseId || !(exam.data().courseIds || []).includes(record.courseId)) {
      throw apiError(400, 'INVALID_EXAM', 'The course is not part of this examination.');
    }
  }
}

export default router;
