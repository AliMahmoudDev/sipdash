/**
 * notificationBus.js
 * Lightweight event emitter so Notifications.jsx can signal
 * NotificationBell to refresh its unread count after marking as read.
 */

const listeners = new Set();

export const notificationBus = {
  /** Call this after marking notifications as read */
  emit: () => {
    listeners.forEach(fn => fn());
  },

  /** Subscribe to refresh events — returns an unsubscribe function */
  subscribe: (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
