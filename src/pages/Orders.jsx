import { useState, useEffect } from "react";
import { Order, User, CartItem } from "@/api/entities";
import { Link, useNavigate } from "react-router-dom";
import { Clock, ChevronRight, Package, RotateCcw } from "lucide-react";
import { showToast } from "@/components/Toast";

const STATUS_COLORS = {
  "Pending": "bg-yellow-100 text-yellow-800",
  "Confirmed": "bg-blue-100 text-blue-800",
  "Preparing": "bg-orange-100 text-orange-800",
  "Out for Delivery": "bg-purple-100 text-purple-800",
  "Delivered": "bg-green-100 text-green-800",
  "Cancelled": "bg-red-100 text-red-800",
};

export default function Orders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reordering, setReordering] = useState(null);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const user = await User.me();
      const data = await Order.filter({ customer_id: user.id });
      setOrders(data.sort((a, b) => new Date(b.created_date) - new Date(a.created_date)));
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const buyAgain = async (e, order) => {
    e.preventDefault();
    e.stopPropagation();
    if (reordering) return;
    setReordering(order.id);
    try {
      const user = await User.me();
      const items = Array.isArray(order.items) ? order.items : [];
      await Promise.all(
        items.map(item =>
          CartItem.create({
            customer_id: user.id,
            product_id: item.product_id,
            store_id: order.store_id,
            product_name: item.product_name || item.name,
            product_image: item.image_url,
            unit_price: item.unit_price || item.price || 0,
            quantity: item.quantity || 1,
            category: item.category || "",
          })
        )
      );
      showToast({ emoji: "🛒", title: "Added to cart!", message: `${items.length} item${items.length !== 1 ? "s" : ""} from ${order.store_name}`, type: "success" });
      navigate("/cart");
    } catch (err) {
      console.error(err);
      showToast({ emoji: "❌", title: "Could not reorder", message: "Please try again", type: "error" });
    }
    setReordering(null);
  };

  const formatDate = (d) => {
    if (!d) return "";
    return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <h1 className="text-xl font-bold text-gray-900">My Orders</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl h-28 animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20">
            <Package className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-700 mb-2">No orders yet</h2>
            <p className="text-gray-500 mb-6">Your order history will appear here</p>
            <Link to="/" className="inline-block bg-amber-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-amber-700">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map(order => (
              <Link key={order.id} to={`/order/${order.id}`}>
                <div className="bg-white rounded-2xl shadow-sm p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-bold text-gray-900">{order.store_name || "Order"}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[order.status] || "bg-gray-100 text-gray-600"}`}>
                          {order.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 line-clamp-1">
                        {order.items?.map(i => `${i.quantity}x ${i.product_name}`).join(", ")}
                      </p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(order.created_date)}
                        </span>
                        <span>{order.items?.length} item{order.items?.length !== 1 ? "s" : ""}</span>
                        <span className="font-semibold text-gray-700">${order.total?.toFixed(2)}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 mt-1 flex-shrink-0" />
                  </div>
                  {["Confirmed", "Preparing", "Out for Delivery"].includes(order.status) && (
                    <div className="mt-2 bg-amber-50 rounded-xl p-2 text-xs text-amber-700 font-medium flex items-center gap-1">
                      <span className="animate-pulse">•</span>
                      <span>Tap to track your order</span>
                    </div>
                  )}
                  {order.status === "Delivered" && (
                    <div className="mt-2 flex justify-end">
                      <button
                        onClick={e => buyAgain(e, order)}
                        disabled={reordering === order.id}
                        className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        {reordering === order.id ? "Adding…" : "Buy Again"}
                      </button>
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-100 z-40">
        <div className="max-w-4xl mx-auto flex justify-around py-2">
          <Link to="/" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">🏠</span>
            <span className="text-xs font-medium">Home</span>
          </Link>
          <Link to="/orders" className="flex flex-col items-center gap-0.5 p-2 text-amber-700">
            <span className="text-xl">📦</span>
            <span className="text-xs font-medium">Orders</span>
          </Link>
          <Link to="/rewards" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">⭐</span>
            <span className="text-xs font-medium">Rewards</span>
          </Link>
          <Link to="/cart" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">🛒</span>
            <span className="text-xs font-medium">Cart</span>
          </Link>
          <Link to="/account" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">👤</span>
            <span className="text-xs font-medium">Account</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
