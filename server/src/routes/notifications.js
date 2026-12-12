import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { getDb } from '../db.js';
import { allowRoles, requireSession } from '../auth.js';
import { isEmailConfigured, publishNotifications } from '../notificationService.js';

const router = Router();
const rootFor = (schoolId) => getDb().collection('schools').doc(schoolId);
const notificationItemsFor = (schoolId, userId) => rootFor(schoolId).collection('userNotifications').doc(userId).collection('items');

router.get('/notifications', requireSession, async (request, response, next) => {
  try {
    const root = rootFor(request.auth.schoolId);
    const [snapshot, settings] = await Promise.all([
      notificationItemsFor(request.auth.schoolId, request.auth.id).orderBy('createdAt', 'desc').limit(50).get(),
      root.collection('userSettings').doc(request.auth.id).get(),
    ]);
    const data = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
    const emailEnabled = settings.data()?.settings?.notifications?.email === true;
    return response.json({ data, emailConfigured: isEmailConfigured(), emailEnabled });
  } catch (error) {
    return next(error);
  }
});

router.patch('/notifications/read-all', requireSession, async (request, response, next) => {
  try {
    const readAt = new Date().toISOString();
    const items = notificationItemsFor(request.auth.schoolId, request.auth.id);
    let updated = 0;
    while (true) {
      const snapshot = await items.where('readAt', '==', null).limit(450).get();
      if (snapshot.empty) break;
      const batch = getDb().batch();
      for (const doc of snapshot.docs) batch.update(doc.ref, { readAt });
      await batch.commit();
      updated += snapshot.size;
    }
    return response.json({ updated, readAt });
  } catch (error) {
    return next(error);
  }
});

router.patch('/notifications/:id', requireSession, async (request, response, next) => {
  try {
    const ref = notificationItemsFor(request.auth.schoolId, request.auth.id).doc(request.params.id);
    const snapshot = await ref.get();
    if (!snapshot.exists) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Notification not found.' } });
    const readAt = request.body?.read === false ? null : new Date().toISOString();
    await ref.update({ readAt });
    return response.json({ data: { ...snapshot.data(), id: snapshot.id, readAt } });
  } catch (error) {
    return next(error);
  }
});

router.get('/announcements', requireSession, async (request, response, next) => {
  try {
    const snapshot = await rootFor(request.auth.schoolId).collection('announcements').orderBy('createdAt', 'desc').limit(50).get();
    return response.json({ data: snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })) });
  } catch (error) {
    return next(error);
  }
});

router.post('/announcements', requireSession, allowRoles('admin'), async (request, response, next) => {
  try {
    const title = String(request.body?.title || '').trim();
    const message = String(request.body?.message || '').trim();
    if (!title || title.length > 120 || !message || message.length > 2000) {
      return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Enter a title (up to 120 characters) and message (up to 2,000 characters).' } });
    }

    const schoolRef = rootFor(request.auth.schoolId);
    const announcement = { id: randomUUID(), title, message, createdBy: request.auth.id, createdAt: new Date().toISOString() };
    await schoolRef.collection('announcements').doc(announcement.id).set(announcement);

    const users = await schoolRef.collection('users').where('isActive', '==', true).get();
    let notificationSummary;
    try {
      notificationSummary = await publishNotifications({
        schoolRef,
        eventType: 'announcements',
        title: `School announcement: ${title}`,
        message,
        recipients: users.docs
          .filter((user) => user.id !== request.auth.id)
          .map((user) => ({ id: user.id, ...user.data() })),
      });
    } catch (error) {
      console.error('Announcement saved but notifications could not be created:', error.message);
      notificationSummary = { warning: 'The announcement was saved, but notifications could not be created.' };
    }
    return response.status(201).json({ data: announcement, notificationSummary });
  } catch (error) {
    return next(error);
  }
});

export default router;
