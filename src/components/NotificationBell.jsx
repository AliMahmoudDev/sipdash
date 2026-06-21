import { useState, useEffect, useRef } from "react";
import { Notification, User } from "@/api/entities";
import { Bell, X, Star, ShoppingBag, TrendingUp, Gift, Megaphone, CheckCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { notificationBus } from "@/lib/notificationBus";

const TYPE_CONFIG = {
  points_earned:   { icon: Star,        bg: "bg-amber-100",  iconColor: "text-amber-600"  },
  points_redeemed: { icon: Gift,        bg: "bg-orange-100", iconColor: "text-orange-600" },
  tier_upgrade:    { icon: TrendingUp,  bg: "bg-purple-100", iconColor: "text-purple-600" },
  order_update:    { icon: ShoppingBag, bg: "bg-blue-100",   iconColor: "text-blue-600"   },
  promo:           { icon: Megaphone,   bg: "bg-green-100",  iconColor: "text-green-600"  },
};

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const drawerRef = useRef(null);

  // Load notifications on mount, on 30s poll, AND whenever the bus fires
  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    // Subscribe to bus so Notifications page can trigger a refresh
    const unsubscribe = notificationBus.subscribe(loadNotifications);
    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const loadNotifications = async () => {
    try {
      const user = await User.me();
      const notifs = await Notification.filter({ customer_id: user.id });
      const sorted = notifs.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
      setNotifications(sorted);
      setUnreadCount(sorted.filter(n => !n.is_read).length);
    } catch (e) { /* not logged in */ }
  };

  const markAllRead = async () => {
    const unread = notifications.filter(n => !n.is_read);
    await Promise.all(unread.map(n => Notification.update(n.id, { is_read: true })));
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);
    notificationBus.emit(); // keep other consumers in sync
  };

  const markRead = async (id) => {
    await Notification.update(id, { is_read: true });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
    notificationBus.emit();
  };

  return (
    <div className="relative" ref={drawerRef}>
      {/* Bell Button */}
      <button
        onClick={() => setOpen(o => !o)}
        className="relative w-10 h-10 flex items-center justify-center rounded-full bg-white border border-gray-200 shadow-sm hover:bg-gray-50 transition-colors"
      >
        <Bell className={`w-5 h-5 ${unreadCount > 0 ? "text-amber-600" : "text-gray-500"}`} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Drawer */}
      {open && (
        <div className="absolute right-0 top-12 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-600" />
              <span className="font-bold text-gray-900 text-sm">Notifications</span>
              {unreadCount > 0 && (
                <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-0.5 rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button onClick={markAllRead} className="text-xs text-amber-600 hover:text-amber-800 flex items-center gap-1">
                  <CheckCheck className="w-3.5 h-3.5" /> All read
                </button>
              )}
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Notification List */}
          <div className="max-h-96 overflow-y-auto divide-y divide-gray-50">
            {notifications.length === 0 ? (
              <div className="text-center py-10">
                <Bell className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No notifications yet</p>
                <p className="text-gray-400 text-xs mt-1">Place an order to start earning points!</p>
              </div>
            ) : (
              notifications.slice(0, 20).map(notif => {
                const config = TYPE_CONFIG[notif.type] || TYPE_CONFIG.promo;
                const Icon = config.icon;
                const Wrapper = notif.link ? Link : "div";
                const wrapperProps = notif.link ? { to: notif.link } : {};
                return (
                  <Wrapper
                    key={notif.id}
                    {...wrapperProps}
                    onClick={() => { markRead(notif.id); if (notif.link) setOpen(false); }}
                    className={`flex items-start gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors ${!notif.is_read ? "bg-amber-50/40" : ""}`}
                  >
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${config.bg}`}>
                      {notif.emoji ? (
                        <span className="text-base">{notif.emoji}</span>
                      ) : (
                        <Icon className={`w-4 h-4 ${config.iconColor}`} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-tight ${!notif.is_read ? "font-semibold text-gray-900" : "font-medium text-gray-700"}`}>
                        {notif.title}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-snug">{notif.message}</p>
                      <p className="text-xs text-gray-400 mt-1">{timeAgo(notif.created_date)}</p>
                    </div>
                    {!notif.is_read && (
                      <div className="w-2 h-2 bg-amber-500 rounded-full mt-2 flex-shrink-0" />
                    )}
                  </Wrapper>
                );
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="border-t border-gray-100 px-4 py-2">
              <Link
                to="/notifications"
                onClick={() => setOpen(false)}
                className="text-xs text-amber-600 hover:text-amber-800 font-medium"
              >
                View all notifications →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
