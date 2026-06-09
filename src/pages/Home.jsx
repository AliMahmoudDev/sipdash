import { useState, useEffect } from "react";
import { Store, Product } from "@/api/entities";
import { Link } from "react-router-dom";
import { ShoppingCart, Search, MapPin, Star, Clock, ChevronRight, Beer, Wine, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CartItem } from "@/api/entities";
import { User } from "@/api/entities";
import NotificationBell from "@/components/NotificationBell";

const CATEGORIES = [
  { name: "Beer", emoji: "🍺", color: "bg-amber-100 text-amber-800" },
  { name: "Wine", emoji: "🍷", color: "bg-red-100 text-red-800" },
  { name: "Spirits", emoji: "🥃", color: "bg-orange-100 text-orange-800" },
  { name: "Champagne", emoji: "🍾", color: "bg-yellow-100 text-yellow-800" },
  { name: "Cider", emoji: "🍏", color: "bg-green-100 text-green-800" },
  { name: "Mixers", emoji: "🧃", color: "bg-blue-100 text-blue-800" },
];

export default function Home() {
  const [stores, setStores] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [cartCount, setCartCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ageVerified, setAgeVerified] = useState(false);
  const [showAgeModal, setShowAgeModal] = useState(true);

  useEffect(() => {
    const verified = localStorage.getItem("age_verified");
    if (verified === "true") {
      setAgeVerified(true);
      setShowAgeModal(false);
    }
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [storeData, productData] = await Promise.all([
        Store.list(),
        Product.filter({ is_featured: true }),
      ]);
      setStores(storeData);
      setFeaturedProducts(productData);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
    try {
      const user = await User.me();
      const cart = await CartItem.filter({ customer_id: user.id });
      setCartCount(cart.reduce((s, i) => s + i.quantity, 0));
    } catch {}
  };

  const confirmAge = () => {
    localStorage.setItem("age_verified", "true");
    setAgeVerified(true);
    setShowAgeModal(false);
  };

  const filteredStores = stores.filter(s =>
    !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (showAgeModal) {
    return (
      <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl">
          <div className="text-6xl mb-4">🔞</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Age Verification</h2>
          <p className="text-gray-600 mb-6">You must be 21 or older to access this site. By continuing, you confirm you are of legal drinking age.</p>
          <Button onClick={confirmAge} className="w-full bg-amber-600 hover:bg-amber-700 text-white py-3 text-lg font-semibold rounded-xl mb-3">
            Yes, I'm 21 or older
          </Button>
          <button className="text-gray-500 text-sm underline" onClick={() => window.location.href = "https://google.com"}>
            No, I'm under 21
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🥃</span>
            <span className="text-xl font-bold text-amber-700">SipDash</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <MapPin className="w-4 h-4 text-amber-600" />
            <span className="font-medium">New York, NY</span>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <Link to="/cart" className="relative">
              <Button variant="outline" size="icon" className="rounded-full border-amber-200">
                <ShoppingCart className="w-5 h-5 text-amber-700" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                    {cartCount}
                  </span>
                )}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pb-20">
        {/* Hero */}
        <div className="py-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-1">Liquor, delivered fast 🚀</h1>
          <p className="text-gray-500 text-sm">Get your favorite spirits, wine & beer in 30-45 min</p>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search stores or products..."
            className="pl-10 py-5 rounded-xl border-gray-200 bg-white shadow-sm"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Categories */}
        <section className="mb-8">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Shop by Category</h2>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {CATEGORIES.map(cat => (
              <button
                key={cat.name}
                onClick={() => setSelectedCategory(selectedCategory === cat.name ? null : cat.name)}
                className={`flex-shrink-0 flex flex-col items-center gap-1 px-4 py-3 rounded-xl border-2 transition-all ${
                  selectedCategory === cat.name
                    ? "border-amber-500 bg-amber-50"
                    : "border-gray-100 bg-white hover:border-amber-200"
                }`}
              >
                <span className="text-2xl">{cat.emoji}</span>
                <span className="text-xs font-medium text-gray-700">{cat.name}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Featured Products */}
        {!selectedCategory && featuredProducts.length > 0 && (
          <section className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-500" /> Featured
              </h2>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
              {featuredProducts.map(product => (
                <Link
                  key={product.id}
                  to={`/store/${product.store_id}`}
                  className="flex-shrink-0 w-44 bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-shadow"
                >
                  <div className="h-32 overflow-hidden">
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                      onError={e => { e.target.src = "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=300"; }}
                    />
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-semibold text-gray-900 leading-tight line-clamp-2">{product.name}</p>
                    <p className="text-amber-700 font-bold text-sm mt-1">${product.price?.toFixed(2)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Stores */}
        <section>
          <h2 className="text-lg font-bold text-gray-900 mb-3">
            {selectedCategory ? `${selectedCategory} Stores` : "Stores Near You"}
          </h2>
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white rounded-2xl h-48 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredStores.map(store => (
                <Link key={store.id} to={`/store/${store.id}`}>
                  <div className="bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-all hover:-translate-y-0.5">
                    <div className="h-40 overflow-hidden relative">
                      <img
                        src={store.image_url}
                        alt={store.name}
                        className="w-full h-full object-cover"
                        onError={e => { e.target.src = "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=600"; }}
                      />
                      {!store.is_open && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <Badge className="bg-gray-800 text-white">Closed</Badge>
                        </div>
                      )}
                      {store.is_open && (
                        <div className="absolute top-3 left-3">
                          <Badge className="bg-green-500 text-white">Open</Badge>
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-bold text-gray-900 text-lg">{store.name}</h3>
                          <p className="text-gray-500 text-sm mt-0.5 line-clamp-1">{store.description}</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-gray-400 mt-1 flex-shrink-0" />
                      </div>
                      <div className="flex items-center gap-4 mt-3 text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                          <span className="font-semibold text-gray-900">{store.rating}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {store.estimated_delivery_time}
                        </span>
                        <span>
                          ${store.delivery_fee?.toFixed(2)} delivery
                        </span>
                        <span>Min ${store.min_order}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-100 z-40">
        <div className="max-w-4xl mx-auto flex justify-around py-2">
          <Link to="/" className="flex flex-col items-center gap-0.5 p-2 text-amber-700">
            <span className="text-xl">🏠</span>
            <span className="text-xs font-medium">Home</span>
          </Link>
          <Link to="/orders" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">📦</span>
            <span className="text-xs font-medium">Orders</span>
          </Link>
          <Link to="/rewards" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">⭐</span>
            <span className="text-xs font-medium">Rewards</span>
          </Link>
          <Link to="/cart" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700 relative">
            <span className="text-xl">🛒</span>
            <span className="text-xs font-medium">Cart</span>
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 bg-amber-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                {cartCount}
              </span>
            )}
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
