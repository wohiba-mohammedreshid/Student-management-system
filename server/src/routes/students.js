import { Router } from 'express';
import { getDb } from '../db.js';
import { allowRoles, requireSession } from '../auth.js';
import { createProfileAndAccount, deleteProfileAndAccount, isValidInitialPassword, updateProfileAndAccount } from '../profileAccounts.js';

const router = Router();
const statuses = new Set(['Active', 'Inactive', 'Graduated']);

function apiError(status, code, message, fields = {}) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  error.fields = fields;
  return error;
}

const collectionFor = (schoolId) => getDb().collection('schools').doc(schoolId).collection('students');
const schoolFor = (schoolId) => getDb().collection('schools').doc(schoolId);

async function resolveClass(schoolId, section) {
  const normalized = String(section || 'Unassigned').trim() || 'Unassigned';
  if (normalized === 'Unassigned') return { section: normalized, classId: null };
  const classes = await schoolFor(schoolId).collection('classes').where('name', '==', normalized).limit(1).get();
  if (classes.empty) throw apiError(400, 'INVALID_ASSIGNMENT', 'Choose a class from this school.');
  return { section: normalized, classId: classes.docs[0].id };
}

function normalizeStudent(record) {
  return {
    id: record.id,
    name: record.name || '',
    email: record.email || '',
    phone: record.phone || '',
    enrollmentDate: record.enrollmentDate || '',
    status: record.status || 'Active',
    classId: record.classId || null,
    section: record.section || 'Unassigned',
    courses: Array.isArray(record.courses) ? record.courses : [],
    courseIds: Array.isArray(record.courseIds) ? record.courseIds : [],
  };
}

async function visibleStudents(auth) {
  const collection = collectionFor(auth.schoolId);
  if (auth.role === 'student') {
    if (!auth.studentProfileId) return [];
    const own = await collection.doc(auth.studentProfileId).get();
    return own.exists ? [normalizeStudent({ ...own.data(), id: own.id })] : [];
  }

  const snapshots = await collection.get();
  const students = snapshots.docs.map((doc) => normalizeStudent({ ...doc.data(), id: doc.id }));
  if (auth.role !== 'teacher') return students;

  if (!auth.teacherProfileId) return [];
  const teacher = await getDb().collection('schools').doc(auth.schoolId)
    .collection('teachers').doc(auth.teacherProfileId).get();
  const sections = teacher.exists && Array.isArray(teacher.data().sections) ? teacher.data().sections : [];
  return students.filter((student) => sections.includes(student.section));
}

router.get('/', requireSession, async (request, response, next) => {
  try {
    const page = Math.max(1, Number.parseInt(request.query.page, 10) || 1);
    const limit = Math.min(1000, Math.max(1, Number.parseInt(request.query.limit, 10) || 10));
    const search = String(request.query.search || '').trim().slice(0, 120).toLowerCase();
    const allStudents = await visibleStudents(request.auth);
    const filtered = search ? allStudents.filter((student) => [student.name, student.email, student.phone, student.status, student.section, ...student.courses].join(' ').toLowerCase().includes(search)) : allStudents;
    filtered.sort((left, right) => left.name.localeCompare(right.name));
    const total = filtered.length;
    const pageCount = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, pageCount);
    const start = (safePage - 1) * limit;
    return response.json({ data: filtered.slice(start, start + limit), total, page: safePage, limit });
  } catch (error) {
    return next(error);
  }
});

router.post('/', requireSession, allowRoles('admin'), async (request, response, next) => {
  const body = request.body || {};
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const status = body.status || 'Active';
  if (!name || !email.includes('@') || !statuses.has(status)) {
    return next(apiError(400, 'VALIDATION_ERROR', 'Enter a name, valid email, and valid status.'));
  }
  if (!isValidInitialPassword(body.password)) {
    return next(apiError(400, 'VALIDATION_ERROR', 'Set an initial password between 12 and 256 characters.', { password: 'Use 12 to 256 characters.' }));
  }
  try {
    const collection = collectionFor(request.auth.schoolId);
    const assignment = await resolveClass(request.auth.schoolId, body.section);
    const doc = collection.doc();
    const record = {
      name,
      email,
      phone: String(body.phone || '').trim(),
      enrollmentDate: String(body.enrollmentDate || ''),
      status,
      ...assignment,
      courses: Array.isArray(body.courses) ? [...new Set(body.courses.map(String))] : [],
      courseIds: Array.isArray(body.courseIds) ? [...new Set(body.courseIds.map(String))] : [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await createProfileAndAccount({
      schoolId: request.auth.schoolId,
      profileCollection: 'students',
      profileId: doc.id,
      profile: record,
      password: body.password,
    });
    return response.status(201).json({ data: normalizeStudent({ ...record, id: doc.id }), studentNumber: `STU-${doc.id.slice(0, 8).toUpperCase()}` });
  } catch (error) {
    return next(error);
  }
});

router.get('/:id', requireSession, async (request, response, next) => {
  try {
    const visible = await visibleStudents(request.auth);
    const student = visible.find((record) => record.id === request.params.id);
    if (!student) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Student not found.' } });
    return response.json({ data: student });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id', requireSession, allowRoles('admin'), async (request, response, next) => {
  const body = request.body || {};
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const status = body.status || 'Active';
  if (!name || !email.includes('@') || !statuses.has(status)) {
    return next(apiError(400, 'VALIDATION_ERROR', 'Enter a name, valid email, and valid status.'));
  }
  if (body.password !== undefined && body.password !== '' && !isValidInitialPassword(body.password)) {
    return next(apiError(400, 'VALIDATION_ERROR', 'Set a password between 12 and 256 characters.', { password: 'Use 12 to 256 characters.' }));
  }
  try {
    const assignment = await resolveClass(request.auth.schoolId, body.section);
    const updated = {
      name,
      email,
      phone: String(body.phone || '').trim(),
      enrollmentDate: String(body.enrollmentDate || ''),
      status,
      ...assignment,
      courses: Array.isArray(body.courses) ? [...new Set(body.courses.map(String))] : [],
      courseIds: Array.isArray(body.courseIds) ? [...new Set(body.courseIds.map(String))] : [],
      updatedAt: new Date(),
    };
    await updateProfileAndAccount({
      schoolId: request.auth.schoolId,
      profileCollection: 'students',
      profileId: request.params.id,
      changes: updated,
      password: body.password || undefined,
    });
    return response.json({ data: normalizeStudent({ ...updated, id: request.params.id }) });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', requireSession, allowRoles('admin'), async (request, response, next) => {
  try {
    await deleteProfileAndAccount({
      schoolId: request.auth.schoolId,
      profileCollection: 'students',
      profileId: request.params.id,
    });
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
});

export default router;
