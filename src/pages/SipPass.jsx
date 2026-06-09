import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Crown, Zap, Star, Gift, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";

const PLANS = [
  {
    id: "monthly",
    label: "Monthly",
    price: 9.99,
    per: "/month",
    badge: null,
    savings: null,
  },
  {
    id: "annual",
    label: "Annual",
    price: 7.99,
    per: "/month",
    badge: "BEST VALUE",
    savings: "Save $24/year",
    billedAs: "Billed $95.88/year",
  },
];

const PERKS = [
  { icon: Truck,  text: "Free delivery on every order",   highlight: true },
  { icon: Star,   text: "2x loyalty points on all orders", highlight: true },
  { icon: Zap,    text: "Early access to flash deals",    highlight: true },
  { icon: Gift,   text: "Monthly surprise gift included", highlight: false },
  { icon: Crown,  text: "VIP customer support",           highlight: false },
  { icon: Star,   text: "Exclusive member-only prices",   highlight: false },
];

export default function SipPass() {
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState("annual");
  const [joined, setJoined] = useState(false);

  const handleJoin = () => {
    setJoined(true);
    setTimeout(() => navigate("/"), 2500);
  };

  if (joined) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-700 flex items-center justify-center p-6 text-white text-center">
        <div>
          <div className="text-7xl mb-4 animate-bounce">👑</div>
          <h1 className="text-3xl font-black mb-2">Welcome to SipPass!</h1>
          <p className="text-slate-300 text-lg mb-4">You're now a VIP member.</p>
          <p className="text-slate-400 text-sm">Free delivery & 2x points activated on your account 🎉</p>
        </div>
      </div>
    );
  }

  const plan = PLANS.find(p => p.id === selectedPlan);

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Hero */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-700 text-white px-4 pt-10 pb-16">
        <div className="max-w-2xl mx-auto">
          <button onClick={() => navigate(-1)} className="text-white/60 hover:text-white mb-6 flex items-center gap-2 text-sm">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="text-center">
            <div className="text-6xl mb-3">👑</div>
            <h1 className="text-3xl font-black mb-2">SipPass</h1>
            <p className="text-slate-300 text-base">The premium membership for serious sippers. Free delivery, 2x points, exclusive deals.</p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 -mt-8 space-y-4">
        {/* Plan Cards */}
        <div className="grid grid-cols-2 gap-3">
          {PLANS.map(p => (
            <button key={p.id} onClick={() => setSelectedPlan(p.id)}
              className={`relative p-4 rounded-2xl border-2 text-left transition-all ${selectedPlan === p.id ? "border-amber-500 bg-amber-50 shadow-md" : "border-gray-200 bg-white"}`}
            >
              {p.badge && (
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-amber-600 text-white text-xs font-black px-2 py-0.5 rounded-full">
                  {p.badge}
                </div>
              )}
              <p className="font-bold text-gray-700 text-sm mb-1">{p.label}</p>
              <p className="font-black text-2xl text-gray-900">${p.price}<span className="text-sm font-normal text-gray-500">{p.per}</span></p>
              {p.savings && <p className="text-xs font-bold text-green-600 mt-1">{p.savings}</p>}
              {p.billedAs && <p className="text-xs text-gray-400 mt-0.5">{p.billedAs}</p>}
              {selectedPlan === p.id && <div className="absolute top-2 right-2 w-5 h-5 bg-amber-600 rounded-full flex items-center justify-center"><Check className="w-3 h-3 text-white" /></div>}
            </button>
          ))}
        </div>

        {/* Perks */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <h3 className="font-black text-gray-900 mb-4 flex items-center gap-2"><Crown className="w-5 h-5 text-amber-600" /> What's included</h3>
          <div className="space-y-3">
            {PERKS.map((perk, i) => {
              const Icon = perk.icon;
              return (
                <div key={i} className={`flex items-center gap-3 p-3 rounded-xl ${perk.highlight ? "bg-amber-50" : "bg-gray-50"}`}>
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center ${perk.highlight ? "bg-amber-100" : "bg-gray-100"}`}>
                    <Icon className={`w-4 h-4 ${perk.highlight ? "text-amber-600" : "text-gray-500"}`} />
                  </div>
                  <p className={`text-sm font-medium ${perk.highlight ? "text-gray-900" : "text-gray-600"}`}>{perk.text}</p>
                  <Check className={`w-4 h-4 ml-auto ${perk.highlight ? "text-green-500" : "text-gray-400"}`} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Comparison */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <h3 className="font-bold text-gray-900 mb-3">Free vs SipPass</h3>
          <div className="space-y-2 text-sm">
            {[
              { label: "Delivery fee", free: "$2.99/order", pass: "FREE ✅" },
              { label: "Points rate", free: "10 pts/$1", pass: "20 pts/$1 🚀" },
              { label: "Flash deals", free: "Standard access", pass: "Early access ⚡" },
              { label: "Support", free: "Standard", pass: "VIP Priority 👑" },
              { label: "Monthly gift", free: "—", pass: "Included 🎁" },
            ].map((row, i) => (
              <div key={i} className="grid grid-cols-3 gap-2 py-2 border-b border-gray-50 last:border-0">
                <span className="text-gray-500">{row.label}</span>
                <span className="text-gray-500 text-center">{row.free}</span>
                <span className="text-amber-700 font-semibold text-center">{row.pass}</span>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <Button onClick={handleJoin} className="w-full bg-gradient-to-r from-slate-800 to-slate-600 hover:from-slate-700 text-white py-4 rounded-2xl text-lg font-black shadow-lg">
            👑 Join SipPass — ${plan.price}{plan.per}
          </Button>
          <p className="text-center text-xs text-gray-400 mt-3">Cancel anytime · No hidden fees · Instant activation</p>
        </div>
      </div>
    </div>
  );
}
