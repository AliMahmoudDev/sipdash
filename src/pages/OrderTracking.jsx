import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { Order } from "@/api/entities";
import { ArrowLeft, Phone, MapPin, Clock, CheckCircle, Package, Truck, Star, Navigation } from "lucide-react";
import { PushNotifs } from "@/lib/pushNotifications";

const STATUS_STEPS = ["Confirmed", "Preparing", "Out for Delivery", "Delivered"];

const STATUS_CONFIG = {
  Confirmed:        { icon: CheckCircle, color: "text-blue-500",   bg: "bg-blue-500",   label: "Order Confirmed",       desc: "Your order has been received!",           emoji: "✅" },
  Preparing:        { icon: Package,     color: "text-amber-500",  bg: "bg-amber-500",  label: "Being Prepared",        desc: "Your drinks are being packed.",           emoji: "🍶" },
  "Out for Delivery":{ icon: Truck,      color: "text-purple-500", bg: "bg-purple-500", label: "Out for Delivery",      desc: "Your driver is on the way!",              emoji: "🚗" },
  Delivered:        { icon: Star,        color: "text-green-500",  bg: "bg-green-500",  label: "Delivered!",            desc: "Enjoy your order! 🥂",                    emoji: "🎉" },
  Cancelled:        { icon: CheckCircle, color: "text-red-500",    bg: "bg-red-500",    label: "Cancelled",             desc: "This order was cancelled.",               emoji: "❌" },
};

// Simulated driver path points (relative %, will be rendered on the map)
const DRIVER_PATH = [
  { x: 15, y: 75 }, { x: 22, y: 68 }, { x: 30, y: 60 },
  { x: 38, y: 55 }, { x: 45, y: 48 }, { x: 52, y: 42 },
  { x: 60, y: 36 }, { x: 67, y: 30 }, { x: 74, y: 24 },
  { x: 80, y: 18 }, { x: 85, y: 14 },
];

function LiveMapView({ status, storeName, driverName }) {
  const [driverPos, setDriverPos] = useState(0);
  const [pulse, setPulse] = useState(true);
  const isEnRoute = status === "Out for Delivery";
  const isDelivered = status === "Delivered";

  useEffect(() => {
    if (!isEnRoute) return;
    const interval = setInterval(() => {
      setDriverPos(prev => {
        const next = prev + 1;
        return next >= DRIVER_PATH.length ? DRIVER_PATH.length - 1 : next;
      });
    }, 2500);
    return () => clearInterval(interval);
  }, [isEnRoute]);

  useEffect(() => {
    const t = setInterval(() => setPulse(p => !p), 1000);
    return () => clearInterval(t);
  }, []);

  const driver = DRIVER_PATH[driverPos];
  const destination = DRIVER_PATH[DRIVER_PATH.length - 1];
  const store = DRIVER_PATH[0];

  return (
    <div className="relative w-full h-56 rounded-2xl overflow-hidden bg-gray-100 border border-gray-200">
      {/* Map background — stylised street grid */}
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {/* Background */}
        <rect width="100" height="100" fill="#e8f0e8" />
        {/* Block fills */}
        {[[5,5,28,28],[35,5,28,28],[65,5,28,28],[5,35,28,28],[35,35,28,28],[65,35,28,28],[5,65,28,28],[35,65,28,28],[65,65,28,28]].map(([x,y,w,h],i) => (
          <rect key={i} x={x} y={y} width={w} height={h} fill="#d4e6d4" rx="1" />
        ))}
        {/* Roads horizontal */}
        {[33,63,93].map((y,i) => <rect key={`h${i}`} x="0" y={y} width="100" height="4" fill="#f5f5f0" />)}
        {/* Roads vertical */}
        {[33,63,93].map((x,i) => <rect key={`v${i}`} x={x} y="0" width="4" height="100" fill="#f5f5f0" />)}
        {/* Road markings */}
        {[33,63,93].map((y,i) => [20,50,80].map((x,j) => (
          <rect key={`m${i}${j}`} x={x} y={y+1.5} width="6" height="1" fill="#d4d4c8" />
        )))}

        {/* Route line */}
        <polyline
          points={DRIVER_PATH.map(p => `${p.x},${p.y}`).join(" ")}
          fill="none" stroke="#6366f1" strokeWidth="1.5"
          strokeDasharray="3,2" opacity="0.7"
        />

        {/* Store pin */}
        <circle cx={store.x} cy={store.y} r="3.5" fill="#f59e0b" stroke="white" strokeWidth="1" />
        <text x={store.x} y={store.y - 5} textAnchor="middle" fontSize="3.5" fill="#92400e" fontWeight="bold">STORE</text>

        {/* Destination pin */}
        <circle cx={destination.x} cy={destination.y} r="3.5" fill="#10b981" stroke="white" strokeWidth="1" />
        <text x={destination.x} y={destination.y - 5} textAnchor="middle" fontSize="3.5" fill="#065f46" fontWeight="bold">YOU</text>

        {/* Driver marker (only when out for delivery) */}
        {isEnRoute && (
          <>
            {pulse && <circle cx={driver.x} cy={driver.y} r="5" fill="#6366f1" opacity="0.2" />}
            <circle cx={driver.x} cy={driver.y} r="3" fill="#6366f1" stroke="white" strokeWidth="1.2" />
            <text x={driver.x} y={driver.y + 0.8} textAnchor="middle" fontSize="3" fill="white" fontWeight="bold">🚗</text>
          </>
        )}
      </svg>

      {/* Overlay badge */}
      <div className="absolute top-3 left-3 bg-white/90 backdrop-blur rounded-xl px-3 py-1.5 shadow-sm flex items-center gap-1.5">
        <Navigation className="w-3.5 h-3.5 text-indigo-600" />
        <span className="text-xs font-semibold text-gray-800">
          {isDelivered ? "Delivered! 🎉" : isEnRoute ? "Live Tracking" : "Preparing Order"}
        </span>
        {isEnRoute && <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />}
      </div>

      {/* Driver chip */}
      {isEnRoute && driverName && (
        <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur rounded-xl px-3 py-1.5 shadow-sm">
          <span className="text-xs font-medium text-gray-700">🚗 {driverName} is on the way</span>
        </div>
      )}

      {/* ETA chip */}
      {isEnRoute && (
        <div className="absolute bottom-3 right-3 bg-indigo-600/90 backdrop-blur rounded-xl px-3 py-1.5 shadow-sm">
          <span className="text-xs font-bold text-white">~{Math.max(2, 12 - driverPos * 1)} min</span>
        </div>
      )}
    </div>
  );
}

export default function OrderTracking() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrder();
    const interval = setInterval(loadOrder, 15000);
    return () => clearInterval(interval);
  }, [id]);

  const loadOrder = async () => {
    try {
      const o = await Order.get(id);
      // Fire push notification if status changed
      setOrder(prev => {
        if (prev && prev.status !== o.status) {
          if (o.status === "Out for Delivery") PushNotifs.outForDelivery(o.driver_name, o.store_name, o.id);
          if (o.status === "Delivered") {
            PushNotifs.delivered(o.store_name, o.id);
            // Post-delivery loyalty nudge after a short delay
            const POST_DELIVERY_LOYALTY_DELAY_MS = 30_000;
            setTimeout(() => PushNotifs.loyaltyNudge(), POST_DELIVERY_LOYALTY_DELAY_MS);
          }
        }
        return o;
      });
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-500 text-sm">Loading order...</p>
      </div>
    </div>
  );

  if (!order) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="text-center">
        <p className="text-5xl mb-4">📦</p>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Order not found</h2>
        <Link to="/orders" className="text-amber-600 font-medium">← Back to Orders</Link>
      </div>
    </div>
  );

  const config = STATUS_CONFIG[order.status] || STATUS_CONFIG["Confirmed"];
  const stepIndex = STATUS_STEPS.indexOf(order.status);

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link to="/orders" className="text-gray-600 hover:text-gray-900">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Order Tracking</h1>
            <p className="text-xs text-gray-500">#{order.id?.slice(-8).toUpperCase()}</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-full px-3 py-1">
            <span className="text-base">{config.emoji}</span>
            <span className="text-xs font-semibold text-gray-700">{config.label}</span>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">

        {/* Live Map */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-4 h-4 text-indigo-600" />
            <span className="font-semibold text-gray-900 text-sm">Live Map</span>
            {order.status === "Out for Delivery" && (
              <span className="ml-auto text-xs bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse inline-block" />
                LIVE
              </span>
            )}
          </div>
          <LiveMapView
            status={order.status}
            storeName={order.store_name}
            driverName={order.driver_name}
          />
        </div>

        {/* Progress Stepper */}
        {order.status !== "Cancelled" && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-900 text-sm mb-4">Order Progress</h3>
            <div className="relative">
              {/* Connector line */}
              <div className="absolute top-5 left-5 right-5 h-0.5 bg-gray-100" />
              <div
                className="absolute top-5 left-5 h-0.5 bg-amber-500 transition-all duration-700"
                style={{ width: stepIndex < 0 ? 0 : `${(stepIndex / (STATUS_STEPS.length - 1)) * (100 - 10)}%` }}
              />
              <div className="relative flex justify-between">
                {STATUS_STEPS.map((step, i) => {
                  const done = i <= stepIndex;
                  const active = i === stepIndex;
                  const cfg = STATUS_CONFIG[step];
                  const Icon = cfg.icon;
                  return (
                    <div key={step} className="flex flex-col items-center gap-1.5 w-16">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
                        done ? `${cfg.bg} border-transparent` : "bg-white border-gray-200"
                      } ${active ? "ring-4 ring-amber-100 scale-110" : ""}`}>
                        {done
                          ? <span className="text-white text-base">{cfg.emoji}</span>
                          : <Icon className="w-4 h-4 text-gray-300" />
                        }
                      </div>
                      <span className={`text-xs text-center leading-tight font-medium ${done ? "text-gray-800" : "text-gray-400"}`}>
                        {step === "Out for Delivery" ? "En Route" : step}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Driver Info */}
        {order.driver_name && order.status === "Out for Delivery" && (
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl p-4 border border-indigo-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-white text-xl font-bold">
                  {order.driver_name?.[0] || "D"}
                </div>
                <div>
                  <p className="font-bold text-gray-900">{order.driver_name}</p>
                  <p className="text-xs text-gray-500">Your SipDash driver</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    {[...Array(5)].map((_, i) => <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />)}
                    <span className="text-xs text-gray-500 ml-1">4.97</span>
                  </div>
                </div>
              </div>
              {order.driver_phone && (
                <a
                  href={`tel:${order.driver_phone}`}
                  className="w-11 h-11 bg-indigo-600 rounded-full flex items-center justify-center text-white shadow-md hover:bg-indigo-700 transition-colors"
                >
                  <Phone className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Order Summary */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-900 text-sm mb-3">Order Summary</h3>
          <div className="space-y-2">
            {(Array.isArray(order.items) ? order.items : []).map((item, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {item.image && <img src={item.image} className="w-8 h-8 rounded-lg object-cover" />}
                  <span className="text-sm text-gray-700">{item.quantity}× {item.name}</span>
                </div>
                <span className="text-sm font-medium text-gray-900">${((item.price || 0) * (item.quantity || 1)).toFixed(2)}</span>
              </div>
            ))}
            <div className="border-t border-gray-100 pt-2 mt-2 space-y-1">
              <div className="flex justify-between text-xs text-gray-500">
                <span>Subtotal</span><span>${(order.subtotal || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>Delivery fee</span><span>${(order.delivery_fee || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-gray-900 pt-1">
                <span>Total</span><span>${(order.total || 0).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Delivery Address */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 mb-0.5">Delivering to</p>
              <p className="text-sm font-medium text-gray-900">{order.delivery_address || "Address on file"}</p>
              {order.delivery_notes && (
                <p className="text-xs text-gray-500 mt-1">Note: {order.delivery_notes}</p>
              )}
            </div>
          </div>
        </div>

        {/* ETA */}
        {order.estimated_delivery && order.status !== "Delivered" && order.status !== "Cancelled" && (
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <div>
              <p className="text-xs text-amber-700 font-medium">Estimated arrival</p>
              <p className="text-sm font-bold text-amber-900">{order.estimated_delivery}</p>
            </div>
          </div>
        )}

        {/* Back to orders */}
        <Link to="/orders" className="flex items-center justify-center gap-2 text-amber-600 font-semibold text-sm py-2">
          <ArrowLeft className="w-4 h-4" /> View all orders
        </Link>
      </div>
    </div>
  );
}
