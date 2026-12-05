import 'dotenv/config';
import { createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb } from './db.js';
import { mockClasses, mockStudents, mockTeachers, courseCatalog } from '../../src/data/mockData.js';

const schoolName = String(process.env.SEED_SCHOOL_NAME || '').trim();
const schoolSlug = String(process.env.SEED_SCHOOL_SLUG || '').trim().toLowerCase();
const adminName = String(process.env.SEED_ADMIN_NAME || '').trim();
const adminEmail = String(process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
const adminPassword = String(process.env.SEED_ADMIN_PASSWORD || '');
const seedDemoData = process.env.SEED_DEMO_DATA === 'true';
const keyForEmail = (email) => createHash('sha256').update(email).digest('hex');

if (!schoolName || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(schoolSlug) || !adminName || !adminEmail.includes('@') || adminPassword.length < 12) {
  console.error('Set SEED_SCHOOL_NAME, SEED_SCHOOL_SLUG, SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, and a SEED_ADMIN_PASSWORD of at least 12 characters.');
  process.exitCode = 1;
} else {
  try {
    const db = getDb();
    const schoolRef = db.collection('schools').doc(schoolSlug);
    await schoolRef.set({ slug: schoolSlug, name: schoolName, createdAt: new Date(), updatedAt: new Date() }, { merge: true });
    const users = schoolRef.collection('users');
    const adminRef = users.doc(keyForEmail(adminEmail));
    const adminPasswordHash = await bcrypt.hash(adminPassword, 12);
    await adminRef.set({ email: adminEmail, passwordHash: adminPasswordHash, role: 'admin', name: adminName, isActive: true, updatedAt: new Date() }, { merge: true });

    if (seedDemoData) {
      const demoStudentPasswordHash = await bcrypt.hash('student123', 12);
      const demoTeacherPasswordHash = await bcrypt.hash('teacher123', 12);
      const demoAdminPasswordHash = await bcrypt.hash('admin123', 12);
      const courses = courseCatalog.map((name) => ({ id: `course-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, name, code: '', description: '' }));
      const batch = db.batch();
      for (const course of courses) batch.set(schoolRef.collection('courses').doc(course.id), { ...course, classIds: mockClasses.filter((schoolClass) => schoolClass.courseIds.includes(course.id)).map((schoolClass) => schoolClass.id) }, { merge: true });
      for (const schoolClass of mockClasses) batch.set(schoolRef.collection('classes').doc(schoolClass.id), { ...schoolClass, teacherIds: mockTeachers.filter((teacher) => teacher.sections.includes(schoolClass.name)).map((teacher) => teacher.id), studentIds: mockStudents.filter((student) => student.section === schoolClass.name).map((student) => student.id) }, { merge: true });

      for (const teacher of mockTeachers) {
        const userId = keyForEmail(teacher.email.toLowerCase());
        batch.set(schoolRef.collection('teachers').doc(teacher.id), { ...teacher, userId }, { merge: true });
        batch.set(users.doc(userId), {
          email: teacher.email.toLowerCase(),
          passwordHash: demoTeacherPasswordHash,
          role: 'teacher',
          name: teacher.name,
          teacherProfileId: teacher.id,
          isActive: teacher.status === 'Active',
          updatedAt: new Date(),
        }, { merge: true });
      }

      for (const student of mockStudents) {
        const userId = keyForEmail(student.email.toLowerCase());
        batch.set(schoolRef.collection('students').doc(student.id), { ...student, userId, courses: [...student.courses] }, { merge: true });
        batch.set(users.doc(userId), {
          email: student.email.toLowerCase(),
          passwordHash: demoStudentPasswordHash,
          role: 'student',
          name: student.name,
          studentProfileId: student.id,
          isActive: student.status === 'Active',
          updatedAt: new Date(),
        }, { merge: true });
      }
      batch.set(users.doc(keyForEmail('admin@school.demo')), { email: 'admin@school.demo', passwordHash: demoAdminPasswordHash, role: 'admin', name: 'School Administrator', isActive: true }, { merge: true });
      await batch.commit();
    }

    console.log(`Firestore is ready for school “${schoolSlug}”.${seedDemoData ? ' Demo records were seeded.' : ''}`);
  } catch (error) {
    console.error('Could not seed Firestore:', error.message);
    process.exitCode = 1;
  }
}
