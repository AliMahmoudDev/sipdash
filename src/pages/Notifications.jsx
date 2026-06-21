import { useState, useEffect } from "react";
import { Notification, User } from "@/api/entities";
import { Link, useNavigate } from "react-router-dom";
import { Bell, ArrowLeft, Star, ShoppingBag, TrendingUp, Gift, Megaphone, CheckCheck, Trash2 } from "lucide-react";
import { notificationBus } from "@/lib/notificationBus";

const TYPE_CONFIG = {
  points_earned:   { icon: Star,        bg: "bg-amber-100",  iconColor: "text-amber-600",  label: "Points Earned"   },
  points_redeemed: { icon: Gift,        bg: "bg-orange-100", iconColor: "text-orange-600", label: "Points Redeemed" },
  tier_upgrade:    { icon: TrendingUp,  bg: "bg-purple-100", iconColor: "text-purple-600", label: "Tier Upgrade"    },
  order_update:    { icon: ShoppingBag, bg: "bg-blue-100",   iconColor: "text-blue-600",   label: "Order Update"    },
  promo:           { icon: Megaphone,   bg: "bg-green-100",  iconColor: "text-green-600",  label: "Promotion"       },
};

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const user = await User.me();
      const notifs = await Notification.filter({ customer_id: user.id });
      setNotifications(notifs.sort((a, b) => new Date(b.created_date) - new Date(a.created_date)));
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const markAllRead = async () => {
    const unread = notifications.filter(n => !n.is_read);
    await Promise.all(unread.map(n => Notification.update(n.id, { is_read: true })));
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    notificationBus.emit(); // signal the bell to clear its badge
  };

  const markRead = async (id) => {
    await Notification.update(id, { is_read: true });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    notificationBus.emit(); // signal the bell to clear its badge
  };

  const deleteNotif = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    await Notification.delete(id);
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const FILTERS = [
    { key: "all",            label: "All" },
    { key: "points_earned",  label: "Points" },
    { key: "tier_upgrade",   label: "Tier" },
    { key: "order_update",   label: "Orders" },
    { key: "promo",          label: "Promos" },
  ];

  const filtered = filter === "all"
    ? notifications
    : notifications.filter(n => n.type === filter || (filter === "points_earned" && n.type === "points_redeemed"));

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="text-gray-600 hover:text-gray-900">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Notifications</h1>
              {unreadCount > 0 && (
                <p className="text-xs text-amber-600 font-medium">{unreadCount} unread</p>
              )}
            </div>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="flex items-center gap-1.5 text-sm text-amber-600 hover:text-amber-800 font-medium bg-amber-50 px-3 py-1.5 rounded-full"
            >
              <CheckCheck className="w-4 h-4" />
              Mark all read
            </button>
          )}
        </div>
        {/* Filter Tabs */}
        <div className="max-w-2xl mx-auto px-4 pb-3">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {FILTERS.map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  filter === f.key
                    ? "bg-amber-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4">
        {loading ? (
          <div className="space-y-3">
            {[1,2,3,4].map(i => (
              <div key={i} className="bg-white rounded-2xl h-20 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Bell className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-700 mb-2">
              {filter === "all" ? "No notifications yet" : "Nothing here"}
            </h2>
            <p className="text-gray-500 text-sm">
              {filter === "all"
                ? "Earn points by placing your first order!"
                : "Switch to 'All' to see everything"}
            </p>
            <Link to="/" className="inline-block mt-6 bg-amber-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-amber-700 text-sm">
              Browse Stores
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(notif => {
              const config = TYPE_CONFIG[notif.type] || TYPE_CONFIG.promo;
              const Icon = config.icon;
              const Wrapper = notif.link ? Link : "div";
              const wrapperProps = notif.link ? { to: notif.link } : {};
              return (
                <Wrapper
                  key={notif.id}
                  {...wrapperProps}
                  onClick={() => markRead(notif.id)}
                  className={`group flex items-start gap-3 p-4 rounded-2xl border transition-all cursor-pointer ${
                    !notif.is_read
                      ? "bg-amber-50 border-amber-100 shadow-sm"
                      : "bg-white border-gray-100 hover:border-gray-200"
                  }`}
                >
                  {/* Icon */}
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 ${config.bg}`}>
                    {notif.emoji ? (
                      <span className="text-xl">{notif.emoji}</span>
                    ) : (
                      <Icon className={`w-5 h-5 ${config.iconColor}`} />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm leading-tight ${!notif.is_read ? "font-bold text-gray-900" : "font-semibold text-gray-700"}`}>
                        {notif.title}
                      </p>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {!notif.is_read && <div className="w-2 h-2 bg-amber-500 rounded-full" />}
                        <button
                          onClick={(e) => deleteNotif(notif.id, e)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-300 hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 leading-snug">{notif.message}</p>
                    <div className="flex items-center gap-3 mt-1.5">
                      <span className="text-xs text-gray-400">{timeAgo(notif.created_date)}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${config.bg} ${config.iconColor}`}>
                        {config.label}
                      </span>
                    </div>
                  </div>
                </Wrapper>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-100 z-40">
        <div className="max-w-4xl mx-auto flex justify-around py-2">
          <Link to="/" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">🏠</span><span className="text-xs font-medium">Home</span>
          </Link>
          <Link to="/orders" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">📦</span><span className="text-xs font-medium">Orders</span>
          </Link>
          <Link to="/rewards" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">⭐</span><span className="text-xs font-medium">Rewards</span>
          </Link>
          <Link to="/cart" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">🛒</span><span className="text-xs font-medium">Cart</span>
          </Link>
          <Link to="/account" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">👤</span><span className="text-xs font-medium">Account</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
