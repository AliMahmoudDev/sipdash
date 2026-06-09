import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Copy, Share2, Check, Gift, Users, Star } from "lucide-react";
import { User, LoyaltyAccount, Referral as ReferralEntity } from "@/api/entities";
import { Button } from "@/components/ui/button";

export default function Referral() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [referralCode, setReferralCode] = useState("");
  const [referrals, setReferrals] = useState([]);
  const [copied, setCopied] = useState(false);
  const [loyalty, setLoyalty] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const u = await User.me();
      setUser(u);
      // Generate a deterministic code from user id
      const code = "SIP-" + u.id.slice(0, 6).toUpperCase();
      setReferralCode(code);
      const refs = await ReferralEntity.filter({ referrer_id: u.id });
      setReferrals(refs);
      const accounts = await LoyaltyAccount.filter({ customer_id: u.id });
      if (accounts.length > 0) setLoyalty(accounts[0]);
    } catch (e) { console.error(e); }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(referralCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareCode = async () => {
    const shareData = {
      title: "SipDash — Liquor Delivery",
      text: `Use my referral code ${referralCode} on SipDash to get 250 bonus points on your first order! 🥃`,
      url: window.location.origin,
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else copyCode();
    } catch {}
  };

  const completedReferrals = referrals.filter(r => r.status === "completed").length;
  const totalPointsEarned = completedReferrals * 250;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-gradient-to-r from-green-600 to-teal-600 text-white px-4 pt-10 pb-12">
        <div className="max-w-2xl mx-auto">
          <button onClick={() => navigate(-1)} className="text-white/70 hover:text-white mb-4 flex items-center gap-2 text-sm">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="text-center">
            <div className="text-5xl mb-2">🎁</div>
            <h1 className="text-2xl font-black">Refer & Earn</h1>
            <p className="text-green-100 text-sm mt-1">Share SipDash, earn 250 points per friend. They get 250 too!</p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 -mt-6 space-y-4">

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Referrals", value: completedReferrals, emoji: "👥" },
            { label: "Pts Earned", value: totalPointsEarned.toLocaleString(), emoji: "⭐" },
            { label: "Your Balance", value: loyalty?.points_balance?.toLocaleString() || "0", emoji: "💰" },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl p-3 text-center shadow-sm">
              <p className="text-xl">{s.emoji}</p>
              <p className="font-black text-xl text-gray-900 mt-1">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Your Code */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Gift className="w-5 h-5 text-green-600" /> Your Referral Code
          </h3>
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-green-50 border-2 border-dashed border-green-300 rounded-xl p-4 text-center">
              <p className="font-black text-2xl text-green-700 tracking-widest">{referralCode}</p>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={copyCode} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all ${copied ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied!" : "Copy"}
              </button>
              <button onClick={shareCode} className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-green-600 text-white font-semibold text-sm hover:bg-green-700">
                <Share2 className="w-4 h-4" /> Share
              </button>
            </div>
          </div>
        </div>

        {/* How it works */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <h3 className="font-bold text-gray-900 mb-4">How it works</h3>
          <div className="space-y-4">
            {[
              { n: "1", title: "Share your code", desc: "Send your unique referral code to friends", emoji: "📤" },
              { n: "2", title: "Friend signs up", desc: "They create an account and enter your code", emoji: "👤" },
              { n: "3", title: "Both earn 250 pts", desc: "After their first order, you both get 250 points!", emoji: "⭐" },
            ].map(step => (
              <div key={step.n} className="flex items-start gap-3">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center font-black text-green-700 flex-shrink-0">{step.n}</div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{step.emoji} {step.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Referral History */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b">
            <p className="font-bold text-gray-900">Your Referrals</p>
          </div>
          {referrals.length === 0 ? (
            <div className="text-center py-10">
              <Users className="w-10 h-10 text-gray-200 mx-auto mb-2" />
              <p className="text-gray-500 text-sm">No referrals yet</p>
              <p className="text-gray-400 text-xs">Share your code to start earning!</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {referrals.map(r => (
                <div key={r.id} className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">👤</div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Friend #{r.referred_id?.slice(0,6)}</p>
                      <p className={`text-xs font-semibold ${r.status === "completed" ? "text-green-600" : "text-amber-600"}`}>
                        {r.status === "completed" ? "✅ Completed" : "⏳ Pending"}
                      </p>
                    </div>
                  </div>
                  {r.status === "completed" && <p className="text-green-600 font-bold text-sm">+250 pts</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Share options */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "WhatsApp", emoji: "💬", color: "bg-green-500" },
            { label: "Instagram", emoji: "📸", color: "bg-pink-500" },
            { label: "SMS", emoji: "📱", color: "bg-blue-500" },
          ].map(opt => (
            <button key={opt.label} onClick={shareCode} className={`${opt.color} text-white rounded-xl p-3 flex flex-col items-center gap-1 hover:opacity-90 transition-opacity`}>
              <span className="text-2xl">{opt.emoji}</span>
              <span className="text-xs font-semibold">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
