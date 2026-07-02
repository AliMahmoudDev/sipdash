import { useState, useEffect } from "react";
import { Bell, BellOff, X, Zap } from "lucide-react";
import {
  isPushSupported,
  getPermissionState,
  requestPushPermission,
  hasDismissedPrompt,
  dismissPrompt,
  hasEnabledPush,
  markPushEnabled,
  shouldShowPostOrderPrompt,
  clearPostOrderPrompt,
} from "@/lib/pushNotifications";

/**
 * Smart push permission prompt.
 * - Only shows if: push is supported, permission is "default", user hasn't dismissed.
 * - Shows immediately when triggered after a first order (post-order flag).
 * - Otherwise slides up from the bottom after a 3s delay (non-intrusive).
 * - Disappears permanently on "Enable" or "Not now".
 */
export default function PushPrompt() {
  const [visible, setVisible] = useState(false);
  const [animateIn, setAnimateIn] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | loading | granted | denied

  useEffect(() => {
    if (!isPushSupported()) return;
    if (getPermissionState() !== "default") return;
    if (hasDismissedPrompt()) return;
    if (hasEnabledPush()) return;

    const show = () => {
      setVisible(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setAnimateIn(true)));
    };

    // Show immediately if triggered after the first order placement
    if (shouldShowPostOrderPrompt()) {
      clearPostOrderPrompt();
      show();
      return;
    }

    // Otherwise delay so it doesn't pop immediately on page load
    const t = setTimeout(show, 3000);
    return () => clearTimeout(t);
  }, []);

  const handleEnable = async () => {
    setStatus("loading");
    const result = await requestPushPermission();
    if (result === "granted") {
      setStatus("granted");
      markPushEnabled();
      setTimeout(handleClose, 1500);
    } else {
      setStatus("denied");
      setTimeout(handleClose, 2000);
    }
  };

  const handleClose = () => {
    setAnimateIn(false);
    dismissPrompt();
    setTimeout(() => setVisible(false), 300);
  };

  if (!visible) return null;

  return (
    <div
      className={`fixed bottom-24 left-4 right-4 z-50 transition-all duration-300 ease-out
        ${animateIn ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"}`}
    >
      <div className="max-w-sm mx-auto bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
        {/* Top accent bar */}
        <div className="h-1 bg-gradient-to-r from-amber-500 to-orange-500" />

        <div className="p-4">
          {status === "granted" ? (
            <div className="flex items-center gap-3 py-1">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                <Bell className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="font-bold text-gray-900 text-sm">Push notifications enabled! 🎉</p>
                <p className="text-xs text-gray-500">You'll get order updates instantly.</p>
              </div>
            </div>
          ) : status === "denied" ? (
            <div className="flex items-center gap-3 py-1">
              <div className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center flex-shrink-0">
                <BellOff className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <p className="font-bold text-gray-800 text-sm">Notifications blocked</p>
                <p className="text-xs text-gray-500">Enable in browser settings to get order updates.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Zap className="w-5 h-5 text-amber-600" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-gray-900 text-sm">Stay in the loop 🔔</p>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                    Get instant updates on your order status, flash deals, and loyalty points — even when the app is closed.
                  </p>
                </div>
                <button onClick={handleClose} className="text-gray-300 hover:text-gray-500 -mt-0.5">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Feature pills */}
              <div className="flex gap-2 mt-3 flex-wrap">
                {["🚗 Order tracking", "⭐ Points alerts", "⚡ Flash deals"].map(label => (
                  <span key={label} className="text-xs bg-amber-50 text-amber-800 font-medium px-2.5 py-1 rounded-full border border-amber-100">
                    {label}
                  </span>
                ))}
              </div>

              <div className="flex gap-2 mt-4">
                <button
                  onClick={handleEnable}
                  disabled={status === "loading"}
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm py-2.5 rounded-xl transition-colors disabled:opacity-60"
                >
                  {status === "loading" ? "Enabling…" : "Enable notifications"}
                </button>
                <button
                  onClick={handleClose}
                  className="px-4 py-2.5 text-gray-500 hover:text-gray-700 font-medium text-sm rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Not now
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
