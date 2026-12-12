import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { getDb, checkFirestore } from './db.js';
import { allowRoles, clearSessionCookie, createSession, findSession, getSessionToken, requireSession, revokeSession, sessionUser, setSessionCookie } from './auth.js';
import studentRoutes from './routes/students.js';
import recordRoutes from './routes/records.js';
import notificationRoutes from './routes/notifications.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const configuredFrontendOrigins = (process.env.FRONTEND_ORIGINS || 'http://localhost:3000').split(',').map((origin) => origin.trim()).filter(Boolean);
const frontendOrigins = [...new Set(configuredFrontendOrigins.flatMap((origin) => {
  const parsed = new URL(origin);
  if (parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') return [origin];
  parsed.hostname = parsed.hostname === 'localhost' ? '127.0.0.1' : 'localhost';
  return [origin, parsed.origin];
}))];

app.disable('x-powered-by');
app.use(cors({ origin: frontendOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use((request, response, next) => {
  const changesData = !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
  if (!changesData) return next();
  const origin = request.get('origin');
  if (!origin || !frontendOrigins.includes(origin)) {
    return response.status(403).json({ error: { code: 'UNTRUSTED_ORIGIN', message: 'This request origin is not allowed.' } });
  }
  return next();
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'TOO_MANY_ATTEMPTS', message: 'Too many sign-in attempts. Try again in a few minutes.' } },
});

app.get('/health', async (_request, response, next) => {
  try {
    await checkFirestore();
    response.json({ status: 'ok', database: 'firestore' });
  } catch (error) {
    next(error);
  }
});

app.post('/api/v1/auth/login', loginLimiter, async (request, response, next) => {
  const schoolSlug = String(request.body?.schoolSlug || process.env.SEED_SCHOOL_SLUG || '').trim().toLowerCase();
  const email = String(request.body?.email || '').trim().toLowerCase();
  const password = String(request.body?.password || '');
  const requestedRole = String(request.body?.role || '').trim();
  if (!schoolSlug || !email || !password || password.length > 256) {
    return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Enter your school, email, and password.' } });
  }

  try {
    const db = getDb();
    const schools = await db.collection('schools').where('slug', '==', schoolSlug).limit(1).get();
    const school = schools.docs[0];
    const accountRows = school
      ? await school.ref.collection('users').where('email', '==', email).limit(1).get()
      : { docs: [] };
    const account = accountRows.docs[0];
    const user = account?.data();
    const validPassword = user && user.isActive !== false && (!requestedRole || user.role === requestedRole)
      ? await bcrypt.compare(password, user.passwordHash)
      : false;
    if (!validPassword) return response.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'School, email, or password is incorrect.' } });

    const priorToken = getSessionToken(request);
    if (priorToken) await revokeSession(priorToken);
    const created = await createSession(account.id, school.id);
    const session = await findSession(created.token);
    setSessionCookie(response, created.token, created.expiresAt);
    return response.json({ user: sessionUser(session) });
  } catch (error) {
    return next(error);
  }
});

app.get('/api/v1/auth/me', requireSession, (request, response) => {
  response.json({ user: sessionUser(request.auth) });
});

app.post('/api/v1/auth/logout', requireSession, async (request, response, next) => {
  try {
    await revokeSession(getSessionToken(request));
    clearSessionCookie(response);
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
});

app.use('/api/v1/students', studentRoutes);
app.use('/api/v1', notificationRoutes);
app.use('/api/v1', recordRoutes);

app.get('/api/v1/admin/ping', requireSession, allowRoles('admin'), (request, response) => {
  response.json({ schoolId: request.auth.schoolId, message: 'Administrator session verified.' });
});

app.use((_request, response) => {
  response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint not found.' } });
});

app.use((error, _request, response, _next) => {
  console.error('Request failed:', error.message);
  const status = error.status || 500;
  response.status(status).json({ error: {
    code: error.code || 'INTERNAL_ERROR',
    message: status === 500 ? 'The server could not complete this request.' : error.message,
    ...(error.fields ? { fields: error.fields } : {}),
  } });
});

const server = app.listen(port, () => {
  console.log(`SMS backend listening on http://localhost:${port}`);
});

async function shutdown() {
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
