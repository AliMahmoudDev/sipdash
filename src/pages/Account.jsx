import { useState, useEffect } from "react";
import { User, Order } from "@/api/entities";
import { Link } from "react-router-dom";
import { Package, Settings, LogOut, ChevronRight, Shield } from "lucide-react";

export default function Account() {
  const [user, setUser] = useState(null);
  const [orderCount, setOrderCount] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const u = await User.me();
      setUser(u);
      const orders = await Order.filter({ customer_id: u.id });
      setOrderCount(orders.length);
      setTotalSpent(orders.reduce((s, o) => s + (o.total || 0), 0));
    } catch (e) { console.error(e); }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-amber-600 text-white px-4 pt-10 pb-12">
        <h1 className="text-xl font-bold">Account</h1>
      </header>

      <div className="max-w-2xl mx-auto px-4 -mt-8">
        {/* Profile Card */}
        <div className="bg-white rounded-2xl shadow-sm p-5 mb-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center text-2xl">
              {user?.full_name?.charAt(0)?.toUpperCase() || "👤"}
            </div>
            <div>
              <p className="font-bold text-gray-900 text-lg">{user?.full_name || "Welcome!"}</p>
              <p className="text-gray-500 text-sm">{user?.email}</p>
            </div>
          </div>
          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 mt-4">
            <div className="bg-amber-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-amber-700">{orderCount}</p>
              <p className="text-xs text-gray-500">Orders</p>
            </div>
            <div className="bg-amber-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-amber-700">${totalSpent.toFixed(0)}</p>
              <p className="text-xs text-gray-500">Total Spent</p>
            </div>
          </div>
        </div>

        {/* Age Verification Badge */}
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 mb-4 flex items-center gap-3">
          <Shield className="w-6 h-6 text-green-600 flex-shrink-0" />
          <div>
            <p className="font-semibold text-green-800 text-sm">Age Verified ✓</p>
            <p className="text-xs text-green-600">You've confirmed you are 21+</p>
          </div>
        </div>

        {/* Menu Items */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-4">
          <Link to="/orders" className="flex items-center justify-between p-4 hover:bg-gray-50 border-b">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                <Package className="w-5 h-5 text-amber-700" />
              </div>
              <span className="font-medium text-gray-900">My Orders</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">{orderCount} orders</span>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </div>
          </Link>
          <div className="flex items-center justify-between p-4 hover:bg-gray-50 border-b opacity-60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                <Settings className="w-5 h-5 text-gray-600" />
              </div>
              <span className="font-medium text-gray-900">Settings</span>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
        </div>

        {/* Legal */}
        <div className="bg-amber-50 rounded-2xl p-4 mb-4">
          <p className="text-xs text-amber-800 leading-relaxed">
            🔞 <strong>Responsible Drinking Notice:</strong> SipDash delivers alcohol only to customers 21+. Valid government-issued ID is required upon delivery. We reserve the right to refuse delivery if the recipient appears intoxicated or cannot provide valid ID. Please drink responsibly.
          </p>
        </div>

        <div className="text-center">
          <p className="text-xs text-gray-400">SipDash v1.0 · Liquor Delivery</p>
          <p className="text-xs text-gray-400 mt-0.5">Drink responsibly. Must be 21+.</p>
        </div>
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-100 z-40">
        <div className="max-w-4xl mx-auto flex justify-around py-2">
          <Link to="/" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">🏠</span>
            <span className="text-xs font-medium">Home</span>
          </Link>
          <Link to="/orders" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">📦</span>
            <span className="text-xs font-medium">Orders</span>
          </Link>
          <Link to="/cart" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">🛒</span>
            <span className="text-xs font-medium">Cart</span>
          </Link>
          <Link to="/account" className="flex flex-col items-center gap-0.5 p-2 text-amber-700">
            <span className="text-xl">👤</span>
            <span className="text-xs font-medium">Account</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
