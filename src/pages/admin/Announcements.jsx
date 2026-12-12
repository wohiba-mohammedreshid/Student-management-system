import React, { useCallback, useEffect, useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { createAnnouncement, getAnnouncements } from '../../api/notificationApi';
import Button from '../../components/common/Button';
import PageHeader from '../../components/common/PageHeader';
import styles from './Announcements.module.css';

function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setAnnouncements(await getAnnouncements());
      setError('');
    } catch (loadError) {
      setError(loadError.message || 'Could not load announcements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const result = await createAnnouncement({ title, message });
      setAnnouncements((current) => [result.data, ...current.filter((item) => item.id !== result.data.id)]);
      setTitle('');
      setMessage('');
      const summary = result.notificationSummary;
      if (summary?.warning) toast.error(summary.warning);
      else if (summary?.emailFailed) toast.error(`${summary.emailFailed} notification email(s) could not be sent.`);
      else if (summary?.emailNotConfigured) toast.success(`Announcement sent to ${summary.created} accounts. Configure SMTP to enable email alerts.`);
      else toast.success(`Announcement sent to ${summary?.created || 0} accounts.`);
    } catch (saveError) {
      setError(saveError.message || 'Could not publish announcement.');
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  };

  return (
    <section className={styles.page}>
      <PageHeader eyebrow="SCHOOL COMMUNITY" title="Announcements" description="Share a school update with everyone in the portal." />
      <div className={styles.grid}>
        <form className={styles.compose} onSubmit={submit}>
          <div className={styles.sectionTitle}><span><Megaphone size={18} /></span><div><h2>New announcement</h2><p>Active accounts with announcements enabled get an in-app notification.</p></div></div>
          <label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} required placeholder="For example, School will be closed Friday" /></label>
          <label>Message<textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={2000} required rows={6} placeholder="Write the details for students and staff." /></label>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={styles.submitRow}><small>{message.length}/2000 characters</small><Button type="submit" disabled={saving || !title.trim() || !message.trim()}><Send size={15} /> {saving ? 'Sending…' : 'Publish announcement'}</Button></div>
        </form>

        <section className={styles.history} aria-labelledby="announcement-history-title">
          <div className={styles.sectionTitle}><span><Megaphone size={18} /></span><div><h2 id="announcement-history-title">Recent announcements</h2><p>Previously shared school updates.</p></div></div>
          {loading ? <p className={styles.empty} role="status">Loading announcements…</p>
            : error && announcements.length === 0 ? <p className={styles.empty}>{error}</p>
              : announcements.length === 0 ? <p className={styles.empty}>No announcements yet.</p>
                : <ul className={styles.list}>{announcements.map((announcement) => <li key={announcement.id}><article><time dateTime={announcement.createdAt}>{formatDate(announcement.createdAt)}</time><h3>{announcement.title}</h3><p>{announcement.message}</p></article></li>)}</ul>}
        </section>
      </div>
    </section>
  );
}

export default Announcements;
