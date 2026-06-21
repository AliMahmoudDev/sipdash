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
- Real-time order status notifications
- Points earned alerts
- Flash deal announcements
- In-app notification bell with unread badge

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
│   └── components/
│       ├── NotificationBell.jsx # Header notification icon
│       └── Toast.jsx            # In-app toast messages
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
- [ ] Push notifications (PWA)
- [ ] Bundle deals & combo builder
- [ ] Social sharing (share your order)
- [ ] Multi-store cart (order from multiple stores)
- [ ] Dark mode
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
