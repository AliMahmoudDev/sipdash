import { useState, useEffect } from "react";
import { User, Order, LoyaltyAccount } from "@/api/entities";
import { Link } from "react-router-dom";
import { Package, Settings, ChevronRight, Shield, Star, Crown, Gift, Users, LayoutDashboard, Bell, BellOff } from "lucide-react";
import { useTheme } from "@/lib/themeContext";
import { Moon, Sun } from "lucide-react";
import {
  isPushSupported,
  getPermissionState,
  requestPushPermission,
  hasEnabledPush,
  markPushEnabled,
  hasDismissedPrompt,
  dismissPrompt,
  hasOptedOutOfPromo,
  setPromoOptOut,
} from "@/lib/pushNotifications";

const TIER_STYLES = {
  Bronze: { emoji: "🥉", color: "from-amber-700 to-amber-500", bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  Silver: { emoji: "🥈", color: "from-gray-500 to-gray-300",   bg: "bg-gray-50",  text: "text-gray-600",  border: "border-gray-200"  },
  Gold:   { emoji: "🥇", color: "from-yellow-500 to-amber-400", bg: "bg-yellow-50", text: "text-yellow-700", border: "border-yellow-200" },
};

function NotificationSettings() {
  const [permState, setPermState] = useState(() => isPushSupported() ? getPermissionState() : "unsupported");
  const [promoOptOut, setPromoOptOutState] = useState(() => hasOptedOutOfPromo());
  const [enabling, setEnabling] = useState(false);

  const handleEnable = async () => {
    setEnabling(true);
    const result = await requestPushPermission();
    if (result === "granted") markPushEnabled();
    setPermState(result);
    setEnabling(false);
  };

  const togglePromo = () => {
    const next = !promoOptOut;
    setPromoOptOut(next);
    setPromoOptOutState(next);
  };

  if (permState === "unsupported") return null;

  return (
    <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-50">
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Notification Settings</p>
      </div>

      {/* Push enable / disable */}
      <div className="flex items-center justify-between p-4 border-b border-gray-50">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${permState === "granted" ? "bg-amber-100" : "bg-gray-100"}`}>
            {permState === "granted"
              ? <Bell className="w-5 h-5 text-amber-600" />
              : <BellOff className="w-5 h-5 text-gray-400" />}
          </div>
          <div className="text-left">
            <span className="font-medium text-gray-900 text-sm">Push Notifications</span>
            <p className="text-xs text-gray-400 mt-0.5">
              {permState === "granted" ? "Enabled — order updates, points & deals" :
               permState === "denied"  ? "Blocked — enable in browser settings" :
                                          "Tap to enable order & deal alerts"}
            </p>
          </div>
        </div>
        {permState === "default" && (
          <button
            onClick={handleEnable}
            disabled={enabling}
            className="text-xs font-bold text-amber-600 hover:text-amber-800 disabled:opacity-50 px-3 py-1.5 bg-amber-50 rounded-xl"
          >
            {enabling ? "Enabling…" : "Enable"}
          </button>
        )}
        {permState === "granted" && (
          <span className="text-xs font-bold text-green-600 bg-green-50 px-2.5 py-1 rounded-full">On</span>
        )}
        {permState === "denied" && (
          <span className="text-xs font-bold text-red-500 bg-red-50 px-2.5 py-1 rounded-full">Blocked</span>
        )}
      </div>

      {/* Promo opt-out (only relevant when push is granted) */}
      {permState === "granted" && (
        <button
          onClick={togglePromo}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-50 rounded-full flex items-center justify-center">
              <span className="text-xl">⚡</span>
            </div>
            <div className="text-left">
              <span className="font-medium text-gray-900 text-sm">Flash Deal Alerts</span>
              <p className="text-xs text-gray-400 mt-0.5">{promoOptOut ? "Off — you won't get promo pings" : "On — get notified about flash deals"}</p>
            </div>
          </div>
          <div className={`w-12 h-6 rounded-full transition-colors ${!promoOptOut ? "bg-amber-600" : "bg-gray-200"} relative flex-shrink-0`}>
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${!promoOptOut ? "translate-x-7" : "translate-x-1"}`} />
          </div>
        </button>
      )}
    </div>
  );
}

export default function Account() {
  const { dark, toggle } = useTheme();
  const [user, setUser] = useState(null);
  const [orderCount, setOrderCount] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);
  const [loyalty, setLoyalty] = useState(null);

  useEffect(() => { loadUser(); }, []);

  const loadUser = async () => {
    try {
      const u = await User.me();
      setUser(u);
      const orders = await Order.filter({ customer_id: u.id });
      setOrderCount(orders.length);
      setTotalSpent(orders.reduce((s, o) => s + (o.total || 0), 0));
      const accounts = await LoyaltyAccount.filter({ customer_id: u.id });
      if (accounts.length > 0) setLoyalty(accounts[0]);
    } catch (e) { console.error(e); }
  };

  const tier = loyalty?.tier || "Bronze";
  const tierStyle = TIER_STYLES[tier] || TIER_STYLES.Bronze;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <header className="bg-amber-600 text-white px-4 pt-10 pb-12">
        <h1 className="text-xl font-bold">Account</h1>
      </header>

      <div className="max-w-2xl mx-auto px-4 -mt-8 space-y-4">
        {/* Profile Card */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center text-2xl font-bold text-amber-700">
              {user?.full_name?.charAt(0)?.toUpperCase() || "👤"}
            </div>
            <div>
              <p className="font-bold text-gray-900 text-lg">{user?.full_name || "Welcome!"}</p>
              <p className="text-gray-500 text-sm">{user?.email}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 mt-4">
            <div className="bg-amber-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-amber-700">{orderCount}</p>
              <p className="text-xs text-gray-500">Orders</p>
            </div>
            <div className="bg-amber-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-amber-700">${totalSpent.toFixed(0)}</p>
              <p className="text-xs text-gray-500">Spent</p>
            </div>
            <div className="bg-amber-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-amber-700">{loyalty?.points_balance?.toLocaleString() || 0}</p>
              <p className="text-xs text-gray-500">Points</p>
            </div>
          </div>
        </div>

        {/* Loyalty Card */}
        <Link to="/rewards">
          <div className={`bg-gradient-to-br ${tierStyle.color} rounded-2xl p-5 text-white shadow-sm`}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-white/80 text-xs">SipRewards</p>
                <p className="text-xl font-bold">{tierStyle.emoji} {tier} Member</p>
              </div>
              <Star className="w-8 h-8 text-white/60 fill-white/20" />
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-black">{loyalty?.points_balance?.toLocaleString() || 0}</p>
                <p className="text-white/70 text-xs">points available</p>
              </div>
              <div className="text-right">
                <p className="text-white/80 text-xs">= ${((loyalty?.points_balance || 0) / 100).toFixed(2)} value</p>
                <p className="text-white/60 text-xs mt-0.5">Tap to view →</p>
              </div>
            </div>
          </div>
        </Link>

        {/* SipPass Upsell */}
        <Link to="/sippass">
          <div className="bg-gradient-to-r from-slate-800 to-slate-600 rounded-2xl p-4 flex items-center gap-3 text-white">
            <Crown className="w-6 h-6 text-amber-400 flex-shrink-0" />
            <div className="flex-1">
              <p className="font-bold text-sm">SipPass Membership</p>
              <p className="text-slate-300 text-xs">Free delivery + 2x points · $9.99/mo</p>
            </div>
            <ChevronRight className="w-4 h-4 text-white/40" />
          </div>
        </Link>

        {/* Age Verification Badge */}
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-center gap-3">
          <Shield className="w-6 h-6 text-green-600 flex-shrink-0" />
          <div>
            <p className="font-semibold text-green-800 text-sm">Age Verified ✓</p>
            <p className="text-xs text-green-600">You've confirmed you are 21+</p>
          </div>
        </div>

        {/* Menu */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          {[
            { to: "/orders",        icon: Package,         iconBg: "bg-amber-100",  iconColor: "text-amber-700",  label: "My Orders",        right: `${orderCount} orders` },
            { to: "/rewards",       icon: Star,            iconBg: "bg-yellow-100", iconColor: "text-yellow-600", label: "SipRewards",       right: `${loyalty?.points_balance?.toLocaleString() || 0} pts`, rightColor: "text-amber-600" },
            { to: "/referral",      icon: Gift,            iconBg: "bg-green-100",  iconColor: "text-green-600",  label: "Refer & Earn",     right: "+250 pts/friend" },
            { to: "/party-planner", icon: Users,           iconBg: "bg-pink-100",   iconColor: "text-pink-600",   label: "Party Planner",    right: null },
            { to: "/sipbot",        icon: null,            iconBg: "bg-indigo-100", iconColor: "",                label: "SipBot AI",        right: null, emoji: "🤖" },
            { to: "/admin",         icon: LayoutDashboard, iconBg: "bg-slate-100",  iconColor: "text-slate-700",  label: "Admin Dashboard",  right: null },
          ].map((item, i, arr) => (
            <Link key={item.to} to={item.to} className={`flex items-center justify-between p-4 hover:bg-gray-50 ${i < arr.length - 1 ? "border-b border-gray-50" : ""}`}>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 ${item.iconBg} rounded-full flex items-center justify-center`}>
                  {item.emoji ? <span className="text-xl">{item.emoji}</span> : <item.icon className={`w-5 h-5 ${item.iconColor}`} />}
                </div>
                <span className="font-medium text-gray-900">{item.label}</span>
              </div>
              <div className="flex items-center gap-2">
                {item.right && <span className={`text-sm ${item.rightColor || "text-gray-500"} font-medium`}>{item.right}</span>}
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </div>
            </Link>
          ))}
        </div>

        {/* Dark Mode Toggle */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <button
            onClick={toggle}
            className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${dark ? "bg-indigo-100" : "bg-amber-100"}`}>
                {dark ? <Moon className="w-5 h-5 text-indigo-600" /> : <Sun className="w-5 h-5 text-amber-600" />}
              </div>
              <div className="text-left">
                <span className="font-medium text-gray-900">Dark Mode</span>
                <p className="text-xs text-gray-400">{dark ? "On — tap to switch to light" : "Off — tap to switch to dark"}</p>
              </div>
            </div>
            <div className={`w-12 h-6 rounded-full transition-colors ${dark ? "bg-indigo-600" : "bg-gray-200"} relative`}>
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${dark ? "translate-x-7" : "translate-x-1"}`} />
            </div>
          </button>
        </div>

        {/* Notification Settings */}
        <NotificationSettings />

        {/* Legal */}
        <div className="bg-amber-50 rounded-2xl p-4">
          <p className="text-xs text-amber-800 leading-relaxed">
            🔞 <strong>Responsible Drinking Notice:</strong> SipDash delivers alcohol only to customers 21+. Valid ID required at delivery. Please drink responsibly.
          </p>
        </div>

        <div className="text-center pb-2">
          <p className="text-xs text-gray-400">SipDash v2.0 · World #1 Liquor Delivery</p>
          <p className="text-xs text-gray-400 mt-0.5">Drink responsibly. Must be 21+.</p>
        </div>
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
          <Link to="/account" className="flex flex-col items-center gap-0.5 p-2 text-amber-700">
            <span className="text-xl">👤</span><span className="text-xs font-medium">Account</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
