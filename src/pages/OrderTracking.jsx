import { useState, useEffect } from "react";
import { Order } from "@/api/entities";
import { useParams, Link } from "react-router-dom";
import { CheckCircle, Package, Truck, Home, Clock, Phone, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const STATUS_STEPS = [
  { key: "Confirmed", label: "Order Confirmed", icon: CheckCircle, desc: "Your order has been received" },
  { key: "Preparing", label: "Being Prepared", icon: Package, desc: "The store is packing your order" },
  { key: "Out for Delivery", label: "Out for Delivery", icon: Truck, desc: "Your driver is on the way" },
  { key: "Delivered", label: "Delivered!", icon: Home, desc: "Enjoy your drinks! 🥂" },
];

const STATUS_ORDER = ["Confirmed", "Preparing", "Out for Delivery", "Delivered"];

export default function OrderTracking() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrder();
    // Auto-refresh every 30s
    const interval = setInterval(loadOrder, 30000);
    return () => clearInterval(interval);
  }, [orderId]);

  const loadOrder = async () => {
    try {
      const data = await Order.get(orderId);
      setOrder(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl animate-bounce mb-2">🚗</div>
          <p className="text-gray-500">Loading your order...</p>
        </div>
      </div>
    );
  }

  if (!order) return <div className="p-8 text-center text-gray-500">Order not found</div>;

  const currentStepIdx = STATUS_ORDER.indexOf(order.status);

  return (
    <div className="min-h-screen bg-gray-50 pb-10">
      {/* Header */}
      <div className="bg-amber-600 text-white px-4 pt-10 pb-8">
        <Link to="/orders" className="flex items-center gap-2 text-amber-100 mb-4 text-sm">
          <ArrowLeft className="w-4 h-4" /> My Orders
        </Link>
        <div className="max-w-2xl mx-auto text-center">
          {order.status === "Delivered" ? (
            <>
              <div className="text-5xl mb-2">🥂</div>
              <h1 className="text-2xl font-bold">Order Delivered!</h1>
              <p className="text-amber-100 mt-1">Enjoy your drinks!</p>
            </>
          ) : (
            <>
              <div className="text-5xl mb-2 animate-pulse">🚗</div>
              <h1 className="text-2xl font-bold">On Its Way!</h1>
              <div className="flex items-center justify-center gap-2 mt-1 text-amber-100">
                <Clock className="w-4 h-4" />
                <span>Est. {order.estimated_delivery || "30-45 min"}</span>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 -mt-4">
        {/* Order Status Card */}
        <div className="bg-white rounded-2xl shadow-sm p-5 mb-4">
          <h2 className="font-bold text-gray-900 mb-4">Order Status</h2>
          <div className="space-y-4">
            {STATUS_STEPS.map((step, idx) => {
              const isCompleted = idx <= currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              const Icon = step.icon;
              return (
                <div key={step.key} className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isCompleted ? "bg-amber-600 text-white" : "bg-gray-100 text-gray-400"
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 pt-1">
                    <p className={`font-semibold ${isCompleted ? "text-gray-900" : "text-gray-400"}`}>{step.label}</p>
                    <p className={`text-sm ${isCurrent ? "text-amber-600" : "text-gray-400"}`}>{step.desc}</p>
                  </div>
                  {isCurrent && order.status !== "Delivered" && (
                    <div className="w-3 h-3 bg-amber-500 rounded-full animate-pulse mt-3" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Driver Info (if out for delivery) */}
        {order.driver_name && order.status === "Out for Delivery" && (
          <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
            <h3 className="font-bold text-gray-900 mb-3">🚗 Your Driver</h3>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center text-2xl">👤</div>
                <div>
                  <p className="font-semibold text-gray-900">{order.driver_name}</p>
                  <p className="text-sm text-gray-500">Your delivery driver</p>
                </div>
              </div>
              {order.driver_phone && (
                <a href={`tel:${order.driver_phone}`} className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <Phone className="w-5 h-5 text-green-600" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Delivery Address */}
        <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
          <h3 className="font-bold text-gray-900 mb-2">📍 Delivery Address</h3>
          <p className="text-gray-600 text-sm">{order.delivery_address}</p>
          {order.delivery_notes && (
            <p className="text-gray-400 text-xs mt-1">Note: {order.delivery_notes}</p>
          )}
        </div>

        {/* Order Items */}
        <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
          <h3 className="font-bold text-gray-900 mb-3">Order Summary</h3>
          <div className="space-y-3 mb-4">
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  {item.image_url && (
                    <img src={item.image_url} alt="" className="w-8 h-8 rounded-lg object-cover" />
                  )}
                  <span className="text-gray-700">{item.quantity}x {item.product_name}</span>
                </div>
                <span className="font-medium text-gray-900">${(item.unit_price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t pt-3 space-y-1 text-sm text-gray-600">
            <div className="flex justify-between"><span>Subtotal</span><span>${order.subtotal?.toFixed(2)}</span></div>
            <div className="flex justify-between"><span>Delivery fee</span><span>${order.delivery_fee?.toFixed(2)}</span></div>
            <div className="flex justify-between"><span>Service fee</span><span>${order.service_fee?.toFixed(2)}</span></div>
            <div className="flex justify-between font-bold text-gray-900 text-base pt-1 border-t mt-1">
              <span>Total</span><span>${order.total?.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <Link to="/">
          <Button className="w-full bg-amber-600 hover:bg-amber-700 text-white rounded-2xl py-3">
            Order More
          </Button>
        </Link>
      </div>
    </div>
  );
}
