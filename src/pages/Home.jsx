import { useState, useEffect, useRef } from "react";
import { Store, Product, FlashDeal, LoyaltyAccount, Order } from "@/api/entities";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Search, MapPin, Star, Clock, Flame, Zap, Gift, ChevronRight, Heart, TrendingUp, Award, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CartItem, User } from "@/api/entities";
import NotificationBell from "@/components/NotificationBell";
import { showToast } from "@/components/Toast";

const CATEGORIES = [
  { name: "All",       emoji: "🛒", color: "bg-amber-600 text-white" },
  { name: "Spirits",   emoji: "🥃", color: "bg-orange-100 text-orange-800" },
  { name: "Beer",      emoji: "🍺", color: "bg-amber-100 text-amber-800" },
  { name: "Wine",      emoji: "🍷", color: "bg-red-100 text-red-800" },
  { name: "Champagne", emoji: "🍾", color: "bg-yellow-100 text-yellow-800" },
  { name: "Cider",     emoji: "🍏", color: "bg-green-100 text-green-800" },
  { name: "Mixers",    emoji: "🧃", color: "bg-blue-100 text-blue-800" },
  { name: "RTD",       emoji: "🥤", color: "bg-pink-100 text-pink-800" },
];

// Time-based suggestion context
function getTimeContext() {
  const h = new Date().getHours();
  const day = new Date().getDay(); // 0=Sun, 6=Sat
  if (day === 0 || day === 6) return { label: "Weekend Vibes 🎉", hint: "weekend" };
  if (h >= 17 && h < 20) return { label: "Happy Hour 🍹", hint: "happy_hour" };
  if (h >= 20) return { label: "Tonight's Picks 🌙", hint: "evening" };
  return { label: "Popular Right Now 🔥", hint: "default" };
}

const PROMOS = [
  { bg: "from-amber-600 to-orange-500", emoji: "🥃", title: "Premium Spirits", sub: "Up to 25% off top brands", link: "/store" },
  { bg: "from-purple-600 to-pink-500",  emoji: "🍷", title: "Wine Wednesday",   sub: "Free delivery on wine orders", link: "/store" },
  { bg: "from-blue-600 to-cyan-500",    emoji: "🍺", title: "Beer Bundle",       sub: "Buy 2 cases, get 10% off", link: "/store" },
];

function CountdownTimer({ expiresAt }) {
  const [timeLeft, setTimeLeft] = useState("");
  useEffect(() => {
    const calc = () => {
      const diff = new Date(expiresAt) - Date.now();
      if (diff <= 0) { setTimeLeft("Expired"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${h > 0 ? h + "h " : ""}${m}m ${s}s`);
    };
    calc();
    const t = setInterval(calc, 1000);
    return () => clearInterval(t);
  }, [expiresAt]);
  return <span className="font-mono font-bold text-red-600">{timeLeft}</span>;
}

export default function Home() {
  const navigate = useNavigate();
  const [stores, setStores] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [flashDeals, setFlashDeals] = useState([]);
  const [cartCount, setCartCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [showAgeModal, setShowAgeModal] = useState(false);
  const [promoIdx, setPromoIdx] = useState(0);
  const [loyalty, setLoyalty] = useState(null);
  const [liveOrders] = useState(Math.floor(Math.random() * 40) + 20);
  const [recentOrders, setRecentOrders] = useState([]);
  const [forYouProducts, setForYouProducts] = useState([]);
  const [reorderingId, setReorderingId] = useState(null);

  useEffect(() => {
    const verified = localStorage.getItem("age_verified");
    if (verified !== "true") setShowAgeModal(true);
    loadData();
    const promoTimer = setInterval(() => setPromoIdx(i => (i + 1) % PROMOS.length), 4000);
    return () => clearInterval(promoTimer);
  }, []);

  const loadData = async () => {
    try {
      const [storeData, productData, dealData] = await Promise.all([
        Store.list(),
        Product.filter({ is_featured: true }),
        FlashDeal.filter({ is_active: true }),
      ]);
      setStores(storeData);
      setFeaturedProducts(productData);
      setFlashDeals(dealData);
    } catch (e) { console.error(e); }
    setLoading(false);
    try {
      const user = await User.me();
      const [cart, accounts, userOrders, allProducts] = await Promise.all([
        CartItem.filter({ customer_id: user.id }),
        LoyaltyAccount.filter({ customer_id: user.id }),
        Order.filter({ customer_id: user.id }),
        Product.list(),
      ]);
      setCartCount(cart.reduce((s, i) => s + i.quantity, 0));
      if (accounts.length > 0) setLoyalty(accounts[0]);

      // Last 3 delivered orders for Reorder shelf
      const delivered = userOrders
        .filter(o => o.status === "Delivered")
        .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
        .slice(0, 3);
      setRecentOrders(delivered);

      // For You products: deduplicate past product IDs + time-context boost
      const pastProductIds = new Set(
        userOrders.flatMap(o => (o.items || []).map(i => i.product_id).filter(Boolean))
      );
      const pastCategories = new Set(
        userOrders.flatMap(o => (o.items || []).map(i => i.category).filter(Boolean))
      );
      const { hint } = getTimeContext();

      const scored = allProducts.map(p => {
        let score = 0;
        if (pastProductIds.has(p.id)) score += 10;
        if (pastCategories.has(p.category)) score += 5;
        if (hint === "weekend" && ["Beer", "Spirits", "RTD"].includes(p.category)) score += 3;
        if (hint === "happy_hour" && ["Beer", "Wine", "RTD"].includes(p.category)) score += 3;
        if (hint === "evening" && ["Spirits", "Wine", "Champagne"].includes(p.category)) score += 3;
        if (p.is_featured) score += 2;
        return { ...p, _score: score };
      });

      const forYou = scored
        .filter(p => p._score > 0)
        .sort((a, b) => b._score - a._score)
        .slice(0, 8);
      setForYouProducts(forYou.length >= 3 ? forYou : scored.sort((a, b) => b._score - a._score).slice(0, 8));
    } catch {}
  };

  const handleReorder = async (e, order) => {
    e.preventDefault();
    e.stopPropagation();
    if (reorderingId) return;
    setReorderingId(order.id);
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
    setReorderingId(null);
  };

  const confirmAge = () => {
    localStorage.setItem("age_verified", "true");
    setShowAgeModal(false);
  };

  const filteredStores = stores.filter(s => {
    const matchSearch = !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()) || (s.description || "").toLowerCase().includes(searchQuery.toLowerCase());
    return matchSearch;
  });

  const promo = PROMOS[promoIdx];

  if (showAgeModal) {
    return (
      <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl">
          <div className="text-7xl mb-4">🔞</div>
          <h2 className="text-2xl font-black text-gray-900 mb-2">Age Verification Required</h2>
          <p className="text-gray-500 text-sm mb-6 leading-relaxed">
            SipDash delivers alcohol. You must be <strong>21 or older</strong> to enter. By continuing, you confirm you are of legal drinking age in your state.
          </p>
          <Button onClick={confirmAge} className="w-full bg-amber-600 hover:bg-amber-700 text-white py-4 text-lg font-bold rounded-2xl mb-3 shadow-lg">
            ✅ Yes, I'm 21+
          </Button>
          <button className="text-gray-400 text-sm hover:text-gray-600" onClick={() => window.location.href = "https://google.com"}>
            No, I'm under 21 — Exit
          </button>
          <p className="text-xs text-gray-300 mt-4">🔒 We verify age at delivery too. Please drink responsibly.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sticky Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-2xl">🥃</span>
            <span className="text-xl font-black text-amber-700">SipDash</span>
          </div>
          <button className="flex items-center gap-1.5 text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-full px-3 py-1.5 hover:border-amber-300 transition-colors">
            <MapPin className="w-3.5 h-3.5 text-amber-600" />
            <span className="font-medium">New York, NY</span>
          </button>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <Link to="/cart" className="relative">
              <Button variant="outline" size="icon" className="rounded-full border-amber-200 w-10 h-10">
                <ShoppingCart className="w-5 h-5 text-amber-700" />
              </Button>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
        {/* Search Bar */}
        <div className="max-w-4xl mx-auto px-4 pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search drinks, stores, brands..."
              className="pl-10 py-5 rounded-xl border-gray-200 bg-gray-50"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pb-24">

        {/* Live Activity Bar */}
        <div className="flex items-center gap-2 py-3 overflow-x-auto scrollbar-hide">
          <div className="flex-shrink-0 flex items-center gap-1.5 bg-green-50 border border-green-200 rounded-full px-3 py-1.5">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-xs font-semibold text-green-700">{liveOrders} active orders</span>
          </div>
          <div className="flex-shrink-0 flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-full px-3 py-1.5">
            <Clock className="w-3 h-3 text-amber-600" />
            <span className="text-xs font-semibold text-amber-700">30-45 min delivery</span>
          </div>
          <div className="flex-shrink-0 flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-full px-3 py-1.5">
            <Star className="w-3 h-3 text-blue-600 fill-blue-500" />
            <span className="text-xs font-semibold text-blue-700">4.9 avg rating</span>
          </div>
          {loyalty && (
            <Link to="/rewards" className="flex-shrink-0 flex items-center gap-1.5 bg-purple-50 border border-purple-200 rounded-full px-3 py-1.5">
              <Award className="w-3 h-3 text-purple-600" />
              <span className="text-xs font-semibold text-purple-700">{loyalty.points_balance?.toLocaleString()} pts</span>
            </Link>
          )}
        </div>

        {/* Hero Promo Banner */}
        <div className={`bg-gradient-to-r ${promo.bg} rounded-3xl p-5 mb-5 text-white relative overflow-hidden`}>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-7xl opacity-20">{promo.emoji}</div>
          <div className="relative">
            <p className="text-white/80 text-xs font-medium mb-1">🔥 Limited Time</p>
            <h2 className="text-2xl font-black mb-1">{promo.title}</h2>
            <p className="text-white/90 text-sm mb-4">{promo.sub}</p>
            <Link to="/">
              <button className="bg-white/20 hover:bg-white/30 backdrop-blur text-white font-semibold text-sm px-4 py-2 rounded-xl transition-colors">
                Shop Now →
              </button>
            </Link>
          </div>
          {/* Dots */}
          <div className="flex gap-1 mt-3">
            {PROMOS.map((_, i) => (
              <button key={i} onClick={() => setPromoIdx(i)} className={`h-1.5 rounded-full transition-all ${i === promoIdx ? "w-6 bg-white" : "w-1.5 bg-white/40"}`} />
            ))}
          </div>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          {[
            { icon: "⚡", label: "Flash Deals", to: "#flash-deals", color: "bg-red-50 text-red-700" },
            { icon: "🎁", label: "Bundles", to: "#", color: "bg-purple-50 text-purple-700" },
            { icon: "📅", label: "Schedule", to: "/schedule", color: "bg-blue-50 text-blue-700" },
            { icon: "🎉", label: "Party Kit", to: "/party-planner", color: "bg-amber-50 text-amber-700" },
          ].map(item => (
            <Link key={item.label} to={item.to} className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl ${item.color} hover:opacity-80 transition-opacity`}>
              <span className="text-2xl">{item.icon}</span>
              <span className="text-xs font-semibold text-center leading-tight">{item.label}</span>
            </Link>
          ))}
        </div>

        {/* Reorder Shelf */}
        {recentOrders.length > 0 && (
          <section className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-600" /> Reorder
              </h2>
              <Link to="/orders" className="text-xs text-amber-600 font-semibold">All orders →</Link>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {recentOrders.map(order => (
                <div key={order.id} className="flex-shrink-0 w-56 bg-white rounded-2xl shadow-sm border border-gray-100 p-3">
                  <p className="font-bold text-gray-900 text-sm line-clamp-1">{order.store_name || "Order"}</p>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                    {(order.items || []).map(i => `${i.quantity}× ${i.product_name || i.name}`).join(", ")}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">${order.total?.toFixed(2)}</p>
                  <button
                    onClick={e => handleReorder(e, order)}
                    disabled={reorderingId === order.id}
                    className="mt-2 w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold py-1.5 rounded-xl transition-colors flex items-center justify-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {reorderingId === order.id ? "Adding…" : "Buy Again"}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Flash Deals */}
        {flashDeals.length > 0 && (
          <section id="flash-deals" className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-500 fill-yellow-400" /> Flash Deals
              </h2>
              <span className="text-xs text-gray-400">Ends soon!</span>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {flashDeals.map(deal => (
                <div key={deal.id} className="flex-shrink-0 w-52 bg-white rounded-2xl shadow-sm overflow-hidden border-2 border-red-100">
                  <div className="relative h-28 overflow-hidden">
                    <img src={deal.image_url} alt={deal.title} className="w-full h-full object-cover"
                      onError={e => { e.target.src = "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=300"; }} />
                    <div className="absolute top-2 left-2 bg-red-500 text-white text-xs font-black px-2 py-1 rounded-lg">
                      -{deal.discount_percent}%
                    </div>
                  </div>
                  <div className="p-3">
                    <p className="font-bold text-gray-900 text-sm leading-tight line-clamp-1">{deal.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-amber-700 font-black">${deal.deal_price?.toFixed(2)}</span>
                      <span className="text-gray-400 line-through text-xs">${deal.original_price?.toFixed(2)}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1 text-xs text-red-500">
                      <Clock className="w-3 h-3" />
                      {deal.expires_at && <CountdownTimer expiresAt={deal.expires_at} />}
                    </div>
                    <div className="mt-1.5 w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-red-500 h-full rounded-full" style={{ width: `${Math.min(100, ((deal.claimed_count || 0) / (deal.max_claims || 1)) * 100)}%` }} />
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{deal.max_claims - (deal.claimed_count || 0)} left</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Categories */}
        <section className="mb-6">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {CATEGORIES.map(cat => (
              <button key={cat.name} onClick={() => setSelectedCategory(cat.name)}
                className={`flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-full border-2 font-medium text-sm transition-all ${
                  selectedCategory === cat.name ? "border-amber-500 bg-amber-600 text-white shadow-md" : "border-gray-200 bg-white text-gray-700 hover:border-amber-300"
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.name}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Featured Products */}
        {featuredProducts.length > 0 && (
          <section className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-500" /> Trending Now
              </h2>
              <span className="text-xs text-amber-600 font-semibold">See all →</span>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {featuredProducts.map(product => {
                const ppOz = product.size_oz && product.price ? (product.price / product.size_oz).toFixed(2) : null;
                const isLowStock = product.stock_count != null && product.stock_count <= 5;
                return (
                  <Link key={product.id} to={`/store/${product.store_id}`}
                    className="flex-shrink-0 w-40 bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-all hover:-translate-y-0.5"
                  >
                    <div className="relative h-28 overflow-hidden bg-gray-50">
                      <img src={product.image_url} alt={product.name} className="w-full h-full object-cover"
                        onError={e => { e.target.src = "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=300"; }} />
                      <button className="absolute top-2 right-2 w-7 h-7 bg-white rounded-full flex items-center justify-center shadow-sm">
                        <Heart className="w-3.5 h-3.5 text-gray-400" />
                      </button>
                      {product.abv && (
                        <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded-md font-medium">
                          {product.abv}% ABV
                        </div>
                      )}
                      {isLowStock && (
                        <div className="absolute top-2 left-2 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-md font-bold">
                          Only {product.stock_count} left
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-xs font-bold text-gray-900 leading-tight line-clamp-2">{product.name}</p>
                      <p className="text-amber-700 font-black text-sm mt-1">${product.price?.toFixed(2)}</p>
                      {ppOz && (
                        <p className="text-xs text-green-600 font-semibold mt-0.5 flex items-center gap-0.5">
                          💰 ${ppOz}/oz
                        </p>
                      )}
                      <div className="flex items-center gap-1 mt-1">
                        {[1,2,3,4,5].map(s => <Star key={s} className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />)}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* For You Shelf */}
        {forYouProducts.length > 0 && (
          <section className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-500" /> {getTimeContext().label}
              </h2>
              <span className="text-xs text-purple-600 font-semibold">For You</span>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {forYouProducts.map(product => {
                const ppOz = product.size_oz && product.price ? (product.price / product.size_oz).toFixed(2) : null;
                const isLowStock = product.stock_count != null && product.stock_count <= 5;
                return (
                  <Link key={product.id} to={`/store/${product.store_id}`}
                    className="flex-shrink-0 w-40 bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-all hover:-translate-y-0.5 border border-purple-50"
                  >
                    <div className="relative h-28 overflow-hidden bg-gray-50">
                      <img src={product.image_url} alt={product.name} className="w-full h-full object-cover"
                        onError={e => { e.target.src = "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=300"; }} />
                      <div className="absolute top-2 left-2 bg-purple-600/90 text-white text-xs px-1.5 py-0.5 rounded-md font-bold">
                        For You
                      </div>
                      {isLowStock && (
                        <div className="absolute bottom-2 left-2 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-md font-bold">
                          Low stock
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-xs font-bold text-gray-900 leading-tight line-clamp-2">{product.name}</p>
                      <p className="text-amber-700 font-black text-sm mt-1">${product.price?.toFixed(2)}</p>
                      {ppOz && (
                        <p className="text-xs text-green-600 font-semibold mt-0.5">💰 ${ppOz}/oz</p>
                      )}
                      <p className="text-xs text-purple-500 font-medium mt-0.5">{product.category}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Drink Finder */}
        <Link to="/drink-finder">
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-4 mb-6 flex items-center gap-4 text-white">
            <div className="text-4xl">🤖</div>
            <div className="flex-1">
              <p className="font-black text-base">AI Drink Finder</p>
              <p className="text-indigo-200 text-xs mt-0.5">Tell SipBot what you're in the mood for — it'll pick the perfect drink</p>
            </div>
            <ChevronRight className="w-5 h-5 text-white/60 flex-shrink-0" />
          </div>
        </Link>

        {/* Stores */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-black text-gray-900">
              {selectedCategory !== "All" ? `${selectedCategory} Stores` : "All Stores"}
            </h2>
            <span className="text-xs text-gray-400">{filteredStores.length} near you</span>
          </div>
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="bg-white rounded-2xl h-52 animate-pulse" />)}
            </div>
          ) : filteredStores.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-4xl mb-3">🔍</p>
              <p className="text-gray-600 font-semibold">No stores found</p>
              <p className="text-gray-400 text-sm">Try a different search</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredStores.map(store => (
                <Link key={store.id} to={`/store/${store.id}`}>
                  <div className="bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-all hover:-translate-y-0.5">
                    <div className="h-44 overflow-hidden relative">
                      <img src={store.image_url} alt={store.name} className="w-full h-full object-cover"
                        onError={e => { e.target.src = "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=600"; }} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      {!store.is_open && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <span className="bg-gray-900 text-white px-4 py-2 rounded-full font-bold text-sm">Closed</span>
                        </div>
                      )}
                      <div className="absolute top-3 left-3 flex gap-2">
                        {store.is_open && <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">● Open</span>}
                       {store.is_popular && <span className="bg-amber-500 text-white text-xs font-bold px-2 py-1 rounded-full">🔥 Popular nearby</span>}
                      </div>
                      <div className="absolute bottom-3 left-3 right-3">
                        <h3 className="font-black text-white text-lg">{store.name}</h3>
                        <p className="text-white/80 text-xs line-clamp-1">{store.description}</p>
                      </div>
                    </div>
                    <div className="px-4 py-3 flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-1 text-amber-500">
                        <Star className="w-4 h-4 fill-amber-500" />
                        <span className="font-bold text-gray-900">{store.rating || "4.8"}</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-500">
                        <Clock className="w-4 h-4" />
                        <span>{store.estimated_delivery_time || "30-45 min"}</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-500">
                        <span>🚗</span>
                        <span>${store.delivery_fee?.toFixed(2) || "2.99"} delivery</span>
                      </div>
                      <div className="ml-auto">
                        <span className="text-xs bg-amber-50 text-amber-700 font-semibold px-2 py-1 rounded-full">
                          Min ${store.min_order || "15"}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Party Planner CTA */}
        <Link to="/party-planner">
          <div className="mt-6 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl p-5 text-white flex items-center gap-4">
            <div className="text-4xl">🎉</div>
            <div>
              <p className="font-black text-lg">Party Planner</p>
              <p className="text-amber-100 text-sm">Tell us your guest count — we'll calculate exactly what to order</p>
            </div>
            <ChevronRight className="w-5 h-5 text-white/60 ml-auto" />
          </div>
        </Link>

        {/* Referral CTA */}
        <Link to="/referral">
          <div className="mt-4 bg-gradient-to-r from-green-500 to-teal-500 rounded-2xl p-4 text-white flex items-center gap-3">
            <Gift className="w-8 h-8 flex-shrink-0" />
            <div>
              <p className="font-bold">Refer friends, earn 250 pts each</p>
              <p className="text-green-100 text-xs mt-0.5">Share your code, both of you win</p>
            </div>
            <ChevronRight className="w-5 h-5 text-white/60 ml-auto flex-shrink-0" />
          </div>
        </Link>

        {/* SipPass */}
        <Link to="/sippass">
          <div className="mt-4 bg-gradient-to-r from-slate-800 to-slate-600 rounded-2xl p-4 text-white flex items-center gap-3">
            <div className="text-3xl">👑</div>
            <div>
              <p className="font-bold">SipPass Membership</p>
              <p className="text-slate-300 text-xs mt-0.5">$9.99/mo · Free delivery + 2x points + exclusive deals</p>
            </div>
            <ChevronRight className="w-5 h-5 text-white/60 ml-auto flex-shrink-0" />
          </div>
        </Link>

      </main>

      {/* SipBot FAB */}
      <Link to="/sipbot" className="fixed bottom-24 right-4 z-40">
        <button className="w-14 h-14 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-full shadow-2xl flex items-center justify-center text-2xl hover:scale-110 transition-transform">
          🤖
        </button>
      </Link>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-100 z-40">
        <div className="max-w-4xl mx-auto flex justify-around py-2">
          <Link to="/" className="flex flex-col items-center gap-0.5 p-2 text-amber-700">
            <span className="text-xl">🏠</span><span className="text-xs font-medium">Home</span>
          </Link>
          <Link to="/orders" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">📦</span><span className="text-xs font-medium">Orders</span>
          </Link>
          <Link to="/rewards" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">⭐</span><span className="text-xs font-medium">Rewards</span>
          </Link>
          <Link to="/cart" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700 relative">
            <span className="text-xl">🛒</span><span className="text-xs font-medium">Cart</span>
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 bg-amber-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">{cartCount}</span>
            )}
          </Link>
          <Link to="/account" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">👤</span><span className="text-xs font-medium">Account</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
