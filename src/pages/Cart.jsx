import { useState, useEffect } from "react";
import { CartItem, User, Order } from "@/api/entities";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Trash2, Plus, Minus, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function Cart() {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [placing, setPlacing] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  useEffect(() => {
    loadCart();
  }, []);

  const loadCart = async () => {
    try {
      const user = await User.me();
      setCurrentUser(user);
      const cart = await CartItem.filter({ customer_id: user.id });
      setCartItems(cart);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const updateQty = async (item, delta) => {
    const newQty = item.quantity + delta;
    if (newQty <= 0) {
      await CartItem.delete(item.id);
      setCartItems(prev => prev.filter(i => i.id !== item.id));
    } else {
      await CartItem.update(item.id, { quantity: newQty });
      setCartItems(prev => prev.map(i => i.id === item.id ? { ...i, quantity: newQty } : i));
    }
  };

  const removeItem = async (itemId) => {
    await CartItem.delete(itemId);
    setCartItems(prev => prev.filter(i => i.id !== itemId));
  };

  const subtotal = cartItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const deliveryFee = cartItems.length > 0 ? 2.99 : 0;
  const serviceFee = subtotal > 0 ? parseFloat((subtotal * 0.05).toFixed(2)) : 0;
  const total = subtotal + deliveryFee + serviceFee;

  const placeOrder = async () => {
    if (!address.trim()) { alert("Please enter a delivery address"); return; }
    if (!ageConfirmed) { alert("Please confirm you are 21 or older"); return; }
    setPlacing(true);
    try {
      const storeId = cartItems[0]?.store_id;
      const items = cartItems.map(i => ({
        product_id: i.product_id,
        product_name: i.product_name,
        quantity: i.quantity,
        unit_price: i.unit_price,
        image_url: i.product_image,
      }));

      const order = await Order.create({
        customer_id: currentUser.id,
        store_id: storeId,
        items,
        subtotal,
        delivery_fee: deliveryFee,
        service_fee: serviceFee,
        total,
        status: "Confirmed",
        delivery_address: address,
        delivery_notes: notes,
        estimated_delivery: "30-45 min",
        age_verified: true,
        payment_method: "Cash on Delivery",
      });

      // Clear cart
      await Promise.all(cartItems.map(i => CartItem.delete(i.id)));
      navigate(`/order/${order.id}`);
    } catch (e) {
      console.error(e);
      alert("Failed to place order. Please try again.");
    }
    setPlacing(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-4xl animate-spin">🛒</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-40">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="text-gray-600 hover:text-gray-900">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-bold text-gray-900">Your Cart</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4">
        {cartItems.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingBag className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-700 mb-2">Your cart is empty</h2>
            <p className="text-gray-500 mb-6">Add some drinks to get started!</p>
            <Link to="/">
              <Button className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl px-8">
                Browse Stores
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Cart Items */}
            <div className="bg-white rounded-2xl shadow-sm mb-4 overflow-hidden">
              {cartItems.map((item, idx) => (
                <div key={item.id} className={`flex items-center gap-3 p-4 ${idx < cartItems.length - 1 ? "border-b border-gray-50" : ""}`}>
                  <img
                    src={item.product_image}
                    alt={item.product_name}
                    className="w-14 h-14 object-cover rounded-xl flex-shrink-0"
                    onError={e => { e.target.src = "https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=200"; }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm leading-tight">{item.product_name}</p>
                    <p className="text-amber-700 font-bold text-sm mt-0.5">${item.unit_price?.toFixed(2)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQty(item, -1)}
                      className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-bold text-gray-900 w-5 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQty(item, 1)}
                      className="w-7 h-7 rounded-full bg-amber-600 text-white flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button onClick={() => removeItem(item.id)} className="ml-2 text-red-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Delivery Address */}
            <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
              <h3 className="font-bold text-gray-900 mb-3">📍 Delivery Address</h3>
              <Textarea
                placeholder="Enter your full delivery address..."
                value={address}
                onChange={e => setAddress(e.target.value)}
                className="rounded-xl resize-none"
                rows={2}
              />
            </div>

            {/* Delivery Notes */}
            <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
              <h3 className="font-bold text-gray-900 mb-3">📝 Special Instructions (optional)</h3>
              <Input
                placeholder="Gate code, apartment number, etc..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="rounded-xl"
              />
            </div>

            {/* Order Summary */}
            <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
              <h3 className="font-bold text-gray-900 mb-3">Order Summary</h3>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery fee</span>
                  <span>${deliveryFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Service fee</span>
                  <span>${serviceFee.toFixed(2)}</span>
                </div>
                <div className="border-t pt-2 flex justify-between font-bold text-gray-900 text-base">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl">💵</span>
                <div>
                  <p className="font-semibold text-gray-900">Cash on Delivery</p>
                  <p className="text-sm text-gray-500">Pay when your order arrives</p>
                </div>
              </div>
            </div>

            {/* Age Verification */}
            <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={e => setAgeConfirmed(e.target.checked)}
                  className="mt-0.5 w-5 h-5 rounded accent-amber-600"
                />
                <span className="text-sm text-gray-700">
                  🔞 I confirm that I am 21 years of age or older and agree to show valid ID upon delivery. I understand that alcohol cannot be delivered to minors.
                </span>
              </label>
            </div>
          </>
        )}
      </div>

      {/* Place Order Footer */}
      {cartItems.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 bg-white border-t p-4 z-50">
          <div className="max-w-2xl mx-auto">
            <Button
              onClick={placeOrder}
              disabled={placing || !ageConfirmed}
              className="w-full bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 text-white py-4 rounded-2xl text-lg font-bold shadow-lg"
            >
              {placing ? "Placing Order..." : `Place Order · $${total.toFixed(2)}`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
