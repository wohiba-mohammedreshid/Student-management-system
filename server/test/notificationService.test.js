import assert from 'node:assert/strict';
import test from 'node:test';
import { publishNotifications } from '../src/notificationService.js';

test('publishes in-app notifications only for active users with the event enabled', async () => {
  const saved = [];
  const settings = new Map([
    ['student-1', { notifications: { results: true, email: false } }],
    ['student-2', { notifications: { results: false, email: false } }],
  ]);
  const schoolRef = {
    collection(name) {
      if (name === 'userSettings') return {
        doc(id) { return { async get() { return { data: () => ({ settings: settings.get(id) }) }; } }; },
      };
      return {
        doc(userId) {
          return {
            collection() {
              return {
                doc(id) {
                  return {
                    async set(notification) { saved.push({ userId, id, notification }); },
                  };
                },
              };
            },
          };
        },
      };
    },
  };

  const summary = await publishNotifications({
    schoolRef,
    eventType: 'results',
    title: 'New result',
    message: 'Mathematics: 90%.',
    recipients: [
      { id: 'student-1', email: 'student1@example.com', isActive: true },
      { id: 'student-2', email: 'student2@example.com', isActive: true },
      { id: 'student-3', email: 'student3@example.com', isActive: false },
    ],
  });

  assert.equal(summary.created, 1);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].userId, 'student-1');
  assert.equal(saved[0].notification.eventType, 'results');
  assert.equal(saved[0].notification.emailStatus, 'not_enabled');
});
