import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { dashboardService } from '../services/dashboardService';
import { formatRelativeTime } from '../utils/formatters';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const containerRef = useRef(null);
  const sequence = useRef(0);

  const loadNotifications = async () => {
    const request = ++sequence.current;
    try {
      const res = await dashboardService.getNotifications();
      if (request !== sequence.current) return;
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // Fail silently in bell polling
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(() => { if (!document.hidden) loadNotifications(); }, 30000);
    return () => { clearInterval(timer); sequence.current++; };
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) loadNotifications();
  };

  const handleMarkRead = async (id) => {
    try {
      await dashboardService.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.notificationId === id ? { ...n, isRead: true } : n))
      );
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const handleMarkAll = async () => {
    try {
      await dashboardService.markAllNotificationsRead();
      sequence.current++;
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        className="notice-trigger relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:bg-slate-50 hover:text-[#111827]"
        aria-label={`Notifications, ${unreadCount} unread`} aria-expanded={open}
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#4F46E5] px-1 text-[10px] font-semibold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="notice-list absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-elevated sm:w-96">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold text-[#111827]">Notifications</h3>
              <p className="text-xs text-[#64748B]">{unreadCount} unread updates</p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-[#E2E8F0] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-[#64748B]">
                No notifications yet.
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.notificationId}
                  type="button"
                  onClick={() => !n.isRead && handleMarkRead(n.notificationId)}
                  className={`block w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                    !n.isRead ? 'bg-[#EEF2FF]/45' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#111827]">{n.title}</p>
                    <span className="shrink-0 text-[11px] text-[#64748B]">
                      {formatRelativeTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{n.message}</p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
