import { randomUUID } from 'node:crypto';
import nodemailer from 'nodemailer';

const preferenceForEvent = {
  attendance: 'attendance',
  results: 'results',
  announcements: 'announcements',
};

const emailConfiguration = () => ({
  host: process.env.SMTP_HOST?.trim(),
  port: Number(process.env.SMTP_PORT || 0),
  user: process.env.SMTP_USER?.trim(),
  password: process.env.SMTP_PASSWORD,
  from: process.env.SMTP_FROM?.trim(),
});

export function isEmailConfigured() {
  const config = emailConfiguration();
  return Boolean(config.host && config.port > 0 && config.user && config.password && config.from);
}

async function sendEmail({ to, title, message }) {
  const config = emailConfiguration();
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 10000,
    socketTimeout: 10000,
  });
  await transporter.sendMail({ from: config.from, to, subject: title, text: message });
}

export async function publishNotifications({ schoolRef, eventType, title, message, recipients }) {
  const category = preferenceForEvent[eventType];
  if (!category) throw new Error(`Unsupported notification event: ${eventType}`);

  const emailConfigured = isEmailConfigured();
  const summary = { created: 0, emailSent: 0, emailFailed: 0, emailNotConfigured: 0 };

  for (const recipient of recipients) {
    if (!recipient.isActive || !recipient.email) continue;

    const settingsSnapshot = await schoolRef.collection('userSettings').doc(recipient.id).get();
    const preferences = settingsSnapshot.data()?.settings?.notifications || {};
    if (preferences[category] === false) continue;

    const emailRequested = preferences.email === true;
    const emailStatus = emailRequested ? (emailConfigured ? 'pending' : 'not_configured') : 'not_enabled';
    const notificationRef = schoolRef.collection('userNotifications').doc(recipient.id).collection('items').doc(randomUUID());
    const notification = {
      id: notificationRef.id,
      eventType,
      title,
      message,
      createdAt: new Date().toISOString(),
      readAt: null,
      emailStatus,
    };
    await notificationRef.set(notification);
    summary.created += 1;

    if (!emailRequested) continue;
    if (!emailConfigured) {
      summary.emailNotConfigured += 1;
      continue;
    }

    try {
      await sendEmail({ to: recipient.email, title, message });
      await notificationRef.update({ emailStatus: 'sent' });
      summary.emailSent += 1;
    } catch (error) {
      console.error(`Notification email failed for account ${recipient.id}:`, error.message);
      await notificationRef.update({ emailStatus: 'failed' });
      summary.emailFailed += 1;
    }
  }

  return summary;
}

export async function notifyStudent({ schoolRef, studentId, ...notification }) {
  const recipients = await schoolRef.collection('users').where('studentProfileId', '==', studentId).get();
  return publishNotifications({
    schoolRef,
    ...notification,
    recipients: recipients.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
  });
}
