// SipDash Service Worker — Push Notifications + Offline Cache
const CACHE_NAME = "sipdash-v1";
const OFFLINE_URLS = ["/", "/index.html"];

// ── Install ───────────────────────────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(OFFLINE_URLS))
  );
  self.skipWaiting();
});

// ── Activate ──────────────────────────────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// ── Fetch (network-first, cache fallback) ────────────────────
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

// ── Push event ───────────────────────────────────────────────
self.addEventListener("push", (event) => {
  let data = { title: "SipDash", body: "You have a new notification 🥃", icon: "/icon-192.png", badge: "/badge-72.png", url: "/" };
  try { data = { ...data, ...event.data.json() }; } catch {}

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon || "/icon-192.png",
      badge: data.badge || "/badge-72.png",
      tag: data.tag || "sipdash-notif",
      data: { url: data.url || "/" },
      vibrate: [200, 100, 200],
      actions: data.actions || [],
    })
  );
});

// ── Notification click ───────────────────────────────────────
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Resolve URL: action-specific overrides take precedence, then fallback to notification data URL
  const actionUrls = {
    track:   event.notification.data?.url || "/orders",
    reorder: event.notification.data?.url || "/orders",
    rewards: "/rewards",
    order:   "/",
    shop:    "/",
  };
  const url = (event.action && actionUrls[event.action])
    || event.notification.data?.url
    || "/";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      const existing = windowClients.find((c) => c.url.includes(self.location.origin) && "focus" in c);
      if (existing) { existing.focus(); existing.navigate(url); return; }
      clients.openWindow(url);
    })
  );
});

// ── Background sync (retry failed requests) ─────────────────
self.addEventListener("sync", (event) => {
  if (event.tag === "sync-notifications") {
    event.waitUntil(Promise.resolve());
  }
});
