import { useState, useEffect } from "react";
import { Store, Product, CartItem, User } from "@/api/entities";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Star, Clock, ShoppingCart, Plus, Minus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

const CATEGORIES = ["All", "Beer", "Wine", "Spirits", "Champagne", "Cider", "Mixers", "Other"];

export default function StoreDetail() {
  const { storeId } = useParams();
  const navigate = useNavigate();
  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [cartItems, setCartItems] = useState({});
  const [cartCount, setCartCount] = useState(0);
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [addingToCart, setAddingToCart] = useState({});

  useEffect(() => {
    loadData();
  }, [storeId]);

  const loadData = async () => {
    try {
      const [storeData, productData] = await Promise.all([
        Store.get(storeId),
        Product.filter({ store_id: storeId }),
      ]);
      setStore(storeData);
      setProducts(productData);
    } catch (e) { console.error(e); }

    try {
      const user = await User.me();
      setCurrentUser(user);
      const cart = await CartItem.filter({ customer_id: user.id, store_id: storeId });
      const cartMap = {};
      let total = 0;
      cart.forEach(item => {
        cartMap[item.product_id] = item;
        total += item.quantity;
      });
      setCartItems(cartMap);
      setCartCount(total);
    } catch {}
    setLoading(false);
  };

  const addToCart = async (product) => {
    if (!currentUser) return;
    setAddingToCart(prev => ({ ...prev, [product.id]: true }));
    try {
      const existing = cartItems[product.id];
      if (existing) {
        await CartItem.update(existing.id, { quantity: existing.quantity + 1 });
        setCartItems(prev => ({
          ...prev,
          [product.id]: { ...existing, quantity: existing.quantity + 1 }
        }));
      } else {
        const newItem = await CartItem.create({
          customer_id: currentUser.id,
          product_id: product.id,
          store_id: storeId,
          product_name: product.name,
          product_image: product.image_url,
          unit_price: product.price,
          quantity: 1,
        });
        setCartItems(prev => ({ ...prev, [product.id]: newItem }));
      }
      setCartCount(prev => prev + 1);
    } catch (e) { console.error(e); }
    setAddingToCart(prev => ({ ...prev, [product.id]: false }));
  };

  const removeFromCart = async (product) => {
    if (!currentUser) return;
    const existing = cartItems[product.id];
    if (!existing) return;
    try {
      if (existing.quantity <= 1) {
        await CartItem.delete(existing.id);
        const newCart = { ...cartItems };
        delete newCart[product.id];
        setCartItems(newCart);
      } else {
        await CartItem.update(existing.id, { quantity: existing.quantity - 1 });
        setCartItems(prev => ({
          ...prev,
          [product.id]: { ...existing, quantity: existing.quantity - 1 }
        }));
      }
      setCartCount(prev => Math.max(0, prev - 1));
    } catch (e) { console.error(e); }
  };

  const filteredProducts = products.filter(p => {
    const matchCat = activeCategory === "All" || p.category === activeCategory;
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.brand?.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const groupedProducts = filteredProducts.reduce((acc, p) => {
    const key = p.category || "Other";
    if (!acc[key]) acc[key] = [];
    acc[key].push(p);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl animate-spin mb-2">🥃</div>
          <p className="text-gray-500">Loading store...</p>
        </div>
      </div>
    );
  }

  if (!store) return <div className="p-8 text-center text-gray-500">Store not found</div>;

  const totalCartValue = Object.values(cartItems).reduce((s, item) => s + item.unit_price * item.quantity, 0);

  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      {/* Hero Image */}
      <div className="relative h-56">
        <img
          src={store.image_url}
          alt={store.name}
          className="w-full h-full object-cover"
          onError={e => { e.target.src = "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=600"; }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 bg-white/90 rounded-full p-2 shadow"
        >
          <ArrowLeft className="w-5 h-5 text-gray-700" />
        </button>
        <Link to="/cart" className="absolute top-4 right-4 bg-white/90 rounded-full p-2 shadow relative">
          <ShoppingCart className="w-5 h-5 text-amber-700" />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-amber-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
              {cartCount}
            </span>
          )}
        </Link>
      </div>

      {/* Store Info */}
      <div className="bg-white px-4 py-4 shadow-sm">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{store.name}</h1>
              <p className="text-gray-500 text-sm mt-0.5">{store.description}</p>
            </div>
            <Badge className={store.is_open ? "bg-green-500 text-white" : "bg-gray-400 text-white"}>
              {store.is_open ? "Open" : "Closed"}
            </Badge>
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
            <span>${store.delivery_fee?.toFixed(2)} delivery fee</span>
            <span>Min. ${store.min_order}</span>
          </div>
          <div className="text-xs text-gray-400 mt-1">{store.operating_hours}</div>
        </div>
      </div>

      {/* Search */}
      <div className="max-w-4xl mx-auto px-4 py-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search products..."
            className="pl-10 bg-white rounded-xl"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="bg-white border-b sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto py-2 scrollbar-hide">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                  activeCategory === cat
                    ? "bg-amber-600 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Products */}
      <div className="max-w-4xl mx-auto px-4 py-4 space-y-6">
        {Object.entries(groupedProducts).map(([category, items]) => (
          <div key={category}>
            <h2 className="text-lg font-bold text-gray-900 mb-3">{category}</h2>
            <div className="space-y-3">
              {items.map(product => {
                const inCart = cartItems[product.id];
                return (
                  <div key={product.id} className="bg-white rounded-2xl p-4 flex gap-4 shadow-sm">
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-20 h-20 object-cover rounded-xl flex-shrink-0"
                      onError={e => { e.target.src = "https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=200"; }}
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 text-sm leading-tight">{product.name}</h3>
                      <p className="text-gray-500 text-xs mt-0.5 line-clamp-2">{product.description}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {product.volume_ml && (
                          <span className="text-xs text-gray-400">{product.volume_ml}ml</span>
                        )}
                        {product.abv && (
                          <span className="text-xs text-gray-400">{product.abv}% ABV</span>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="font-bold text-amber-700 text-base">${product.price?.toFixed(2)}</span>
                        {product.in_stock ? (
                          inCart ? (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => removeFromCart(product)}
                                className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center hover:bg-amber-200"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <span className="font-bold text-gray-900 w-5 text-center">{inCart.quantity}</span>
                              <button
                                onClick={() => addToCart(product)}
                                className="w-7 h-7 rounded-full bg-amber-600 text-white flex items-center justify-center hover:bg-amber-700"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => addToCart(product)}
                              disabled={addingToCart[product.id]}
                              className="w-8 h-8 rounded-full bg-amber-600 text-white flex items-center justify-center hover:bg-amber-700 shadow"
                            >
                              <Plus className="w-5 h-5" />
                            </button>
                          )
                        ) : (
                          <Badge variant="secondary" className="text-xs">Out of stock</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {filteredProducts.length === 0 && (
          <div className="text-center py-12">
            <div className="text-4xl mb-2">🔍</div>
            <p className="text-gray-500">No products found</p>
          </div>
        )}
      </div>

      {/* Sticky View Cart Button */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-50 max-w-4xl mx-auto">
          <Link to="/cart">
            <Button className="w-full bg-amber-600 hover:bg-amber-700 text-white py-4 rounded-2xl text-lg font-bold shadow-lg">
              <ShoppingCart className="w-5 h-5 mr-2" />
              View Cart ({cartCount} items) · ${totalCartValue.toFixed(2)}
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
