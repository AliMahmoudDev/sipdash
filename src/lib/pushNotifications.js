// SipDash Push Notification Manager
// Handles SW registration, permission requests, and local notification dispatch.
// Uses the Web Notifications API (works on Chrome, Edge, Safari 16.4+, Firefox).

const SW_PATH = "/sw.js";

// ── Notification topic definitions ───────────────────────────
export const TOPICS = {
  ORDER_UPDATES:    { id: "order_updates",    label: "Order Updates",      desc: "Confirmations, tracking, and delivery status",          bypassQuietHours: true  },
  DEALS:            { id: "deals",            label: "Deals & Promos",     desc: "Flash deals, bundle offers, and personalized promos",   bypassQuietHours: false },
  BACK_IN_STOCK:    { id: "back_in_stock",    label: "Back in Stock",      desc: "Get notified when out-of-stock items return",           bypassQuietHours: false },
  REWARDS:          { id: "rewards",          label: "SipRewards",         desc: "Points, tier upgrades, and loyalty perks",              bypassQuietHours: false },
  REORDER:          { id: "reorder",          label: "Reorder Reminders",  desc: "Quick reorder nudges based on your history",           bypassQuietHours: false },
};

export const DEFAULT_TOPIC_PREFS = {
  order_updates: true,
  deals: true,
  back_in_stock: true,
  rewards: true,
  reorder: false,
};

// ── Topic preference helpers ──────────────────────────────────
export function getTopicPreferences() {
  try {
    const stored = localStorage.getItem("sipdash-notif-topics");
    return stored ? { ...DEFAULT_TOPIC_PREFS, ...JSON.parse(stored) } : { ...DEFAULT_TOPIC_PREFS };
  } catch { return { ...DEFAULT_TOPIC_PREFS }; }
}

export function setTopicPreference(topicId, enabled) {
  const prefs = getTopicPreferences();
  prefs[topicId] = enabled;
  localStorage.setItem("sipdash-notif-topics", JSON.stringify(prefs));
}

function isTopicEnabled(topicId) {
  return getTopicPreferences()[topicId] !== false;
}

// ── Quiet hours helpers ───────────────────────────────────────
export const DEFAULT_QUIET_HOURS = { enabled: false, start: "22:00", end: "08:00" };

export function getQuietHours() {
  try {
    const stored = localStorage.getItem("sipdash-quiet-hours");
    return stored ? { ...DEFAULT_QUIET_HOURS, ...JSON.parse(stored) } : { ...DEFAULT_QUIET_HOURS };
  } catch { return { ...DEFAULT_QUIET_HOURS }; }
}

export function setQuietHours(settings) {
  localStorage.setItem("sipdash-quiet-hours", JSON.stringify(settings));
}

export function isQuietHours() {
  const qh = getQuietHours();
  if (!qh.enabled) return false;
  const now = new Date();
  const [sh, sm] = qh.start.split(":").map(Number);
  const [eh, em] = qh.end.split(":").map(Number);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  // Handle overnight range (e.g., 22:00–08:00)
  if (startMins > endMins) {
    return nowMins >= startMins || nowMins < endMins;
  }
  return nowMins >= startMins && nowMins < endMins;
}

// ── Frequency cap helpers ─────────────────────────────────────
// Default: max 3 promo/reorder notifications per 24 hours
const FREQ_CAP_TOPICS = new Set([TOPICS.DEALS.id, TOPICS.REORDER.id, TOPICS.BACK_IN_STOCK.id]);
const FREQ_CAP_MAX = 3;
const FREQ_CAP_WINDOW_MS = 24 * 60 * 60 * 1000;

export function checkFrequencyCap(topicId) {
  if (!FREQ_CAP_TOPICS.has(topicId)) return true; // no cap for order/rewards topics
  try {
    const key = `sipdash-freq-${topicId}`;
    const stored = localStorage.getItem(key);
    const timestamps = stored ? JSON.parse(stored) : [];
    const cutoff = Date.now() - FREQ_CAP_WINDOW_MS;
    const recent = timestamps.filter(t => t > cutoff);
    return recent.length < FREQ_CAP_MAX;
  } catch { return true; }
}

function recordSend(topicId) {
  if (!FREQ_CAP_TOPICS.has(topicId)) return;
  try {
    const key = `sipdash-freq-${topicId}`;
    const stored = localStorage.getItem(key);
    const timestamps = stored ? JSON.parse(stored) : [];
    const cutoff = Date.now() - FREQ_CAP_WINDOW_MS;
    const recent = timestamps.filter(t => t > cutoff);
    recent.push(Date.now());
    localStorage.setItem(key, JSON.stringify(recent));
  } catch {}
}

// ── Guarded notification dispatch ────────────────────────────
async function guardedNotification(topicId, notifOptions) {
  if (!isTopicEnabled(topicId)) return false;
  const topic = Object.values(TOPICS).find(t => t.id === topicId);
  if (!topic?.bypassQuietHours && isQuietHours()) return false;
  if (!checkFrequencyCap(topicId)) return false;
  const result = await showPushNotification(notifOptions);
  if (result) recordSend(topicId);
  return result;
}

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
  // Order lifecycle — always sent regardless of quiet hours
  orderConfirmed: (storeName, orderId) =>
    guardedNotification("order_updates", {
      title: "Order Confirmed! 🎉",
      body: `Your order from ${storeName} is being prepared. Est. 30-45 min.`,
      url: orderId ? `/order/${orderId}` : "/orders",
      tag: "order-confirmed",
      actions: [{ action: "track", title: "Track Order" }],
    }),

  outForDelivery: (driverName, storeName, orderId) =>
    guardedNotification("order_updates", {
      title: "Your order is on the way! 🚗",
      body: `${driverName || "Your driver"} is heading to you from ${storeName}.`,
      url: orderId ? `/order/${orderId}` : "/orders",
      tag: "out-for-delivery",
      actions: [{ action: "track", title: "Live Track" }],
    }),

  delivered: (storeName, orderId) =>
    guardedNotification("order_updates", {
      title: "Delivered! Enjoy 🥂",
      body: `Your order from ${storeName} has arrived. Cheers!`,
      url: orderId ? `/order/${orderId}` : "/orders",
      tag: "delivered",
    }),

  delayAlert: (storeName, newEta, orderId) =>
    guardedNotification("order_updates", {
      title: "Order running a bit late ⏱",
      body: `Your ${storeName} order is delayed. New estimate: ${newEta}.`,
      url: orderId ? `/order/${orderId}` : "/orders",
      tag: "order-delay",
      actions: [{ action: "track", title: "Track Order" }],
    }),

  // Rewards — obey quiet hours, no frequency cap
  pointsEarned: (points, balance) =>
    guardedNotification("rewards", {
      title: `+${points} SipRewards points! ⭐`,
      body: `Balance: ${balance?.toLocaleString() || points} pts. Keep ordering to level up!`,
      url: "/rewards",
      tag: "points-earned",
      actions: [{ action: "rewards", title: "View Rewards" }],
    }),

  tierUpgrade: (tier) =>
    guardedNotification("rewards", {
      title: `🏆 You hit ${tier} tier!`,
      body: `Congrats — you've been upgraded to ${tier} and unlocked new perks!`,
      url: "/rewards",
      tag: "tier-upgrade",
    }),

  loyaltyNudge: (points) =>
    guardedNotification("rewards", {
      title: points ? `You have ${points.toLocaleString()} points waiting! 🥂` : "Your SipRewards points are waiting! 🥂",
      body: "Redeem your SipRewards points on your next order.",
      url: "/rewards",
      tag: "loyalty-nudge",
      actions: [{ action: "order", title: "Order Now" }],
    }),

  referralBonus: (points) =>
    guardedNotification("rewards", {
      title: `🎁 Referral bonus: +${points} pts!`,
      body: "Your friend just placed their first order. Bonus points added!",
      url: "/rewards",
      tag: "referral-bonus",
    }),

  // Deals — obey quiet hours + frequency cap
  flashDeal: (dealTitle, savings) =>
    guardedNotification("deals", {
      title: `⚡ Flash Deal: ${dealTitle}`,
      body: `Save ${savings}! Deal expires soon — grab it before it's gone.`,
      url: "/",
      tag: "flash-deal",
      actions: [{ action: "shop", title: "Shop Now" }],
    }),

  bundleDeal: (bundleName, savings) =>
    guardedNotification("deals", {
      title: `🎁 Bundle deal unlocked!`,
      body: `${bundleName} — you saved $${savings.toFixed(2)} on this order.`,
      url: "/cart",
      tag: "bundle-deal",
    }),

  personalizedPromo: (title, body) =>
    guardedNotification("deals", {
      title,
      body,
      url: "/",
      tag: "personalized-promo",
      actions: [{ action: "shop", title: "Shop Now" }],
    }),

  // Back in stock — obey quiet hours + frequency cap
  backInStock: (productName, storeId) =>
    guardedNotification("back_in_stock", {
      title: `${productName} is back in stock! 🎉`,
      body: "Tap to add it to your cart before it sells out.",
      url: storeId ? `/store/${storeId}` : "/",
      tag: "back-in-stock",
      actions: [{ action: "shop", title: "Add to Cart" }],
    }),

  // Reorder reminder — obey quiet hours + frequency cap
  reorderReminder: (storeName, orderId) =>
    guardedNotification("reorder", {
      title: `Ready to reorder from ${storeName}? 🥃`,
      body: "Your last order is just one tap away.",
      url: orderId ? `/order/${orderId}` : "/orders",
      tag: "reorder-reminder",
      actions: [{ action: "reorder", title: "Reorder Now" }],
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
