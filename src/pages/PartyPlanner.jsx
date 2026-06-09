import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Users, Plus, Minus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";

const DRINK_TYPES = [
  { id: "beer",      label: "Beer",        emoji: "🍺", color: "bg-amber-100 text-amber-800 border-amber-200", rate: 2.5 },
  { id: "wine",      label: "Wine",        emoji: "🍷", color: "bg-red-100 text-red-800 border-red-200",       rate: 0.5 },
  { id: "spirits",   label: "Spirits",     emoji: "🥃", color: "bg-orange-100 text-orange-800 border-orange-200", rate: 0.3 },
  { id: "champagne", label: "Champagne",   emoji: "🍾", color: "bg-yellow-100 text-yellow-800 border-yellow-200", rate: 0.3 },
  { id: "cider",     label: "Cider",       emoji: "🍏", color: "bg-green-100 text-green-800 border-green-200", rate: 1.5 },
  { id: "mixers",    label: "Mixers/Soda", emoji: "🧃", color: "bg-blue-100 text-blue-800 border-blue-200",    rate: 3 },
];

const PARTY_TYPES = [
  { id: "chill",  label: "Chill Hangout", emoji: "😎", hours: 3 },
  { id: "house",  label: "House Party",   emoji: "🏠", hours: 5 },
  { id: "dinner", label: "Dinner Party",  emoji: "🍽️", hours: 4 },
  { id: "rager",  label: "Big Rager",     emoji: "🎊", hours: 8 },
];

export default function PartyPlanner() {
  const navigate = useNavigate();
  const [guests, setGuests] = useState(10);
  const [hours, setHours] = useState(4);
  const [partyType, setPartyType] = useState("house");
  const [drinkPrefs, setDrinkPrefs] = useState({ beer: true, wine: true, spirits: true });
  const [calculated, setCalculated] = useState(false);

  const toggleDrink = (id) => setDrinkPrefs(p => ({ ...p, [id]: !p[id] }));

  const calculate = () => setCalculated(true);

  const getQuantity = (type) => {
    const drinkRate = DRINK_TYPES.find(d => d.id === type)?.rate || 1;
    return Math.ceil(guests * drinkRate * (hours / 4));
  };

  const getUnit = (type) => {
    if (type === "beer") return "cans";
    if (type === "wine") return "bottles";
    if (type === "spirits") return "bottles";
    if (type === "champagne") return "bottles";
    if (type === "cider") return "cans";
    return "liters";
  };

  const getPrice = (type) => {
    const prices = { beer: 1.5, wine: 15, spirits: 35, champagne: 45, cider: 2, mixers: 3 };
    return (prices[type] || 5) * getQuantity(type);
  };

  const totalCost = DRINK_TYPES.filter(d => drinkPrefs[d.id]).reduce((s, d) => s + getPrice(d.id), 0);

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <header className="bg-gradient-to-r from-amber-500 to-orange-500 text-white px-4 pt-10 pb-8">
        <div className="max-w-2xl mx-auto">
          <button onClick={() => navigate(-1)} className="text-white/70 hover:text-white mb-4 flex items-center gap-2 text-sm">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="flex items-center gap-3">
            <span className="text-4xl">🎉</span>
            <div>
              <h1 className="text-2xl font-black">Party Planner</h1>
              <p className="text-amber-100 text-sm">Calculate exactly what you need to order</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 -mt-4 space-y-4">
        {/* Guest Count */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-600" /> How many guests?
          </h3>
          <div className="flex items-center justify-center gap-6">
            <button onClick={() => setGuests(Math.max(2, guests - 1))} className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xl font-bold hover:bg-amber-200">-</button>
            <div className="text-center">
              <p className="text-5xl font-black text-amber-700">{guests}</p>
              <p className="text-gray-500 text-sm">people</p>
            </div>
            <button onClick={() => setGuests(Math.min(200, guests + 1))} className="w-12 h-12 rounded-full bg-amber-600 text-white flex items-center justify-center text-xl font-bold hover:bg-amber-700">+</button>
          </div>
          <div className="flex justify-center gap-3 mt-4">
            {[5, 10, 20, 50, 100].map(n => (
              <button key={n} onClick={() => setGuests(n)} className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${guests === n ? "bg-amber-600 text-white border-amber-600" : "border-gray-200 text-gray-600"}`}>
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* Party Type */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <h3 className="font-bold text-gray-900 mb-4">What kind of party?</h3>
          <div className="grid grid-cols-2 gap-3">
            {PARTY_TYPES.map(pt => (
              <button key={pt.id} onClick={() => { setPartyType(pt.id); setHours(pt.hours); }}
                className={`flex items-center gap-2 p-3 rounded-xl border-2 font-medium text-sm transition-all ${partyType === pt.id ? "border-amber-500 bg-amber-50 text-amber-800" : "border-gray-200 text-gray-700 hover:border-amber-200"}`}
              >
                <span className="text-2xl">{pt.emoji}</span>
                <div className="text-left">
                  <p className="font-bold text-sm">{pt.label}</p>
                  <p className="text-xs text-gray-500">~{pt.hours}h</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Drink Selection */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <h3 className="font-bold text-gray-900 mb-4">What will you serve?</h3>
          <div className="grid grid-cols-2 gap-2">
            {DRINK_TYPES.map(d => (
              <button key={d.id} onClick={() => toggleDrink(d.id)}
                className={`flex items-center gap-2 p-3 rounded-xl border-2 text-sm font-medium transition-all ${drinkPrefs[d.id] ? `${d.color} border-current` : "border-gray-200 text-gray-400 bg-gray-50"}`}
              >
                <span className="text-xl">{d.emoji}</span>
                <span>{d.label}</span>
                {drinkPrefs[d.id] && <span className="ml-auto text-green-500 font-bold">✓</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Calculate Button */}
        <Button onClick={calculate} className="w-full bg-amber-600 hover:bg-amber-700 text-white py-4 rounded-2xl text-lg font-bold">
          🧮 Calculate My Party Order
        </Button>

        {/* Results */}
        {calculated && (
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-4 text-white">
              <p className="font-black text-lg">🎉 Party Shopping List</p>
              <p className="text-amber-100 text-sm">{guests} guests · ~{hours}h party</p>
            </div>
            <div className="p-4 space-y-3">
              {DRINK_TYPES.filter(d => drinkPrefs[d.id]).map(d => {
                const qty = getQuantity(d.id);
                const price = getPrice(d.id);
                return (
                  <div key={d.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{d.emoji}</span>
                      <div>
                        <p className="font-semibold text-gray-900">{d.label}</p>
                        <p className="text-xs text-gray-500">{qty} {getUnit(d.id)}</p>
                      </div>
                    </div>
                    <p className="font-bold text-amber-700">~${price.toFixed(0)}</p>
                  </div>
                );
              })}
              <div className="pt-2 flex items-center justify-between border-t border-gray-200">
                <div>
                  <p className="font-black text-gray-900 text-lg">Estimated Total</p>
                  <p className="text-xs text-gray-500">Before delivery fees</p>
                </div>
                <p className="font-black text-2xl text-amber-700">${totalCost.toFixed(0)}</p>
              </div>
            </div>
            <div className="px-4 pb-4">
              <Link to="/">
                <Button className="w-full bg-amber-600 hover:bg-amber-700 text-white rounded-xl py-3 flex items-center justify-center gap-2">
                  <ShoppingCart className="w-4 h-4" /> Start Shopping Now
                </Button>
              </Link>
              <p className="text-xs text-gray-400 text-center mt-2">Add items from any store to your cart</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
