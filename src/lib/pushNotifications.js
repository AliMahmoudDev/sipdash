// SipDash Push Notification Manager
// Handles SW registration, permission requests, and local notification dispatch.
// Uses the Web Notifications API (works on Chrome, Edge, Safari 16.4+, Firefox).

const SW_PATH = "/sw.js";

// ── Service Worker registration ───────────────────────────────
export async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register(SW_PATH, { scope: "/" });
    console.log("[SipDash SW] Registered:", reg.scope);
    return reg;
  } catch (err) {
    console.warn("[SipDash SW] Registration failed:", err);
    return null;
  }
}

// ── Permission state ──────────────────────────────────────────
export function getPermissionState() {
  if (!("Notification" in window)) return "unsupported";
  return Notification.permission; // "default" | "granted" | "denied"
}

export function isPushSupported() {
  return "Notification" in window && "serviceWorker" in navigator;
}

// ── Request permission ────────────────────────────────────────
export async function requestPushPermission() {
  if (!isPushSupported()) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  const result = await Notification.requestPermission();
  return result;
}

// ── Show a local push notification via SW ────────────────────
export async function showPushNotification({ title, body, icon = "/icon-192.png", url = "/", tag, actions = [] }) {
  const permission = await requestPushPermission();
  if (permission !== "granted") return false;

  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification(title, {
    body,
    icon,
    badge: "/badge-72.png",
    tag: tag || `sipdash-${Date.now()}`,
    data: { url },
    vibrate: [200, 100, 200],
    actions,
  });
  return true;
}

// ── Convenience helpers for each notification type ────────────

export const PushNotifs = {
  orderConfirmed: (storeName) =>
    showPushNotification({
      title: "Order Confirmed! 🎉",
      body: `Your order from ${storeName} is being prepared. Est. 30-45 min.`,
      url: "/orders",
      tag: "order-confirmed",
      actions: [{ action: "track", title: "Track Order" }],
    }),

  orderProcessing: (storeName) =>
    showPushNotification({
      title: "Order being prepared 🍶",
      body: `Your order from ${storeName} is being packed up right now.`,
      url: "/orders",
      tag: "order-processing",
      actions: [{ action: "track", title: "Track Order" }],
    }),

  outForDelivery: (driverName, storeName) =>
    showPushNotification({
      title: "Your order is on the way! 🚗",
      body: `${driverName || "Your driver"} is heading to you from ${storeName}.`,
      url: "/orders",
      tag: "out-for-delivery",
      actions: [{ action: "track", title: "Live Track" }],
    }),

  delivered: (storeName) =>
    showPushNotification({
      title: "Delivered! Enjoy 🥂",
      body: `Your order from ${storeName} has arrived. Cheers!`,
      url: "/orders",
      tag: "delivered",
    }),

  pointsEarned: (points, balance) =>
    showPushNotification({
      title: `+${points} SipRewards points! ⭐`,
      body: `Balance: ${balance?.toLocaleString() || points} pts. Keep ordering to level up!`,
      url: "/rewards",
      tag: "points-earned",
      actions: [{ action: "rewards", title: "View Rewards" }],
    }),

  tierUpgrade: (tier) =>
    showPushNotification({
      title: `🏆 You hit ${tier} tier!`,
      body: `Congrats — you've been upgraded to ${tier} and unlocked new perks!`,
      url: "/rewards",
      tag: "tier-upgrade",
    }),

  flashDeal: (dealTitle, savings) => {
    if (hasOptedOutOfPromo()) return Promise.resolve(false);
    return showPushNotification({
      title: `⚡ Flash Deal: ${dealTitle}`,
      body: `Save ${savings}! Deal expires soon — grab it before it's gone.`,
      url: "/",
      tag: "flash-deal",
      actions: [{ action: "shop", title: "Shop Now" }],
    });
  },

  bundleDeal: (bundleName, savings) =>
    showPushNotification({
      title: `🎁 Bundle deal unlocked!`,
      body: `${bundleName} — you saved $${savings.toFixed(2)} on this order.`,
      url: "/cart",
      tag: "bundle-deal",
    }),

  referralBonus: (points) =>
    showPushNotification({
      title: `🎁 Referral bonus: +${points} pts!`,
      body: "Your friend just placed their first order. Bonus points added!",
      url: "/rewards",
      tag: "referral-bonus",
    }),
};

// ── localStorage flag helpers ─────────────────────────────────
export function hasDismissedPrompt() {
  return localStorage.getItem("sipdash-push-dismissed") === "true";
}

export function dismissPrompt() {
  localStorage.setItem("sipdash-push-dismissed", "true");
}

export function hasEnabledPush() {
  return localStorage.getItem("sipdash-push-enabled") === "true";
}

export function markPushEnabled() {
  localStorage.setItem("sipdash-push-enabled", "true");
}

// ── Promotional push opt-out ──────────────────────────────────
export function hasOptedOutOfPromo() {
  return localStorage.getItem("sipdash-push-promo-optout") === "true";
}

export function setPromoOptOut(value) {
  localStorage.setItem("sipdash-push-promo-optout", value ? "true" : "false");
}

// ── Post-order prompt trigger ─────────────────────────────────
/** Call this after placing a first order to show the push prompt. */
export function triggerPostOrderPrompt() {
  localStorage.setItem("sipdash-push-post-order", "true");
}

export function shouldShowPostOrderPrompt() {
  return localStorage.getItem("sipdash-push-post-order") === "true";
}

export function clearPostOrderPrompt() {
  localStorage.removeItem("sipdash-push-post-order");
}
