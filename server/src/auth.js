import { createHash, randomBytes } from 'node:crypto';
import { getDb } from './db.js';

const cookieName = process.env.COOKIE_NAME || 'sms_session';
const sessionHours = Math.min(Math.max(Number(process.env.SESSION_TTL_HOURS || 12), 1), 24 * 30);
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

export async function createSession(userId, schoolId) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + sessionHours * 60 * 60 * 1000);
  await getDb().collection('sessions').doc(hashToken(token)).set({ userId, schoolId, expiresAt, createdAt: new Date() });
  return { token, expiresAt };
}

export async function findSession(token) {
  if (!token) return null;
  const db = getDb();
  const sessionRef = db.collection('sessions').doc(hashToken(token));
  const sessionSnapshot = await sessionRef.get();
  if (!sessionSnapshot.exists) return null;

  const session = sessionSnapshot.data();
  const expiresAt = session.expiresAt?.toDate?.() || new Date(session.expiresAt);
  if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date()) {
    await sessionRef.delete();
    return null;
  }

  const userSnapshot = await db.collection('schools').doc(session.schoolId).collection('users').doc(session.userId).get();
  if (!userSnapshot.exists || userSnapshot.data().isActive === false) {
    await sessionRef.delete();
    return null;
  }
  const schoolSnapshot = await db.collection('schools').doc(session.schoolId).get();
  const user = userSnapshot.data();
  const school = schoolSnapshot.data() || {};
  return {
    id: userSnapshot.id,
    schoolId: session.schoolId,
    email: user.email,
    role: user.role,
    name: user.name,
    isActive: user.isActive !== false,
    studentProfileId: user.studentProfileId || null,
    teacherProfileId: user.teacherProfileId || null,
    schoolSlug: school.slug || session.schoolId,
    schoolName: school.name || '',
    expiresAt,
  };
}

export async function revokeSession(token) {
  if (token) await getDb().collection('sessions').doc(hashToken(token)).delete();
}

export function setSessionCookie(response, token, expiresAt) {
  response.cookie(cookieName, token, { ...cookieOptions, expires: expiresAt });
}

export function clearSessionCookie(response) {
  response.clearCookie(cookieName, cookieOptions);
}

export function getSessionToken(request) {
  return request.cookies?.[cookieName] || '';
}

export async function requireSession(request, response, next) {
  try {
    const session = await findSession(getSessionToken(request));
    if (!session) return response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } });
    request.auth = session;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function allowRoles(...roles) {
  return (request, response, next) => {
    if (!request.auth || !roles.includes(request.auth.role)) {
      return response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You do not have access to this action.' } });
    }
    return next();
  };
}

export function sessionUser(session) {
  return {
    id: session.studentProfileId || session.teacherProfileId || session.id,
    userId: session.id,
    studentProfileId: session.studentProfileId || null,
    teacherProfileId: session.teacherProfileId || null,
    schoolId: session.schoolId,
    schoolSlug: session.schoolSlug,
    schoolName: session.schoolName,
    email: session.email,
    role: session.role,
    name: session.name,
  };
}
