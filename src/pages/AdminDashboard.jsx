import { useState, useEffect } from "react";
import { Order, Product, Store, LoyaltyAccount, Notification } from "@/api/entities";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, TrendingUp, Package, Users, DollarSign, Star, Bell, ShoppingBag, CheckCircle, Clock, XCircle, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

const STATUS_COLORS = {
  "Confirmed":        "bg-blue-100 text-blue-700",
  "Preparing":        "bg-yellow-100 text-yellow-700",
  "Out for Delivery": "bg-purple-100 text-purple-700",
  "Delivered":        "bg-green-100 text-green-700",
  "Cancelled":        "bg-red-100 text-red-700",
};

const NEXT_STATUS = {
  "Confirmed": "Preparing",
  "Preparing": "Out for Delivery",
  "Out for Delivery": "Delivered",
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [stores, setStores] = useState([]);
  const [loyalty, setLoyalty] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("orders");
  const [updatingOrder, setUpdatingOrder] = useState(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    const [o, s, l, p] = await Promise.all([
      Order.list(), Store.list(), LoyaltyAccount.list(), Product.list()
    ]);
    setOrders(o.sort((a, b) => new Date(b.created_date) - new Date(a.created_date)));
    setStores(s); setLoyalty(l); setProducts(p);
    setLoading(false);
  };

  const advanceOrder = async (order) => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    setUpdatingOrder(order.id);
    await Order.update(order.id, { status: next });

    const NOTIF_CONFIG = {
      Preparing:          { emoji: "🍶", title: `Order being prepared 🍶`, message: "Your order is being packed up right now!" },
      "Out for Delivery": { emoji: "🚗", title: `Out for delivery! 🚗`,    message: "Driver is on the way!" },
      Delivered:          { emoji: "✅", title: `Order delivered! 🥂`,      message: "Your order has arrived. Enjoy!" },
    };
    const cfg = NOTIF_CONFIG[next] || { emoji: "📦", title: `Order ${next}`, message: "" };

    await Notification.create({
      customer_id: order.customer_id,
      type: "order_update",
      title: cfg.title,
      message: cfg.message,
      emoji: cfg.emoji,
      is_read: false, order_id: order.id, link: `/order/${order.id}`,
    });
    setOrders(prev => prev.map(o => o.id === order.id ? { ...o, status: next } : o));
    setUpdatingOrder(null);
  };

  const toggleStore = async (store) => {
    await Store.update(store.id, { is_open: !store.is_open });
    setStores(prev => prev.map(s => s.id === store.id ? { ...s, is_open: !s.is_open } : s));
  };

  const toggleProduct = async (product) => {
    await Product.update(product.id, { in_stock: !product.in_stock });
    setProducts(prev => prev.map(p => p.id === product.id ? { ...p, in_stock: !p.in_stock } : p));
  };

  const revenue = orders.filter(o => o.status === "Delivered").reduce((s, o) => s + (o.total || 0), 0);
  const activeOrders = orders.filter(o => ["Confirmed","Preparing","Out for Delivery"].includes(o.status));

  const TABS = [
    { id: "orders",   label: "Orders",   emoji: "📦" },
    { id: "stores",   label: "Stores",   emoji: "🏪" },
    { id: "products", label: "Products", emoji: "🍾" },
    { id: "loyalty",  label: "Loyalty",  emoji: "⭐" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-700 text-white px-4 pt-10 pb-6">
        <div className="max-w-4xl mx-auto">
          <button onClick={() => navigate(-1)} className="text-white/60 hover:text-white mb-4 flex items-center gap-2 text-sm">
            <ArrowLeft className="w-4 h-4" /> Back to App
          </button>
          <div className="flex items-center gap-3 mb-6">
            <div className="text-3xl">⚙️</div>
            <div>
              <h1 className="text-xl font-black">SipDash Admin</h1>
              <p className="text-slate-400 text-sm">Operations Dashboard</p>
            </div>
            <div className="ml-auto flex items-center gap-1.5 bg-green-500/20 border border-green-500/30 rounded-full px-3 py-1">
              <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
              <span className="text-xs text-green-400 font-semibold">Live</span>
            </div>
          </div>
          {/* KPI Row */}
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: "Revenue", value: `$${revenue.toFixed(0)}`, icon: "💰", color: "text-green-400" },
              { label: "Active", value: activeOrders.length, icon: "🔥", color: "text-orange-400" },
              { label: "Stores", value: `${stores.filter(s => s.is_open).length}/${stores.length}`, icon: "🏪", color: "text-blue-400" },
              { label: "Members", value: loyalty.length, icon: "⭐", color: "text-yellow-400" },
            ].map(kpi => (
              <div key={kpi.label} className="bg-white/10 rounded-xl p-3 text-center">
                <p className="text-xl">{kpi.icon}</p>
                <p className={`font-black text-lg ${kpi.color}`}>{kpi.value}</p>
                <p className="text-slate-400 text-xs">{kpi.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 mt-4">
        {/* Tabs */}
        <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-hide">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`flex-shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all ${activeTab === t.id ? "bg-amber-600 text-white shadow-md" : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"}`}
            >
              <span>{t.emoji}</span> {t.label}
            </button>
          ))}
        </div>

        {loading && <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="bg-white rounded-2xl h-20 animate-pulse" />)}</div>}

        {/* ORDERS TAB */}
        {!loading && activeTab === "orders" && (
          <div className="space-y-3">
            {activeOrders.length > 0 && (
              <div className="bg-orange-50 border border-orange-200 rounded-2xl p-3 flex items-center gap-2">
                <Zap className="w-4 h-4 text-orange-600" />
                <p className="text-orange-700 text-sm font-semibold">{activeOrders.length} active order{activeOrders.length !== 1 ? "s" : ""} need attention</p>
              </div>
            )}
            {orders.map(order => (
              <div key={order.id} className="bg-white rounded-2xl shadow-sm p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-bold text-gray-900 text-sm">Order #{order.id?.slice(0, 8)}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{new Date(order.created_date).toLocaleString()}</p>
                    <p className="text-xs text-gray-500">📍 {order.delivery_address?.slice(0, 40)}...</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${STATUS_COLORS[order.status] || "bg-gray-100 text-gray-700"}`}>
                      {order.status}
                    </span>
                    <p className="font-black text-amber-700 mt-1">${order.total?.toFixed(2)}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="text-xs text-gray-500">
                    {order.items?.length} item{order.items?.length !== 1 ? "s" : ""}
                    {order.driver_name && ` · 🚗 ${order.driver_name}`}
                  </div>
                  {NEXT_STATUS[order.status] && (
                    <Button
                      onClick={() => advanceOrder(order)}
                      disabled={updatingOrder === order.id}
                      className="bg-amber-600 hover:bg-amber-700 text-white text-xs px-3 py-1.5 rounded-xl h-auto"
                    >
                      {updatingOrder === order.id ? "..." : `→ ${NEXT_STATUS[order.status]}`}
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {orders.length === 0 && (
              <div className="text-center py-10 text-gray-400">
                <ShoppingBag className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                No orders yet
              </div>
            )}
          </div>
        )}

        {/* STORES TAB */}
        {!loading && activeTab === "stores" && (
          <div className="space-y-3">
            {stores.map(store => (
              <div key={store.id} className="bg-white rounded-2xl shadow-sm p-4 flex items-center gap-4">
                <img src={store.image_url} alt={store.name} className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                  onError={e => { e.target.src = "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=200"; }} />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900">{store.name}</p>
                  <p className="text-xs text-gray-500">{store.estimated_delivery_time} · ${store.delivery_fee?.toFixed(2)} delivery</p>
                </div>
                <button onClick={() => toggleStore(store)}
                  className={`flex-shrink-0 w-12 h-6 rounded-full transition-all relative ${store.is_open ? "bg-green-500" : "bg-gray-300"}`}
                >
                  <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${store.is_open ? "left-6" : "left-0.5"}`} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* PRODUCTS TAB */}
        {!loading && activeTab === "products" && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl shadow-sm p-3 flex items-center justify-between text-sm text-gray-500">
              <span>✅ In stock: {products.filter(p => p.in_stock).length}</span>
              <span>❌ Out: {products.filter(p => !p.in_stock).length}</span>
              <span>Total: {products.length}</span>
            </div>
            {products.map(product => (
              <div key={product.id} className="bg-white rounded-2xl shadow-sm p-4 flex items-center gap-3">
                <img src={product.image_url} alt={product.name} className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                  onError={e => { e.target.src = "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=200"; }} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 text-sm truncate">{product.name}</p>
                  <p className="text-xs text-gray-500">{product.category} · ${product.price?.toFixed(2)}</p>
                </div>
                <button onClick={() => toggleProduct(product)}
                  className={`flex-shrink-0 text-xs font-bold px-3 py-1.5 rounded-xl transition-all ${product.in_stock ? "bg-green-100 text-green-700 hover:bg-green-200" : "bg-red-100 text-red-700 hover:bg-red-200"}`}
                >
                  {product.in_stock ? "✅ In Stock" : "❌ Out"}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* LOYALTY TAB */}
        {!loading && activeTab === "loyalty" && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              {["Bronze","Silver","Gold"].map(tier => {
                const count = loyalty.filter(a => a.tier === tier).length;
                const emojis = { Bronze: "🥉", Silver: "🥈", Gold: "🥇" };
                return (
                  <div key={tier} className="bg-white rounded-2xl p-3 text-center shadow-sm">
                    <p className="text-2xl">{emojis[tier]}</p>
                    <p className="font-black text-xl text-gray-900">{count}</p>
                    <p className="text-xs text-gray-500">{tier}</p>
                  </div>
                );
              })}
            </div>
            {loyalty.map(acct => (
              <div key={acct.id} className="bg-white rounded-2xl shadow-sm p-4 flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center font-bold text-amber-700">
                  {acct.tier === "Gold" ? "🥇" : acct.tier === "Silver" ? "🥈" : "🥉"}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 text-sm">{acct.tier} Member</p>
                  <p className="text-xs text-gray-500">ID: {acct.customer_id?.slice(0, 12)}... · {acct.orders_count || 0} orders</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-amber-700">{acct.points_balance?.toLocaleString()}</p>
                  <p className="text-xs text-gray-400">pts</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
