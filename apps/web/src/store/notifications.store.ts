import { create } from 'zustand';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'PAYMENT_RECEIVED' | 'PAYMENT_SENT' | 'WALLET_TOPPED_UP' | 'WITHDRAWAL' | 'SYSTEM';
  isRead: boolean;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

interface NotificationsState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  setNotifications: (notifications: Notification[]) => void;
  addNotification: (notification: Notification) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  setUnreadCount: (count: number) => void;
  setLoading: (loading: boolean) => void;
}

export const useNotificationsStore = create<NotificationsState>((set) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  setNotifications: (notifications) => {
    let unread = 0;
    for (const n of notifications) {
      if (!n.isRead) unread++;
    }
    set({ notifications, unreadCount: unread });
  },

  addNotification: (notification) =>
    set((state) => {
      // Prevent duplicate IDs in O(N) scan
      if (state.notifications.some((n) => n.id === notification.id)) {
        return state;
      }
      return {
        notifications: [notification, ...state.notifications],
        unreadCount: notification.isRead ? state.unreadCount : state.unreadCount + 1,
      };
    }),

  markAsRead: (id) =>
    set((state) => {
      let decremented = 0;
      const updated = state.notifications.map((n) => {
        if (n.id === id && !n.isRead) {
          decremented = 1;
          return { ...n, isRead: true };
        }
        return n;
      });
      return {
        notifications: updated,
        unreadCount: Math.max(0, state.unreadCount - decremented),
      };
    }),

  markAllAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    })),

  setUnreadCount: (unreadCount) => set({ unreadCount }),

  setLoading: (isLoading) => set({ isLoading }),
}));
