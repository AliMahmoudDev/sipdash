/**
 * Hook for managing PWA push notification subscription.
 */

interface PushNotificationHook {
  isSupported: boolean;
  isSubscribed: boolean;
  subscribe: () => Promise<void>;
  unsubscribe: () => Promise<void>;
  requestPermission: () => Promise<NotificationPermission>;
}

export function usePushNotifications(): PushNotificationHook {
  const isSupported = typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator;

  const isSubscribed = isSupported && Notification.permission === "granted";

  const requestPermission = async (): Promise<NotificationPermission> => {
    if (!isSupported) return "denied";
    return Notification.requestPermission();
  };

  const subscribe = async () => {
    if (!isSupported) return;

    const permission = await requestPermission();
    if (permission !== "granted") return;

    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    });

    // Send subscription to server
    await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(subscription.toJSON()),
    });
  };

  const unsubscribe = async () => {
    if (!isSupported) return;

    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      await subscription.unsubscribe();
      await fetch("/api/push/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
    }
  };

  return { isSupported, isSubscribed, subscribe, unsubscribe, requestPermission };
}
