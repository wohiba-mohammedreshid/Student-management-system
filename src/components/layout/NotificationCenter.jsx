import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../api/notificationApi';
import styles from './NotificationCenter.module.css';

function NotificationCenter({ role, onNavigate }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [emailConfigured, setEmailConfigured] = useState(null);
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const unreadCount = items.filter((item) => !item.readAt).length;

  const refresh = useCallback(async () => {
    try {
      const result = await getNotifications();
      setItems(result.data);
      setEmailConfigured(result.emailConfigured);
      setEmailEnabled(result.emailEnabled);
      setError('');
    } catch (loadError) {
      setError(loadError.message || 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const visitNotification = async (item) => {
    if (!item.readAt) {
      try {
        const updated = await markNotificationRead(item.id);
        setItems((current) => current.map((notification) => notification.id === item.id ? updated : notification));
      } catch (readError) {
        toast.error(readError.message || 'Could not mark notification as read.');
        return;
      }
    }

    if (item.eventType === 'attendance') onNavigate(role === 'student' ? 'studentDashboard' : 'attendance');
    if (item.eventType === 'results') onNavigate(role === 'student' ? 'studentDashboard' : 'results');
    if (item.eventType === 'announcements' && role === 'admin') onNavigate('announcements');
    setOpen(false);
  };

  const markAllRead = async () => {
    try {
      const { readAt } = await markAllNotificationsRead();
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt || readAt })));
    } catch (readError) {
      toast.error(readError.message || 'Could not mark notifications as read.');
    }
  };

  const formatDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  };

  return (
    <div className={styles.root}>
      <button
        className="notification-button"
        type="button"
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
        aria-controls="notification-panel"
        title="Notifications"
        onClick={() => { setOpen((current) => !current); refresh(); }}
      >
        <Bell size={17} strokeWidth={1.8} />
        {unreadCount > 0 && <span className={styles.badge}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>
      {open && (
        <section className={styles.panel} id="notification-panel" aria-label="Notifications">
          <header className={styles.heading}>
            <div><h2>Notifications</h2><p>{unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}</p></div>
            {unreadCount > 0 && <button className={styles.readAll} type="button" onClick={markAllRead}><CheckCheck size={15} /> Mark all read</button>}
          </header>
          {emailEnabled && emailConfigured === false && <p className={styles.emailNote}>Email alerts need SMTP settings in the server configuration.</p>}
          {error ? <div className={styles.empty}><p>{error}</p><button type="button" onClick={refresh}>Try again</button></div>
            : loading ? <p className={styles.empty} role="status">Loading notifications…</p>
              : items.length === 0 ? <p className={styles.empty}>New attendance, results, and announcements will appear here.</p>
                : <ul className={styles.list}>{items.map((item) => (
                  <li key={item.id}>
                    <button className={`${styles.item} ${item.readAt ? '' : styles.unread}`} type="button" onClick={() => visitNotification(item)}>
                      <span className={styles.unreadDot} aria-hidden="true" />
                      <span className={styles.copy}><strong>{item.title}</strong><span>{item.message}</span><time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
                        {item.emailStatus === 'not_configured' && <small>Email not configured</small>}
                        {item.emailStatus === 'failed' && <small>Email could not be sent</small>}
                      </span>
                    </button>
                  </li>
                ))}</ul>}
        </section>
      )}
    </div>
  );
}

export default NotificationCenter;
