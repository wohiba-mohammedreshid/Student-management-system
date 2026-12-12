import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import NotificationCenter from './NotificationCenter';
import { getNotifications, markNotificationRead } from '../../api/notificationApi';

jest.mock('../../api/notificationApi', () => ({
  getNotifications: jest.fn(),
  markAllNotificationsRead: jest.fn(),
  markNotificationRead: jest.fn(),
}));

test('shows unread notifications and marks an item read before navigating', async () => {
  const notification = {
    id: 'notice-1',
    eventType: 'results',
    title: 'New result posted: Mathematics',
    message: 'Midterm: 92% (A+).',
    createdAt: '2026-12-11T12:00:00.000Z',
    readAt: null,
    emailStatus: 'not_enabled',
  };
  getNotifications.mockResolvedValue({ data: [notification], emailConfigured: true });
  markNotificationRead.mockResolvedValue({ ...notification, readAt: '2026-12-11T12:01:00.000Z' });
  const onNavigate = jest.fn();
  render(<NotificationCenter role="student" onNavigate={onNavigate} />);

  await waitFor(() => expect(screen.getByRole('button', { name: 'Notifications, 1 unread' })).toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'Notifications, 1 unread' }));
  fireEvent.click(screen.getByRole('button', { name: /New result posted: Mathematics/ }));

  await waitFor(() => expect(markNotificationRead).toHaveBeenCalledWith('notice-1'));
  expect(onNavigate).toHaveBeenCalledWith('studentDashboard');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument());
});
