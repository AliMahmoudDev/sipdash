import { useState, useEffect } from "react";
import { CartItem, User, Order, LoyaltyAccount, LoyaltyTransaction, Notification, Store } from "@/api/entities";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Trash2, Plus, Minus, ShoppingBag, Star, Store as StoreIcon, AlertTriangle, Package } from "lucide-react";
import { PushNotifs } from "@/lib/pushNotifications";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { showToast } from "@/components/Toast";

function getTier(lp) { return lp >= 1500 ? "Gold" : lp >= 500 ? "Silver" : "Bronze"; }
function getPointsRate(tier) { return tier === "Gold" ? 15 : tier === "Silver" ? 12 : 10; }
const TIER_EMOJIS = { Bronze: "🥉", Silver: "🥈", Gold: "🥇" };

// ── Bundle Deal engine ────────────────────────────────────────────────────────
const BUNDLE_RULES = [
  {
    id: "beer6",
    title: "🍺 Six-Pack Saver",
    desc: "Add 6+ beer items → save 10%",
    category: "Beer",
    minQty: 6,
    discount: 0.10,
    emoji: "🍺",
  },
  {
    id: "wine3",
    title: "🍷 Wine Trio",
    desc: "Add 3+ wine items → save 12%",
    category: "Wine",
    minQty: 3,
    discount: 0.12,
    emoji: "🍷",
  },
  {
    id: "spirits2",
    title: "🥃 Spirit Duo",
    desc: "Add 2+ spirits → save 8%",
    category: "Spirits",
    minQty: 2,
    discount: 0.08,
    emoji: "🥃",
  },
  {
    id: "mixed10",
    title: "🎉 Party Bundle",
    desc: "Order $60+ from one store → save 15%",
    category: null,
    minSubtotal: 60,
    discount: 0.15,
    emoji: "🎉",
  },
];

function calcBundles(items) {
  const applied = [];

  BUNDLE_RULES.forEach(rule => {
    if (rule.minSubtotal) {
      // Group by store
      const byStore = {};
      items.forEach(i => {
        if (!byStore[i.store_id]) byStore[i.store_id] = [];
        byStore[i.store_id].push(i);
      });
      Object.entries(byStore).forEach(([storeId, storeItems]) => {
        const sub = storeItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);
        if (sub >= rule.minSubtotal) {
          applied.push({
            ...rule,
            storeId,
            savings: parseFloat((sub * rule.discount).toFixed(2)),
            appliedTo: storeItems.map(i => i.id),
          });
        }
      });
    } else {
      // Group by category then store
      const relevant = items.filter(i => {
        const cat = (i.category || "").toLowerCase();
        return cat === rule.category.toLowerCase();
      });
      const byStore = {};
      relevant.forEach(i => {
        if (!byStore[i.store_id]) byStore[i.store_id] = [];
        byStore[i.store_id].push(i);
      });
      Object.entries(byStore).forEach(([storeId, storeItems]) => {
        const totalQty = storeItems.reduce((s, i) => s + i.quantity, 0);
        if (totalQty >= rule.minQty) {
          const sub = storeItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);
          applied.push({
            ...rule,
            storeId,
            savings: parseFloat((sub * rule.discount).toFixed(2)),
            appliedTo: storeItems.map(i => i.id),
          });
        }
      });
    }
  });

  // Dedupe — keep best bundle per store
  const best = {};
  applied.forEach(b => {
    if (!best[b.storeId] || b.savings > best[b.storeId].savings) best[b.storeId] = b;
  });
  return Object.values(best);
}

// ── Store group component ─────────────────────────────────────────────────────
function StoreGroup({ storeId, storeName, items, bundles, onUpdateQty, onRemove, placing }) {
  const subtotal = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const bundle = bundles.find(b => b.storeId === storeId);
  const savings = bundle?.savings || 0;
  const adjustedSubtotal = subtotal - savings;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Store header */}
      <div className="flex items-center gap-2 px-4 py-3 bg-amber-50 border-b border-amber-100">
        <div className="w-7 h-7 bg-amber-600 rounded-full flex items-center justify-center">
          <StoreIcon className="w-3.5 h-3.5 text-white" />
        </div>
        <span className="font-bold text-gray-900 text-sm">{storeName || "Store"}</span>
        <span className="ml-auto text-xs text-gray-500">{items.length} item{items.length !== 1 ? "s" : ""}</span>
      </div>

      {/* Bundle badge */}
      {bundle && (
        <div className="flex items-center gap-2 px-4 py-2 bg-green-50 border-b border-green-100">
          <span className="text-base">{bundle.emoji}</span>
          <div>
            <p className="text-xs font-bold text-green-800">{bundle.title} applied!</p>
            <p className="text-xs text-green-600">You save ${savings.toFixed(2)} ({Math.round(bundle.discount * 100)}% off)</p>
          </div>
          <span className="ml-auto text-sm font-black text-green-700">-${savings.toFixed(2)}</span>
        </div>
      )}

      {/* Items */}
      <div className="divide-y divide-gray-50">
        {items.map(item => (
          <div key={item.id} className="flex items-center gap-3 px-4 py-3">
            {item.product_image
              ? <img src={item.product_image} alt={item.product_name} className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />
              : <div className="w-14 h-14 bg-amber-50 rounded-xl flex items-center justify-center text-2xl flex-shrink-0">🥃</div>
            }
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900 text-sm truncate">{item.product_name}</p>
              <p className="text-amber-600 font-bold text-sm">${item.unit_price.toFixed(2)}</p>
              {item.category && <span className="text-xs text-gray-400">{item.category}</span>}
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => onUpdateQty(item, -1)}
                disabled={placing}
                className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-40"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-6 text-center font-bold text-gray-900 text-sm">{item.quantity}</span>
              <button
                onClick={() => onUpdateQty(item, 1)}
                disabled={placing}
                className="w-8 h-8 rounded-full bg-amber-600 flex items-center justify-center text-white hover:bg-amber-700 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onRemove(item.id)}
                disabled={placing}
                className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 ml-1 disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Store subtotal */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
        <span className="text-xs text-gray-500">Store subtotal</span>
        <div className="text-right">
          {savings > 0 && <p className="text-xs text-gray-400 line-through">${subtotal.toFixed(2)}</p>}
          <p className="text-sm font-bold text-gray-900">${adjustedSubtotal.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
}

// ── Bundle upsell suggestions ────────────────────────────────────────────────
function BundleSuggestions({ cartItems, appliedBundles }) {
  const suggestions = BUNDLE_RULES.filter(rule => {
    // Already applied?
    if (appliedBundles.some(b => b.id === rule.id)) return false;
    if (rule.minSubtotal) {
      const sub = cartItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);
      return sub >= rule.minSubtotal * 0.5 && sub < rule.minSubtotal;
    }
    const relevant = cartItems.filter(i => (i.category || "").toLowerCase() === rule.category.toLowerCase());
    const qty = relevant.reduce((s, i) => s + i.quantity, 0);
    return qty > 0 && qty < rule.minQty;
  }).slice(0, 2);

  if (!suggestions.length) return null;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
      <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">💡 Unlock a bundle deal</p>
      <div className="space-y-2">
        {suggestions.map(rule => (
          <div key={rule.id} className="flex items-center gap-3 bg-amber-50 border border-amber-100 rounded-xl p-3">
            <span className="text-xl">{rule.emoji}</span>
            <div className="flex-1">
              <p className="text-xs font-bold text-amber-900">{rule.title}</p>
              <p className="text-xs text-amber-700">{rule.desc}</p>
            </div>
            <span className="text-xs font-black text-amber-700">Save {Math.round(rule.discount * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Multi-store warning ───────────────────────────────────────────────────────
function MultiStoreWarning({ storeCount, storeNames }) {
  if (storeCount <= 1) return null;
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
      <AlertTriangle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
      <div>
        <p className="text-sm font-semibold text-blue-900">Multi-store order</p>
        <p className="text-xs text-blue-700 mt-0.5">
          You have items from <strong>{storeCount} stores</strong> — each will be placed as a separate order with its own delivery.
        </p>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {storeNames.map(n => (
            <span key={n} className="text-xs bg-blue-100 text-blue-800 font-medium px-2 py-0.5 rounded-full">{n}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Cart() {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState([]);
  const [storeMap, setStoreMap] = useState({});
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

  useEffect(() => { loadCart(); }, []);

  const loadCart = async () => {
    try {
      const user = await User.me();
      setCurrentUser(user);
      const [cart, accounts, stores] = await Promise.all([
        CartItem.filter({ customer_id: user.id }),
        LoyaltyAccount.filter({ customer_id: user.id }),
        Store.list(),
      ]);
      setCartItems(cart);
      const sm = {};
      stores.forEach(s => { sm[s.id] = s; });
      setStoreMap(sm);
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

  // ── Derived values ──────────────────────────────────────────────────────────
  const bundles = calcBundles(cartItems);
  const bundleSavings = bundles.reduce((s, b) => s + b.savings, 0);

  // Group items by store
  const storeGroups = {};
  cartItems.forEach(item => {
    if (!storeGroups[item.store_id]) storeGroups[item.store_id] = [];
    storeGroups[item.store_id].push(item);
  });
  const storeIds = Object.keys(storeGroups);
  const storeNames = storeIds.map(id => storeMap[id]?.name || "Store");
  const isMultiStore = storeIds.length > 1;

  const rawSubtotal = cartItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const subtotal = Math.max(0, rawSubtotal - bundleSavings);
  const deliveryFee = storeIds.length > 0 ? 2.99 * storeIds.length : 0;
  const serviceFee = rawSubtotal > 0 ? parseFloat((rawSubtotal * 0.05).toFixed(2)) : 0;
  const pointsDiscount = redeemPoints / 100;
  const total = Math.max(0, subtotal + deliveryFee + serviceFee - pointsDiscount);

  const tier = getTier(loyalty?.lifetime_points || 0);
  const pointsRate = getPointsRate(tier);
  const pointsToEarn = Math.floor(rawSubtotal * pointsRate);

  const handleLoyalty = async (orderIds) => {
    try {
      const orderId = orderIds[0];
      if (!loyalty) {
        const newBalance = pointsToEarn;
        const newTier = getTier(newBalance);
        await LoyaltyAccount.create({ customer_id: currentUser.id, points_balance: newBalance, lifetime_points: newBalance, tier: newTier, orders_count: 1 });
        await LoyaltyTransaction.create({ customer_id: currentUser.id, order_id: orderId, type: "earn", points: pointsToEarn, description: `Order reward (+${pointsRate} pts/$1)`, balance_after: newBalance });
        await Notification.create({ customer_id: currentUser.id, type: "points_earned", title: `You earned ${pointsToEarn} points! ⭐`, message: "Welcome to SipRewards!", emoji: "⭐", is_read: false, points: pointsToEarn, order_id: orderId, link: "/rewards" });
        showToast({ emoji: "⭐", title: `+${pointsToEarn} points earned!`, message: "Welcome to SipRewards!", type: "points" });
      } else {
        const oldTier = getTier(loyalty.lifetime_points);
        let newBalance = loyalty.points_balance - redeemPoints + pointsToEarn;
        let newLifetime = loyalty.lifetime_points + pointsToEarn;
        const newTier = getTier(newLifetime);
        if (redeemPoints > 0) {
          await LoyaltyTransaction.create({ customer_id: currentUser.id, order_id: orderId, type: "redeem", points: redeemPoints, description: `Redeemed for $${pointsDiscount.toFixed(2)} off`, balance_after: loyalty.points_balance - redeemPoints });
          await Notification.create({ customer_id: currentUser.id, type: "points_redeemed", title: `${redeemPoints} points redeemed 🎁`, message: `Saved $${pointsDiscount.toFixed(2)} on your order.`, emoji: "🎁", is_read: false, order_id: orderId, link: "/rewards" });
          showToast({ emoji: "🎁", title: `${redeemPoints} pts redeemed`, message: `Saved $${pointsDiscount.toFixed(2)}!`, type: "points" });
        }
        await LoyaltyTransaction.create({ customer_id: currentUser.id, order_id: orderId, type: "earn", points: pointsToEarn, description: `Order reward (+${pointsRate} pts/$1)`, balance_after: newBalance });
        await Notification.create({ customer_id: currentUser.id, type: "points_earned", title: `+${pointsToEarn} points earned! ⭐`, message: `Balance: ${newBalance.toLocaleString()} pts`, emoji: "⭐", is_read: false, order_id: orderId, link: "/rewards" });
        showToast({ emoji: "⭐", title: `+${pointsToEarn} points earned!`, message: `Balance: ${newBalance.toLocaleString()} pts`, type: "points" });
        if (newTier !== oldTier) {
          await Notification.create({ customer_id: currentUser.id, type: "tier_upgrade", title: `${TIER_EMOJIS[newTier]} You hit ${newTier} tier!`, message: `Upgraded to ${newTier}. Now earning ${getPointsRate(newTier)} pts/$1.`, emoji: TIER_EMOJIS[newTier], is_read: false, link: "/rewards" });
          showToast({ emoji: TIER_EMOJIS[newTier], title: `Tier upgrade: ${newTier}!`, message: "New perks unlocked 🎉", type: "tier", duration: 6000 });
        }
        await LoyaltyAccount.update(loyalty.id, { points_balance: newBalance, lifetime_points: newLifetime, tier: newTier, orders_count: (loyalty.orders_count || 0) + 1 });
      }
    } catch (e) { console.error("Loyalty error:", e); }
  };

  const placeOrder = async () => {
    if (!address.trim()) { alert("Please enter a delivery address"); return; }
    if (!ageConfirmed) { alert("Please confirm you are 21 or older"); return; }
    setPlacing(true);
    try {
      const orderIds = [];
      // Distribute points discount proportionally across stores by their subtotal weight
      const totalRaw = storeIds.reduce((sum, sid) => {
        const items = storeGroups[sid];
        return sum + items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
      }, 0);

      // Place one order per store
      for (const storeId of storeIds) {
        const storeItems = storeGroups[storeId];
        const storeBundle = bundles.find(b => b.storeId === storeId);
        const storeSavings = storeBundle?.savings || 0;
        const storeRaw = storeItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);
        const storeSub = storeRaw - storeSavings;
        const storeFee = 2.99;
        const storeSvc = parseFloat((storeRaw * 0.05).toFixed(2));
        // Apply points discount proportionally to each store's share of the raw subtotal
        const storePointsDiscount = totalRaw > 0
          ? parseFloat(((storeRaw / totalRaw) * pointsDiscount).toFixed(2))
          : 0;
        const storeTotal = Math.max(0, storeSub + storeFee + storeSvc - storePointsDiscount);
        const storeName = storeMap[storeId]?.name || "Store";

        const items = storeItems.map(i => ({
          product_id: i.product_id,
          product_name: i.product_name,
          quantity: i.quantity,
          unit_price: i.unit_price,
          image_url: i.product_image,
          category: i.category,
        }));

        const order = await Order.create({
          customer_id: currentUser.id,
          store_id: storeId,
          store_name: storeName,
          items,
          subtotal: storeSub,
          delivery_fee: storeFee,
          service_fee: storeSvc,
          points_discount: storePointsDiscount,
          total: storeTotal,
          status: "Confirmed",
          delivery_address: address,
          delivery_notes: notes,
          estimated_delivery: "30-45 min",
          age_verified: true,
          payment_method: "Cash on Delivery",
        });
        orderIds.push(order.id);

        await Notification.create({
          customer_id: currentUser.id,
          type: "order_update",
          title: `Order confirmed from ${storeName}! 🎉`,
          message: `${items.length} item${items.length !== 1 ? "s" : ""} · Est. 30-45 min${storeSavings > 0 ? ` · Saved $${storeSavings.toFixed(2)} 🎁` : ""}`,
          emoji: "🎉",
          is_read: false,
          order_id: order.id,
          link: `/order/${order.id}`,
        });
        await PushNotifs.orderConfirmed(storeName);
      }

      await handleLoyalty(orderIds);
      await Promise.all(cartItems.map(i => CartItem.delete(i.id)));

      if (orderIds.length === 1) {
        navigate(`/order/${orderIds[0]}`);
      } else {
        showToast({ emoji: "🎉", title: `${orderIds.length} orders placed!`, message: "Track each order separately.", type: "success", duration: 4000 });
        navigate("/orders");
      }
    } catch (e) {
      console.error(e);
      alert("Failed to place order. Please try again.");
    }
    setPlacing(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Loading cart...</p>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm px-4 py-4 flex items-center gap-3">
          <Link to="/" className="text-gray-600"><ArrowLeft className="w-5 h-5" /></Link>
          <h1 className="text-lg font-bold text-gray-900">Cart</h1>
        </header>
        <div className="flex flex-col items-center justify-center h-[70vh] px-4 text-center">
          <ShoppingBag className="w-16 h-16 text-gray-200 mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">Your cart is empty</h2>
          <p className="text-gray-500 text-sm mb-6">Add some drinks to get started!</p>
          <Link to="/">
            <Button className="bg-amber-600 hover:bg-amber-700 text-white rounded-2xl px-8">Browse Stores</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-48">
      <header className="bg-white shadow-sm sticky top-0 z-40 px-4 py-4 flex items-center gap-3">
        <Link to="/" className="text-gray-600"><ArrowLeft className="w-5 h-5" /></Link>
        <h1 className="text-lg font-bold text-gray-900">Cart</h1>
        <span className="text-sm text-gray-500 ml-1">({cartItems.length} item{cartItems.length !== 1 ? "s" : ""})</span>
        {isMultiStore && (
          <span className="ml-auto text-xs bg-blue-100 text-blue-700 font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
            <Package className="w-3 h-3" /> {storeIds.length} stores
          </span>
        )}
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">

        {/* Multi-store warning */}
        <MultiStoreWarning storeCount={storeIds.length} storeNames={storeNames} />

        {/* Bundle upsell suggestions */}
        <BundleSuggestions cartItems={cartItems} appliedBundles={bundles} />

        {/* Store groups */}
        {storeIds.map(storeId => (
          <StoreGroup
            key={storeId}
            storeId={storeId}
            storeName={storeMap[storeId]?.name}
            items={storeGroups[storeId]}
            bundles={bundles}
            onUpdateQty={updateQty}
            onRemove={removeItem}
            placing={placing}
          />
        ))}

        {/* Applied bundle summary */}
        {bundles.length > 0 && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-4">
            <p className="text-sm font-bold text-green-800 mb-2">🎁 Bundle Deals Applied</p>
            {bundles.map(b => (
              <div key={b.id + b.storeId} className="flex justify-between text-xs text-green-700 mb-1">
                <span>{b.emoji} {b.title} — {storeMap[b.storeId]?.name || "Store"}</span>
                <span className="font-bold">-${b.savings.toFixed(2)}</span>
              </div>
            ))}
            <div className="border-t border-green-200 mt-2 pt-2 flex justify-between text-sm font-black text-green-800">
              <span>Total bundle savings</span>
              <span>-${bundleSavings.toFixed(2)}</span>
            </div>
          </div>
        )}

        {/* Loyalty points redemption */}
        {loyalty && loyalty.points_balance >= 100 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
              <p className="font-semibold text-gray-900 text-sm">Redeem Points</p>
              <span className="ml-auto text-xs text-amber-600 font-bold">{loyalty.points_balance.toLocaleString()} available</span>
            </div>
            {redeemPoints > 0 ? (
              <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-amber-900">{redeemPoints} pts = -${pointsDiscount.toFixed(2)}</p>
                  <p className="text-xs text-amber-600">Applied to this order</p>
                </div>
                <button onClick={removeRedemption} className="text-red-500 text-xs font-semibold hover:text-red-700">Remove</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Enter points (min 100)"
                  value={redeemInput}
                  onChange={e => setRedeemInput(e.target.value)}
                  className="flex-1 rounded-xl border-gray-200 text-sm"
                />
                <Button onClick={applyRedemption} variant="outline" className="rounded-xl border-amber-300 text-amber-700 font-semibold text-sm">Apply</Button>
              </div>
            )}
            {redeemError && <p className="text-red-500 text-xs mt-2">{redeemError}</p>}
          </div>
        )}

        {/* Delivery details */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-3">
          <h3 className="font-semibold text-gray-900 text-sm">Delivery Details</h3>
          <Input
            placeholder="Delivery address *"
            value={address}
            onChange={e => setAddress(e.target.value)}
            className="rounded-xl border-gray-200 text-sm"
          />
          <Textarea
            placeholder="Delivery notes (gate code, apt number…)"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            className="rounded-xl border-gray-200 text-sm resize-none"
            rows={2}
          />
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" checked={ageConfirmed} onChange={e => setAgeConfirmed(e.target.checked)} className="mt-0.5 w-4 h-4 accent-amber-600" />
            <span className="text-xs text-gray-600">I confirm I am <strong>21+</strong> and will show valid ID at delivery</span>
          </label>
        </div>

        {/* Order summary */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <h3 className="font-semibold text-gray-900 text-sm mb-3">Order Summary</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span><span>${rawSubtotal.toFixed(2)}</span>
            </div>
            {bundleSavings > 0 && (
              <div className="flex justify-between text-green-600 font-semibold">
                <span>Bundle savings 🎁</span><span>-${bundleSavings.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-600">
              <span>Delivery fee{isMultiStore ? ` (×${storeIds.length})` : ""}</span><span>${deliveryFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Service fee</span><span>${serviceFee.toFixed(2)}</span>
            </div>
            {redeemPoints > 0 && (
              <div className="flex justify-between text-amber-600 font-semibold">
                <span>Points discount</span><span>-${pointsDiscount.toFixed(2)}</span>
              </div>
            )}
            <div className="border-t border-gray-100 pt-2 flex justify-between font-black text-gray-900 text-base">
              <span>Total</span><span>${total.toFixed(2)}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-amber-50 rounded-xl p-2.5 mt-1">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 flex-shrink-0" />
              <span className="text-xs text-amber-800">You'll earn <strong>+{pointsToEarn} pts</strong> on this order ({TIER_EMOJIS[tier]} {tier})</span>
            </div>
          </div>
        </div>

        {/* Place order */}
        <Button
          onClick={placeOrder}
          disabled={placing || !address || !ageConfirmed}
          className="w-full bg-amber-600 hover:bg-amber-700 text-white rounded-2xl py-4 text-base font-bold shadow-lg disabled:opacity-50"
        >
          {placing
            ? "Placing order…"
            : isMultiStore
              ? `Place ${storeIds.length} Orders · $${total.toFixed(2)}`
              : `Place Order · $${total.toFixed(2)}`
          }
        </Button>

        {isMultiStore && (
          <p className="text-xs text-center text-gray-400">
            {storeIds.length} separate orders will be created and tracked individually
          </p>
        )}
      </div>
    </div>
  );
}
