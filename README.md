# 🥃 SipDash — World #1 Liquor Delivery App

> **Fast. Smart. Legendary.** Get your favorite spirits, wine, and beer delivered in 30–45 minutes. SipDash is the most feature-rich liquor delivery platform ever built.

![SipDash Banner](https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=1200&h=400&fit=crop)

---

## 🚀 Features

### 🛒 Core Delivery Experience
- **Browse & Order** — Browse local liquor stores, filter by category (Spirits, Beer, Wine, Champagne, Cider, RTD, Mixers)
- **Real-time Order Tracking** — Live status updates: Confirmed → Preparing → Out for Delivery → Delivered
- **Driver Info** — See your driver's name and call them directly from the app
- **Age Verification Gate** — Mandatory 21+ confirmation on entry + ID check at door
- **Scheduled Delivery** — Pick a future date/time slot for your order

### ⚡ Flash Deals
- Time-limited deals with **live countdown timers**
- Claim progress bars showing how many are left
- Automatic expiry — deals vanish when time runs out

### 🤖 SipBot AI Assistant
- Chat-based AI drinks assistant
- Recommends drinks based on mood, occasion, budget
- Party planning, gift suggestions, trending picks
- Quick prompt suggestions for instant answers

### 🎉 Party Planner
- Enter guest count + party type (Chill Hangout / House Party / Dinner / Rager)
- Auto-calculates exact quantities: beer cans, wine bottles, spirits, mixers
- Estimated cost breakdown per category
- One-tap "Start Shopping" to fill your cart

### 👑 SipPass Membership
- **$9.99/month** or **$7.99/month (annual)**
- ✅ Free delivery on every order
- ✅ 2× loyalty points on all purchases
- ✅ Early access to flash deals
- ✅ Monthly surprise gift
- ✅ VIP priority customer support

### ⭐ SipRewards Loyalty Program
- Earn **10 points per $1** spent (20 pts with SipPass)
- Three tiers: 🥉 Bronze → 🥈 Silver → 🥇 Gold
- Redeem points as order credit ($0.01/point)
- Full transaction history

### 🎁 Referral System
- Unique referral code per user (`SIP-XXXXXX`)
- **250 bonus points** for referrer + referee on first order
- Share via WhatsApp, Instagram, SMS, or copy link
- Referral history and earnings tracker

### 🔔 Notification Center
- Real-time order status notifications (Confirmed → Preparing → Out for Delivery → Delivered)
- **Push Notifications (PWA)** — works when app is backgrounded or closed (Chrome, Edge, Safari 16.4+)
- Permission prompt shown after first order — non-intrusive, context-aware timing
- Flash deal announcements with user opt-out
- In-app notification bell with unread badge
- Notification settings panel in Account page (enable/disable + promo opt-out)

### ❤️ Wishlist
- Save products for later
- Quick-add to cart from wishlist
- Persisted per user account

### ⚙️ Admin Dashboard
- **Live KPIs:** Revenue, Active Orders, Open Stores, Members
- **Order Management:** Advance order status with one tap, auto-notifies customer
- **Store Control:** Toggle stores open/closed in real time
- **Inventory:** Mark products in/out of stock instantly
- **Loyalty Overview:** Member counts by tier, points balances

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Routing | React Router v6 |
| UI Components | shadcn/ui + Tailwind CSS |
| Icons | Lucide React |
| Backend / DB | Base44 (managed BaaS) |
| Auth | Base44 Auth (built-in) |
| AI Assistant | Base44 Backend Functions |
| Deployment | Base44 Cloud |

---

## 📁 Project Structure

```
sipdash/
├── src/
│   ├── App.jsx                  # Root router
│   ├── pages/
│   │   ├── Home.jsx             # Main feed, flash deals, categories
│   │   ├── StoreDetail.jsx      # Store menu + add to cart
│   │   ├── Cart.jsx             # Cart, checkout, address
│   │   ├── Orders.jsx           # Order history
│   │   ├── OrderTracking.jsx    # Live order tracker
│   │   ├── Rewards.jsx          # SipRewards loyalty dashboard
│   │   ├── Notifications.jsx    # Notification center
│   │   ├── Account.jsx          # Profile + settings
│   │   ├── SipBot.jsx           # AI chat assistant
│   │   ├── PartyPlanner.jsx     # Party quantity calculator
│   │   ├── SipPass.jsx          # Premium membership page
│   │   ├── Referral.jsx         # Referral program
│   │   └── AdminDashboard.jsx   # Operations panel
│   ├── components/
│   │   ├── NotificationBell.jsx # Header notification icon + badge
│   │   └── Toast.jsx            # In-app toast messages
│   └── lib/
│       └── notificationBus.js   # Shared pub/sub event bus
├── entities/                    # Database schemas
│   ├── Store.json
│   ├── Product.json
│   ├── Order.json
│   ├── CartItem.json
│   ├── LoyaltyAccount.json
│   ├── LoyaltyTransaction.json
│   ├── Notification.json
│   ├── FlashDeal.json
│   ├── Wishlist.json
│   ├── Referral.json
│   ├── Review.json
│   └── ScheduledDelivery.json
└── functions/
    └── sipAgent.ts              # AI backend function
```

---

## 🏛️ Architecture

### Notification Bus (`src/lib/notificationBus.js`)

SipDash uses a lightweight **pub/sub event bus** to keep notification state in sync across components without needing a global state manager like Redux or Context.

#### Why it exists

The `NotificationBell` (in the header) and the `Notifications` page are separate, independent React components. Before this pattern, marking notifications as read on the full page had no way to signal the bell to refresh — the badge would stay stale until a full page reload.

#### How it works

```js
import { notificationBus } from "@/lib/notificationBus";

// Subscribe (e.g. in NotificationBell on mount)
const unsubscribe = notificationBus.subscribe(() => {
  reloadNotificationsFromDB();
});

// Emit (e.g. in Notifications.jsx after marking as read)
notificationBus.emit();

// Cleanup on unmount — prevents memory leaks
return () => unsubscribe();
```

#### Data flow

```
User reads notification (Notifications.jsx)
        │
        ▼
notificationBus.emit()
        │
        ▼
NotificationBell.subscribe callback fires
        │
        ▼
loadNotifications() re-fetches from DB
        │
        ▼
unreadCount resets → badge clears instantly ✅
```

#### Design decisions

| Decision | Reason |
|---|---|
| Plain `Set` of listeners | Zero dependencies, tiny footprint (~10 lines) |
| Subscribe returns unsubscribe fn | Mirrors React `useEffect` cleanup pattern exactly |
| Bell also has a 30s poll | Fallback for cross-tab reads and server-pushed updates |
| Bell emits on its own mark-read | Keeps any future bus consumers in sync too |

#### Test coverage

The bus has a dedicated test suite (`17 tests, 0 failures`) covering:
- Core subscribe/emit/unsubscribe lifecycle
- Bell state: init, markAll, markOne, floor-at-zero
- Cross-component sync scenarios
- Memory leak prevention (mount/unmount cycles)
- 30s poll interval setup and teardown


---

## 🗄️ Data Entities

| Entity | Description |
|---|---|
| `Store` | Liquor store profiles, hours, delivery info |
| `Product` | Drinks catalog with categories, ABV, pricing |
| `Order` | Customer orders with full status lifecycle |
| `CartItem` | Active cart items per user |
| `LoyaltyAccount` | Points balance, tier, lifetime stats |
| `LoyaltyTransaction` | Points earn/redeem history |
| `Notification` | In-app alerts and order updates |
| `FlashDeal` | Time-limited deals with countdown + claim limits |
| `Wishlist` | Saved products per user |
| `Referral` | Referral codes, referred users, bonus tracking |
| `Review` | Store and product ratings |
| `ScheduledDelivery` | Future delivery scheduling |

---

## 📱 App Routes

| Route | Page |
|---|---|
| `/` | Home (feed, deals, stores) |
| `/store/:id` | Store menu |
| `/cart` | Shopping cart |
| `/orders` | Order history |
| `/order/:id` | Live order tracking |
| `/rewards` | Loyalty dashboard |
| `/notifications` | Notification center |
| `/account` | User profile |
| `/sipbot` | AI assistant |
| `/party-planner` | Party quantity calculator |
| `/sippass` | Premium membership |
| `/referral` | Referral program |
| `/admin` | Admin operations dashboard |

---

## 🔐 Age Verification

SipDash enforces a **21+ age gate** on every session:
- Modal blocks access until user confirms age
- Stored in `localStorage` for session persistence
- Physical ID verification required at delivery
- Admin can flag `age_verified` on orders

---

## 🔔 Push Notifications (PWA)

SipDash supports browser push notifications via the [Web Notifications API](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API) and a [Service Worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API).

### Architecture overview

```
App load
  └── registerServiceWorker()        → registers /sw.js at scope "/"

First order placed
  └── triggerPostOrderPrompt()       → sets localStorage flag
  └── PushPrompt mounts              → shows custom permission UI immediately

User taps "Enable notifications"
  └── Notification.requestPermission()  → browser permission dialog
  └── markPushEnabled()              → persists consent flag

Order status polling (OrderTracking.jsx, 15 s interval)
  └── status changed? → PushNotifs.*()  → SW showNotification()

Service Worker (sw.js)
  └── "push" event    → shows notification when app is in background / closed
  └── "notificationclick" → focuses/opens the correct page URL
```

### Notification types

| Type | Trigger | Push helper |
|---|---|---|
| Order confirmed | Checkout | `PushNotifs.orderConfirmed(storeName)` |
| Order preparing | Status → Preparing | `PushNotifs.orderProcessing(storeName)` |
| Out for delivery | Status → Out for Delivery | `PushNotifs.outForDelivery(driverName, storeName)` |
| Delivered | Status → Delivered | `PushNotifs.delivered(storeName)` |
| Points earned | After checkout | `PushNotifs.pointsEarned(pts, balance)` |
| Tier upgrade | After checkout | `PushNotifs.tierUpgrade(tier)` |
| Flash deal | Deal activated | `PushNotifs.flashDeal(title, savings)` — respects opt-out |
| Referral bonus | Friend places first order | `PushNotifs.referralBonus(pts)` |

### User preferences

Managed via `src/lib/pushNotifications.js` helpers and persisted in `localStorage`:

| Key | Description |
|---|---|
| `sipdash-push-enabled` | `"true"` once user grants permission |
| `sipdash-push-dismissed` | `"true"` if user tapped "Not now" |
| `sipdash-push-promo-optout` | `"true"` if user opts out of flash deal alerts |
| `sipdash-push-post-order` | Transient flag — cleared after prompt is shown post-order |

Users can manage permissions at any time from the **Account → Notification Settings** panel.

### iOS 16.4+ (Safari) caveats

- The app must be **added to the Home Screen** before Safari will show push permission.
- `vibrate` and `actions` are silently ignored on iOS — the notification still appears.
- Test by going to Safari → Share → "Add to Home Screen", then open from the icon.

### Android Chrome

Works out of the box once the user grants permission. No additional steps needed.

### VAPID server-side push (future enhancement)

The current implementation uses client-side push (the service worker shows notifications while the app is open or the page is polling). To send notifications when the app is **fully closed**, a VAPID-based server-side push is required:

1. Generate a VAPID key pair:
   ```bash
   npx web-push generate-vapid-keys
   ```

2. Set environment variables on your backend:
   ```
   VAPID_PUBLIC_KEY=...
   VAPID_PRIVATE_KEY=...
   VAPID_EMAIL=mailto:support@sipdash.com
   ```

3. Subscribe the browser in the frontend:
   ```js
   const sub = await reg.pushManager.subscribe({
     userVisibleOnly: true,
     applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
   });
   // Save sub to database (PushSubscription entity)
   ```

4. Send from the backend (Node.js example using `web-push`):
   ```js
   const webpush = require("web-push");
   webpush.setVapidDetails("mailto:support@sipdash.com", PUBLIC_KEY, PRIVATE_KEY);
   await webpush.sendNotification(subscription, JSON.stringify({ title, body, url }));
   ```

---

## 🧪 Manual QA Checklist — Push Notifications

### Chrome / Android
- [ ] Visit the app; confirm no notification prompt on load
- [ ] Add an item to cart and complete checkout
- [ ] Confirm push permission prompt appears immediately after order placement
- [ ] Tap **Enable notifications** → browser permission dialog appears
- [ ] Grant permission → prompt dismisses with "Enabled! 🎉" confirmation
- [ ] Navigate to **Account → Notification Settings** → status shows "Enabled"
- [ ] Toggle **Flash Deal Alerts** off → `sipdash-push-promo-optout` = `"true"` in DevTools → Application → Local Storage
- [ ] In AdminDashboard, advance the order to **Preparing** → push notification arrives
- [ ] Advance to **Out for Delivery** → push notification arrives
- [ ] Advance to **Delivered** → push notification arrives
- [ ] With app in background, advance an order → notification appears in OS tray
- [ ] Tap notification → app opens/focuses on the correct order page

### iOS 16.4+ (Safari)
- [ ] Add app to Home Screen via Share → "Add to Home Screen"
- [ ] Launch app from Home Screen icon
- [ ] Place an order → push prompt appears
- [ ] Grant permission
- [ ] Confirm order status notifications display (actions/vibrate are absent — expected)
- [ ] Minimise app, advance order status → notification appears in notification centre

### Settings
- [ ] **Account page** shows Notification Settings card
- [ ] Tap "Enable" when status is "default" → browser dialog fires
- [ ] "Blocked" badge appears when permission is denied
- [ ] "On" badge appears when permission is granted
- [ ] Flash Deal toggle persists across page reloads

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A [Base44](https://base44.com) account

### Local Development

```bash
# Clone the repo
git clone https://github.com/tushar1551/sipdash.git
cd sipdash

# Install dependencies
npm install

# Start dev server
npm run dev
```

### Deployment
This app is deployed and hosted on Base44. Push to `main` to trigger a deployment.

---

## 🛣️ Roadmap

- [ ] Real-time GPS driver tracking map
- [ ] OpenAI GPT-4o powered SipBot
- [x] Push notifications (PWA) — order updates, flash deals, loyalty
- [x] Bundle deals & combo builder
- [ ] Social sharing (share your order)
- [x] Multi-store cart (order from multiple stores)
- [x] Dark mode
- [ ] Native mobile app (React Native)

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/your-feature-name`
3. Commit your changes: `git commit -m 'feat: add your feature'`
4. Push to the branch: `git push origin feature/your-feature-name`
5. Open a Pull Request

---

## 📜 License

MIT License — see [LICENSE](LICENSE) for details.

---

## ⚠️ Disclaimer

SipDash is a platform for legal alcohol delivery. We comply with all local, state, and federal laws regarding alcohol sales and delivery. You must be **21 or older** to use this service. Please drink responsibly.

---

<div align="center">
  <p>Built with ❤️ by the SipDash team</p>
  <p>🥃 Sip smart. Sip fast. SipDash.</p>
</div>
