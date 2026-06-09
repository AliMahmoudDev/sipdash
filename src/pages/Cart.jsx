import { useState, useEffect } from "react";
import { CartItem, User, Order, LoyaltyAccount, LoyaltyTransaction, Notification } from "@/api/entities";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Trash2, Plus, Minus, ShoppingBag, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { showToast } from "@/components/Toast";

function getTier(lifetimePoints) {
  if (lifetimePoints >= 1500) return "Gold";
  if (lifetimePoints >= 500) return "Silver";
  return "Bronze";
}

function getPointsRate(tier) {
  if (tier === "Gold") return 15;
  if (tier === "Silver") return 12;
  return 10;
}

const TIER_EMOJIS = { Bronze: "🥉", Silver: "🥈", Gold: "🥇" };

export default function Cart() {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [placing, setPlacing] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [loyalty, setLoyalty] = useState(null);
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [redeemInput, setRedeemInput] = useState("");
  const [redeemError, setRedeemError] = useState("");

  useEffect(() => {
    loadCart();
  }, []);

  const loadCart = async () => {
    try {
      const user = await User.me();
      setCurrentUser(user);
      const cart = await CartItem.filter({ customer_id: user.id });
      setCartItems(cart);
      const accounts = await LoyaltyAccount.filter({ customer_id: user.id });
      if (accounts.length > 0) setLoyalty(accounts[0]);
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
    setRedeemPoints(0); setRedeemInput("");
  };

  const removeItem = async (itemId) => {
    await CartItem.delete(itemId);
    setCartItems(prev => prev.filter(i => i.id !== itemId));
    setRedeemPoints(0); setRedeemInput("");
  };

  const applyRedemption = () => {
    setRedeemError("");
    const pts = parseInt(redeemInput, 10);
    if (!pts || pts < 100) { setRedeemError("Minimum redemption is 100 points"); return; }
    if (pts > (loyalty?.points_balance || 0)) { setRedeemError("Not enough points"); return; }
    if (pts % 100 !== 0) { setRedeemError("Points must be in multiples of 100"); return; }
    const maxDiscount = subtotal * 0.5;
    if (pts / 100 > maxDiscount) { setRedeemError(`Max: ${Math.floor(maxDiscount) * 100} pts for this order`); return; }
    setRedeemPoints(pts);
  };

  const removeRedemption = () => { setRedeemPoints(0); setRedeemInput(""); setRedeemError(""); };

  const subtotal = cartItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const deliveryFee = cartItems.length > 0 ? 2.99 : 0;
  const serviceFee = subtotal > 0 ? parseFloat((subtotal * 0.05).toFixed(2)) : 0;
  const pointsDiscount = redeemPoints / 100;
  const total = Math.max(0, subtotal + deliveryFee + serviceFee - pointsDiscount);

  const tier = getTier(loyalty?.lifetime_points || 0);
  const pointsRate = getPointsRate(tier);
  const pointsToEarn = Math.floor(subtotal * pointsRate);

  // Handle all loyalty logic + notifications
  const handleLoyalty = async (orderId) => {
    try {
      if (!loyalty) {
        // Brand new loyalty account
        const newBalance = pointsToEarn;
        const newTier = getTier(newBalance);
        await LoyaltyAccount.create({
          customer_id: currentUser.id,
          points_balance: newBalance,
          lifetime_points: newBalance,
          tier: newTier,
          orders_count: 1,
        });
        await LoyaltyTransaction.create({
          customer_id: currentUser.id,
          order_id: orderId,
          type: "earn",
          points: pointsToEarn,
          description: `Order reward (+${pointsRate} pts/$1)`,
          balance_after: newBalance,
        });
        // Notification: points earned
        await Notification.create({
          customer_id: currentUser.id,
          type: "points_earned",
          title: `You earned ${pointsToEarn} points! ⭐`,
          message: `Your first SipRewards points are in. You're a Bronze member — keep ordering to level up!`,
          emoji: "⭐",
          is_read: false,
          points: pointsToEarn,
          order_id: orderId,
          link: "/rewards",
        });
        showToast({ emoji: "⭐", title: `+${pointsToEarn} points earned!`, message: "Welcome to SipRewards! Check your balance.", type: "points" });
      } else {
        const oldTier = getTier(loyalty.lifetime_points);
        let newBalance = loyalty.points_balance - redeemPoints + pointsToEarn;
        let newLifetime = loyalty.lifetime_points + pointsToEarn;
        const newTier = getTier(newLifetime);

        // Redeem transaction + notification
        if (redeemPoints > 0) {
          const balanceAfterRedeem = loyalty.points_balance - redeemPoints;
          await LoyaltyTransaction.create({
            customer_id: currentUser.id,
            order_id: orderId,
            type: "redeem",
            points: redeemPoints,
            description: `Redeemed for $${pointsDiscount.toFixed(2)} off`,
            balance_after: balanceAfterRedeem,
          });
          await Notification.create({
            customer_id: currentUser.id,
            type: "points_redeemed",
            title: `${redeemPoints} points redeemed 🎁`,
            message: `You saved $${pointsDiscount.toFixed(2)} on your order using points.`,
            emoji: "🎁",
            is_read: false,
            points: redeemPoints,
            order_id: orderId,
            link: "/rewards",
          });
          showToast({ emoji: "🎁", title: `${redeemPoints} pts redeemed`, message: `Saved $${pointsDiscount.toFixed(2)} on this order!`, type: "points" });
        }

        // Earn transaction + notification
        await LoyaltyTransaction.create({
          customer_id: currentUser.id,
          order_id: orderId,
          type: "earn",
          points: pointsToEarn,
          description: `Order reward (+${pointsRate} pts/$1)`,
          balance_after: newBalance,
        });
        await Notification.create({
          customer_id: currentUser.id,
          type: "points_earned",
          title: `+${pointsToEarn} points earned! ⭐`,
          message: `You now have ${newBalance.toLocaleString()} points (${(newBalance / 100).toFixed(2)} in rewards).`,
          emoji: "⭐",
          is_read: false,
          points: pointsToEarn,
          order_id: orderId,
          link: "/rewards",
        });
        showToast({ emoji: "⭐", title: `+${pointsToEarn} points earned!`, message: `Balance: ${newBalance.toLocaleString()} pts`, type: "points" });

        // Tier upgrade notification
        if (newTier !== oldTier) {
          await Notification.create({
            customer_id: currentUser.id,
            type: "tier_upgrade",
            title: `${TIER_EMOJIS[newTier]} You hit ${newTier} tier!`,
            message: `Congrats! You've been upgraded to ${newTier}. You now earn ${getPointsRate(newTier)} pts per $1 and unlock new perks.`,
            emoji: TIER_EMOJIS[newTier],
            is_read: false,
            link: "/rewards",
          });
          showToast({
            emoji: TIER_EMOJIS[newTier],
            title: `Tier upgrade: ${newTier}!`,
            message: `You unlocked ${newTier} member perks 🎉`,
            type: "tier",
            duration: 6000,
          });
        }

        await LoyaltyAccount.update(loyalty.id, {
          points_balance: newBalance,
          lifetime_points: newLifetime,
          tier: newTier,
          orders_count: (loyalty.orders_count || 0) + 1,
        });
      }
    } catch (e) { console.error("Loyalty error:", e); }
  };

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

      // Also fire order_update notification
      await Notification.create({
        customer_id: currentUser.id,
        type: "order_update",
        title: "Order confirmed! 🎉",
        message: `Your order of ${items.length} item${items.length !== 1 ? "s" : ""} is being prepared. Est. 30-45 min.`,
        emoji: "🎉",
        is_read: false,
        order_id: order.id,
        link: `/order/${order.id}`,
      });

      await handleLoyalty(order.id);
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
          {loyalty && (
            <div className="ml-auto flex items-center gap-1 bg-amber-50 border border-amber-200 rounded-full px-3 py-1">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span className="text-xs font-semibold text-amber-700">{loyalty.points_balance?.toLocaleString()} pts</span>
            </div>
          )}
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4">
        {cartItems.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingBag className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-700 mb-2">Your cart is empty</h2>
            <p className="text-gray-500 mb-6">Add some drinks to get started!</p>
            <Link to="/"><Button className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl px-8">Browse Stores</Button></Link>
          </div>
        ) : (
          <>
            {/* Points Earn Preview */}
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl p-3 mb-4 flex items-center gap-3">
              <Star className="w-5 h-5 text-white fill-white flex-shrink-0" />
              <p className="text-white text-sm font-medium">
                You'll earn <span className="font-black">{pointsToEarn} pts</span> on this order!
              </p>
            </div>

            {/* Cart Items */}
            <div className="bg-white rounded-2xl shadow-sm mb-4 overflow-hidden">
              {cartItems.map((item, idx) => (
                <div key={item.id} className={`flex items-center gap-3 p-4 ${idx < cartItems.length - 1 ? "border-b border-gray-50" : ""}`}>
                  <img src={item.product_image} alt={item.product_name} className="w-14 h-14 object-cover rounded-xl flex-shrink-0"
                    onError={e => { e.target.src = "https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=200"; }} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm leading-tight">{item.product_name}</p>
                    <p className="text-amber-700 font-bold text-sm mt-0.5">${item.unit_price?.toFixed(2)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQty(item, -1)} className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center"><Minus className="w-3 h-3" /></button>
                    <span className="font-bold text-gray-900 w-5 text-center">{item.quantity}</span>
                    <button onClick={() => updateQty(item, 1)} className="w-7 h-7 rounded-full bg-amber-600 text-white flex items-center justify-center"><Plus className="w-3 h-3" /></button>
                    <button onClick={() => removeItem(item.id)} className="ml-2 text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>

            {/* Redeem Points */}
            {loyalty && loyalty.points_balance >= 100 && (
              <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
                <h3 className="font-bold text-gray-900 mb-1 flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" /> Redeem Points
                </h3>
                <p className="text-xs text-gray-500 mb-3">
                  <span className="font-semibold text-amber-600">{loyalty.points_balance?.toLocaleString()} pts</span> available · 100 pts = $1 off
                </p>
                {redeemPoints > 0 ? (
                  <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl p-3">
                    <div>
                      <p className="text-green-700 font-semibold text-sm">🎉 {redeemPoints} pts applied!</p>
                      <p className="text-green-600 text-xs">Saving ${pointsDiscount.toFixed(2)}</p>
                    </div>
                    <button onClick={removeRedemption} className="text-red-400 hover:text-red-600 text-xs underline">Remove</button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input type="number" placeholder="Points (multiples of 100)" value={redeemInput}
                      onChange={e => { setRedeemInput(e.target.value); setRedeemError(""); }}
                      className="rounded-xl flex-1" min="100" step="100" />
                    <Button onClick={applyRedemption} className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl px-4">Apply</Button>
                  </div>
                )}
                {redeemError && <p className="text-red-500 text-xs mt-1">{redeemError}</p>}
              </div>
            )}

            {/* Delivery Address */}
            <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
              <h3 className="font-bold text-gray-900 mb-3">📍 Delivery Address</h3>
              <Textarea placeholder="Enter your full delivery address..." value={address}
                onChange={e => setAddress(e.target.value)} className="rounded-xl resize-none" rows={2} />
            </div>

            {/* Special Instructions */}
            <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
              <h3 className="font-bold text-gray-900 mb-3">📝 Special Instructions (optional)</h3>
              <Input placeholder="Gate code, apartment number, etc..." value={notes}
                onChange={e => setNotes(e.target.value)} className="rounded-xl" />
            </div>

            {/* Order Summary */}
            <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
              <h3 className="font-bold text-gray-900 mb-3">Order Summary</h3>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex justify-between"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                <div className="flex justify-between"><span>Delivery fee</span><span>${deliveryFee.toFixed(2)}</span></div>
                <div className="flex justify-between"><span>Service fee</span><span>${serviceFee.toFixed(2)}</span></div>
                {redeemPoints > 0 && (
                  <div className="flex justify-between text-green-600 font-medium">
                    <span>🎁 Points discount</span><span>-${pointsDiscount.toFixed(2)}</span>
                  </div>
                )}
                <div className="border-t pt-2 flex justify-between font-bold text-gray-900 text-base">
                  <span>Total</span><span>${total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-amber-600 text-xs font-medium pt-1">
                  <span>⭐ Points you'll earn</span><span>+{pointsToEarn} pts</span>
                </div>
              </div>
            </div>

            {/* Payment */}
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
                <input type="checkbox" checked={ageConfirmed} onChange={e => setAgeConfirmed(e.target.checked)}
                  className="mt-0.5 w-5 h-5 rounded accent-amber-600" />
                <span className="text-sm text-gray-700">
                  🔞 I confirm that I am 21 years of age or older and agree to show valid ID upon delivery.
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
            <Button onClick={placeOrder} disabled={placing || !ageConfirmed}
              className="w-full bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 text-white py-4 rounded-2xl text-lg font-bold shadow-lg">
              {placing ? "Placing Order..." : `Place Order · $${total.toFixed(2)}`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
