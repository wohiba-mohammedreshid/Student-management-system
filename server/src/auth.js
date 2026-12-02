import { createHash, randomBytes } from 'node:crypto';
import { pool } from './db.js';

const cookieName = process.env.COOKIE_NAME || 'sms_session';
const sessionHours = Math.min(Math.max(Number(process.env.SESSION_TTL_HOURS || 12), 1), 24 * 30);
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

export async function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + sessionHours * 60 * 60 * 1000);
  await pool.query(
    'INSERT INTO user_sessions (id, user_id, school_id, token_hash, expires_at) SELECT gen_random_uuid(), id, school_id, $2, $3 FROM users WHERE id = $1',
    [userId, tokenHash, expiresAt],
  );
  return { token, expiresAt };
}

export async function findSession(token) {
  if (!token) return null;
  const result = await pool.query(
    `SELECT u.id, u.school_id AS "schoolId", u.email, u.role, u.full_name AS "name",
            st.id AS "studentProfileId", t.id AS "teacherProfileId",
            s.slug AS "schoolSlug", s.name AS "schoolName", us.expires_at AS "expiresAt"
       FROM user_sessions us
       JOIN users u ON u.id = us.user_id AND u.school_id = us.school_id
       JOIN schools s ON s.id = u.school_id
       LEFT JOIN students st ON st.user_id = u.id AND st.school_id = u.school_id
       LEFT JOIN teachers t ON t.user_id = u.id AND t.school_id = u.school_id
      WHERE us.token_hash = $1 AND us.expires_at > now() AND u.is_active = true`,
    [hashToken(token)],
  );
  return result.rows[0] || null;
}

export async function revokeSession(token) {
  if (token) await pool.query('DELETE FROM user_sessions WHERE token_hash = $1', [hashToken(token)]);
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
