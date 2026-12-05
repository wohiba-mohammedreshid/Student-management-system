import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb } from './db.js';

const profileCollections = ['students', 'teachers'];

function apiError(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

function accountFieldsFor(profileCollection) {
  if (!profileCollections.includes(profileCollection)) throw new Error('Unsupported profile collection.');
  const role = profileCollection === 'students' ? 'student' : 'teacher';
  return { role, profileField: `${role}ProfileId` };
}

export function isValidInitialPassword(password) {
  return typeof password === 'string' && password.length >= 12 && password.length <= 256;
}

export async function createProfileAndAccount({ schoolId, profileCollection, profileId, profile, password }) {
  const db = getDb();
  const school = db.collection('schools').doc(schoolId);
  const { role, profileField } = accountFieldsFor(profileCollection);
  const profileRef = school.collection(profileCollection).doc(profileId);
  const userRef = school.collection('users').doc(randomUUID());
  const passwordHash = await bcrypt.hash(password, 12);
  const email = profile.email;
  const emailQueries = [
    school.collection('users').where('email', '==', email).limit(1),
    school.collection('students').where('email', '==', email).limit(1),
    school.collection('teachers').where('email', '==', email).limit(1),
  ];

  await db.runTransaction(async (transaction) => {
    for (const query of emailQueries) {
      if (!(await transaction.get(query)).empty) {
        throw apiError(409, 'DUPLICATE_RECORD', 'A school account or profile already uses this email.');
      }
    }

    transaction.create(profileRef, profile);
    transaction.create(userRef, {
      email,
      passwordHash,
      role,
      name: profile.name,
      [profileField]: profileId,
      isActive: profile.status === 'Active',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });
}

export async function updateProfileAndAccount({ schoolId, profileCollection, profileId, changes, password }) {
  const db = getDb();
  const school = db.collection('schools').doc(schoolId);
  const { role, profileField } = accountFieldsFor(profileCollection);
  const profileRef = school.collection(profileCollection).doc(profileId);
  const users = school.collection('users');
  const passwordHash = password === undefined ? null : await bcrypt.hash(password, 12);

  await db.runTransaction(async (transaction) => {
    const currentProfile = await transaction.get(profileRef);
    if (!currentProfile.exists) throw apiError(404, 'NOT_FOUND', 'Profile not found.');

    const linkedAccounts = await transaction.get(users.where(profileField, '==', profileId));
    const usersWithEmail = await transaction.get(users.where('email', '==', changes.email).limit(2));
    const studentsWithEmail = await transaction.get(school.collection('students').where('email', '==', changes.email).limit(2));
    const teachersWithEmail = await transaction.get(school.collection('teachers').where('email', '==', changes.email).limit(2));
    const linkedUserIds = new Set(linkedAccounts.docs.map((account) => account.id));
    const profileEmailConflicts = [
      ...studentsWithEmail.docs.filter((record) => profileCollection !== 'students' || record.id !== profileId),
      ...teachersWithEmail.docs.filter((record) => profileCollection !== 'teachers' || record.id !== profileId),
    ];

    if (
      usersWithEmail.docs.some((account) => !linkedUserIds.has(account.id)) ||
      profileEmailConflicts.length
    ) {
      throw apiError(409, 'DUPLICATE_RECORD', 'A school account or profile already uses this email.');
    }

    transaction.update(profileRef, changes);
    if (passwordHash && linkedAccounts.empty) {
      transaction.create(users.doc(randomUUID()), {
        email: changes.email,
        passwordHash,
        role,
        name: changes.name,
        [profileField]: profileId,
        isActive: changes.status === 'Active',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
    for (const account of linkedAccounts.docs) {
      const accountChanges = {
        email: changes.email,
        name: changes.name,
        isActive: changes.status === 'Active',
        updatedAt: new Date(),
      };
      if (passwordHash) accountChanges.passwordHash = passwordHash;
      transaction.update(account.ref, accountChanges);
    }
  });
}

export async function deleteProfileAndAccount({ schoolId, profileCollection, profileId }) {
  const db = getDb();
  const school = db.collection('schools').doc(schoolId);
  const { profileField } = accountFieldsFor(profileCollection);
  const profileRef = school.collection(profileCollection).doc(profileId);
  const users = school.collection('users');

  await db.runTransaction(async (transaction) => {
    const profile = await transaction.get(profileRef);
    if (!profile.exists) throw apiError(404, 'NOT_FOUND', 'Profile not found.');

    const linkedAccounts = await transaction.get(users.where(profileField, '==', profileId));
    transaction.delete(profileRef);
    for (const account of linkedAccounts.docs) transaction.delete(account.ref);
  });
}
