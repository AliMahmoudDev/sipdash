import { useState, useEffect } from "react";
import { User, LoyaltyAccount, LoyaltyTransaction } from "@/api/entities";
import { Link } from "react-router-dom";
import { Star, TrendingUp, Gift, ArrowUpRight, ArrowDownLeft, Zap } from "lucide-react";

const TIERS = {
  Bronze: {
    label: "Bronze",
    emoji: "🥉",
    color: "from-amber-700 to-amber-500",
    textColor: "text-amber-700",
    bgColor: "bg-amber-50",
    borderColor: "border-amber-200",
    minPoints: 0,
    nextTier: "Silver",
    nextAt: 500,
    perks: ["10 pts per $1 spent", "Free delivery on 5th order", "Birthday bonus 2x points"],
  },
  Silver: {
    label: "Silver",
    emoji: "🥈",
    color: "from-gray-500 to-gray-300",
    textColor: "text-gray-600",
    bgColor: "bg-gray-50",
    borderColor: "border-gray-200",
    minPoints: 500,
    nextTier: "Gold",
    nextAt: 1500,
    perks: ["12 pts per $1 spent", "Free delivery every order", "Priority support"],
  },
  Gold: {
    label: "Gold",
    emoji: "🥇",
    color: "from-yellow-500 to-amber-400",
    textColor: "text-yellow-700",
    bgColor: "bg-yellow-50",
    borderColor: "border-yellow-200",
    minPoints: 1500,
    nextTier: null,
    nextAt: null,
    perks: ["15 pts per $1 spent", "Free delivery always", "Exclusive deals + early access"],
  },
};

function getTier(lifetimePoints) {
  if (lifetimePoints >= 1500) return "Gold";
  if (lifetimePoints >= 500) return "Silver";
  return "Bronze";
}

export default function Rewards() {
  const [loyalty, setLoyalty] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const user = await User.me();
      const accounts = await LoyaltyAccount.filter({ customer_id: user.id });
      if (accounts.length > 0) {
        setLoyalty(accounts[0]);
        const txns = await LoyaltyTransaction.filter({ customer_id: user.id });
        setTransactions(txns.sort((a, b) => new Date(b.created_date) - new Date(a.created_date)));
      } else {
        // No loyalty account yet
        setLoyalty({ points_balance: 0, lifetime_points: 0, tier: "Bronze", orders_count: 0 });
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-4xl animate-spin">⭐</div>
      </div>
    );
  }

  const tier = getTier(loyalty?.lifetime_points || 0);
  const tierInfo = TIERS[tier];
  const nextTierInfo = tierInfo.nextTier ? TIERS[tierInfo.nextTier] : null;
  const progressToNext = nextTierInfo
    ? Math.min(100, ((loyalty.lifetime_points - tierInfo.minPoints) / (tierInfo.nextAt - tierInfo.minPoints)) * 100)
    : 100;
  const pointsToNext = nextTierInfo ? Math.max(0, tierInfo.nextAt - (loyalty?.lifetime_points || 0)) : 0;

  const formatDate = (d) => d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Hero Header */}
      <div className={`bg-gradient-to-br ${tierInfo.color} text-white px-4 pt-10 pb-16`}>
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-xl font-bold">SipRewards</h1>
            <span className="text-3xl">{tierInfo.emoji}</span>
          </div>
          <div className="text-center">
            <p className="text-white/80 text-sm mb-1">{tierInfo.label} Member</p>
            <p className="text-6xl font-black tracking-tight">{loyalty?.points_balance?.toLocaleString() || 0}</p>
            <p className="text-white/80 text-sm mt-1">points available</p>
            <p className="mt-2 text-white/70 text-xs">
              = <span className="font-semibold text-white">${((loyalty?.points_balance || 0) / 100).toFixed(2)}</span> in rewards
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 -mt-8 space-y-4">

        {/* Tier Progress Card */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="font-bold text-gray-900">{tierInfo.emoji} {tier} Tier</p>
              <p className="text-xs text-gray-500">{loyalty?.lifetime_points?.toLocaleString() || 0} lifetime points</p>
            </div>
            {nextTierInfo && (
              <div className="text-right">
                <p className="text-xs text-gray-500">Next: {nextTierInfo.emoji} {tierInfo.nextTier}</p>
                <p className="text-xs font-semibold text-amber-600">{pointsToNext.toLocaleString()} pts away</p>
              </div>
            )}
            {!nextTierInfo && (
              <div className="bg-yellow-100 text-yellow-700 text-xs font-bold px-3 py-1 rounded-full">
                MAX TIER ✨
              </div>
            )}
          </div>
          {nextTierInfo && (
            <div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${tierInfo.color} rounded-full transition-all duration-500`}
                  style={{ width: `${progressToNext}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>{tierInfo.minPoints}</span>
                <span>{tierInfo.nextAt}</span>
              </div>
            </div>
          )}
        </div>

        {/* Tier Perks */}
        <div className={`rounded-2xl border ${tierInfo.borderColor} ${tierInfo.bgColor} p-4`}>
          <p className={`font-bold text-sm mb-3 ${tierInfo.textColor} flex items-center gap-2`}>
            <Zap className="w-4 h-4" /> Your {tier} Perks
          </p>
          <div className="space-y-2">
            {tierInfo.perks.map((perk, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-gray-700">
                <span className="text-green-500 font-bold">✓</span>
                {perk}
              </div>
            ))}
          </div>
        </div>

        {/* How to Earn */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-600" /> How to Earn Points
          </p>
          <div className="space-y-3">
            {[
              { emoji: "🛒", label: "Place an order", pts: "10 pts per $1" },
              { emoji: "🎂", label: "Birthday bonus", pts: "2x points that day" },
              { emoji: "👥", label: "Refer a friend", pts: "+250 pts" },
              { emoji: "⭐", label: "Leave a review", pts: "+50 pts" },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{item.emoji}</span>
                  <span className="text-sm text-gray-700">{item.label}</span>
                </div>
                <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-1 rounded-full">{item.pts}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Redeem Banner */}
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl p-4 text-white">
          <div className="flex items-center gap-3">
            <Gift className="w-8 h-8 flex-shrink-0" />
            <div>
              <p className="font-bold">Redeem Your Points</p>
              <p className="text-amber-100 text-sm">100 points = $1 off your next order. Apply at checkout!</p>
            </div>
          </div>
          <Link to="/cart" className="mt-3 block text-center bg-white/20 hover:bg-white/30 text-white font-semibold py-2 rounded-xl text-sm transition-colors">
            Go to Cart →
          </Link>
        </div>

        {/* Transaction History */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b">
            <p className="font-bold text-gray-900">Points History</p>
          </div>
          {transactions.length === 0 ? (
            <div className="text-center py-10">
              <Star className="w-10 h-10 text-gray-200 mx-auto mb-2" />
              <p className="text-gray-500 text-sm">No transactions yet</p>
              <p className="text-gray-400 text-xs mt-1">Place your first order to earn points!</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {transactions.slice(0, 20).map(txn => (
                <div key={txn.id} className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${txn.type === "earn" ? "bg-green-100" : "bg-orange-100"}`}>
                      {txn.type === "earn"
                        ? <ArrowUpRight className="w-4 h-4 text-green-600" />
                        : <ArrowDownLeft className="w-4 h-4 text-orange-600" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{txn.description}</p>
                      <p className="text-xs text-gray-400">{formatDate(txn.created_date)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold text-sm ${txn.type === "earn" ? "text-green-600" : "text-orange-600"}`}>
                      {txn.type === "earn" ? "+" : "-"}{txn.points} pts
                    </p>
                    <p className="text-xs text-gray-400">Balance: {txn.balance_after}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tier Comparison */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="font-bold text-gray-900 mb-4">All Tiers</p>
          <div className="space-y-3">
            {Object.entries(TIERS).map(([key, t]) => (
              <div key={key} className={`flex items-center justify-between p-3 rounded-xl ${t.bgColor} border ${t.borderColor} ${tier === key ? "ring-2 ring-amber-400" : ""}`}>
                <div className="flex items-center gap-2">
                  <span className="text-xl">{t.emoji}</span>
                  <div>
                    <p className={`font-semibold text-sm ${t.textColor}`}>{t.label}</p>
                    <p className="text-xs text-gray-500">{t.minPoints}+ lifetime pts</p>
                  </div>
                </div>
                {tier === key && <span className="text-xs bg-amber-600 text-white px-2 py-0.5 rounded-full font-medium">Current</span>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-100 z-40">
        <div className="max-w-4xl mx-auto flex justify-around py-2">
          <Link to="/" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">🏠</span><span className="text-xs font-medium">Home</span>
          </Link>
          <Link to="/orders" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">📦</span><span className="text-xs font-medium">Orders</span>
          </Link>
          <Link to="/rewards" className="flex flex-col items-center gap-0.5 p-2 text-amber-700">
            <span className="text-xl">⭐</span><span className="text-xs font-medium">Rewards</span>
          </Link>
          <Link to="/cart" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">🛒</span><span className="text-xs font-medium">Cart</span>
          </Link>
          <Link to="/account" className="flex flex-col items-center gap-0.5 p-2 text-gray-400 hover:text-amber-700">
            <span className="text-xl">👤</span><span className="text-xs font-medium">Account</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
