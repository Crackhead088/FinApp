# Track Every Cent! 💰

**Motto:** "Track every cent!"

A privacy-first, local-first mobile financial tracking app built with React Native/Expo. Track investments, expenses, deposits, and commodities with optional cloud sync.

---

## 🎯 Project Overview

**Platform:** iOS & Android (React Native/Expo)  
**Architecture:** Local-First (SQLite) with Optional Cloud Sync (Convex)  
**Privacy:** User-controlled data storage with transparent opt-in analytics

---

## 🏗️ Tech Stack

- **Frontend:** React Native (Expo SDK 54) + TypeScript
- **Auth:** Clerk (OAuth with Google)
- **Local DB:** expo-sqlite (Source of Truth)
- **Cloud DB:** Convex (Sync Target - Optional)
- **State Management:** React Query (TanStack Query)
- **Notifications:** expo-notifications (Local scheduling)
- **Navigation:** React Navigation (Native Stack)

---

## 📦 Installation

### Prerequisites
- Node.js 18+
- npm or yarn
- Expo CLI
- iOS Simulator (Mac) or Android Emulator

### Setup

1. **Clone & Install**
   ```bash
   cd FinApp
   npm install
   ```

2. **Configure Environment**
   ```bash
   # Create .env file
   echo "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here" > .env
   ```

3. **Start Development Server**
   ```bash
   npx expo start --clear
   ```

4. **Run on Device/Simulator**
   - Press `i` for iOS Simulator
   - Press `a` for Android Emulator
   - Scan QR code with Expo Go app

---

## 🚪 The "Privacy Gate" (Onboarding Flow)

### 1. Splash Screen
- Logo + Motto display
- Checks authentication & onboarding status
- Routes to appropriate screen

### 2. Authentication
- Clerk OAuth (Google Sign-In)
- Secure token storage via expo-secure-store

### 3. Data Contract Screen (Critical!)
**Headline:** "Choose Your Mode"

#### Option A: Local Vault 🔒 (Default)
- Data stays on device
- No backup
- 100% Private

#### Option B: Cloud Sync + Analytics ☁️
- Secure cloud backup via Convex
- Sync across devices
- Anonymous community trend analysis
- **User explicitly agrees to share anonymized data**

---

## 🗄️ Database Schema

### Local SQLite (On Device)

| Table | Columns | Purpose |
|-------|---------|---------|
| **settings** | `id`, `sync_enabled`, `currency`, `last_sync_time`, `onboarding_completed` | Privacy toggle & app config |
| **accounts** | `id`, `name`, `type` | Investment/cash accounts container |
| **positions** | `id`, `account_id`, `symbol`, `quantity`, `avg_cost`, `current_price` | Holdings data |
| **transactions** | `id`, `amount`, `category`, `date`, `notes` | Spending log |
| **deposits** | `id`, `principal`, `rate`, `start_date`, `maturity_date` | Fixed deposits & interest tracking |

### Convex Cloud Schema (Optional)

| Table | Columns | Notes |
|-------|---------|-------|
| **users** | `tokenIdentifier`, `email` | PII (Personal Identifiable Info) |
| **portfolios** | `user_id`, `data_json` | Anonymous aggregated data |
| **market_data** | `symbol`, `price_usd` | Shared price cache |

---

## 🔐 Privacy & Anonymity Architecture

### Structural Separation
- **PII never stored in Positions/Transactions tables**
- Only opaque `user_id` used for linking
- Email/Name isolated in `users` table

### The Aggregation Layer ("Firewall")
Admin queries **ONLY** fetch aggregated sums:
```typescript
// ✅ GOOD: Anonymous aggregation
SELECT SUM(amount) FROM portfolios GROUP BY symbol
// Result: "Total BTC: 50.5" (no user identity)

// ❌ BAD: Never do this
SELECT user_id, amount FROM portfolios
// Result: Exposes individual holdings
```

### Access Control
Admin "God Mode" dashboard:
- Restricted to `shaharya088@gmail.com`
- Shows community trends only (e.g., "Most held asset: AAPL")
- Never displays individual user data

---

## 🎨 Feature Modules (Planned)

### A. Investment Tracking
- **Binance Integration:** Read-only API key
- **Webull:** Manual entry or CSV import
- **Commodities:** Gold, silver, etc. with live prices

### B. Currency Engine
- HKD ↔ USD conversion
- Updates every 4 hours via open.er-api.com

### C. Deposit Interest Calculator
- Visual maturity progress bar
- Interest accrual tracking
- Maturity notifications

### D. Notifications ("The Nag")
- Local notifications only
- 07:00 → 23:00 (every 4 hours)
- Message: "Track every cent! Any spending?"

---

## 📁 Project Structure

```
FinApp/
├── App.tsx                 # Root component with Clerk + Navigation
├── app.json                # Expo configuration
├── package.json
├── src/
│   ├── components/         # Reusable UI components (TBD)
│   ├── db/
│   │   └── index.ts        # SQLite setup & queries
│   ├── navigation/
│   │   └── RootNavigator.tsx
│   ├── screens/
│   │   ├── SplashScreen.tsx
│   │   ├── AuthScreen.tsx
│   │   ├── DataContractScreen.tsx
│   │   └── MainScreen.tsx  # Placeholder
│   ├── types/
│   │   └── index.ts        # TypeScript interfaces
│   └── utils/
│       └── tokenCache.ts   # Clerk token storage
```

---

## 🐛 Troubleshooting

### ✅ Issue: Missing Dependencies (FIXED)
All required Expo packages have been installed:
- `expo-auth-session` (Clerk OAuth)
- `expo-web-browser` (Clerk OAuth)
- React 19.1.0 (Expo SDK 54 compatible)

### Issue: Clerk "Invalid Publishable Key"
**Solution:**
1. Verify `.env` file exists in root directory
2. Ensure variable is named `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`
3. Restart Expo server: `npx expo start --clear`

**Note:** Dev bypass is enabled for testing UI without valid Clerk keys.

### Issue: App Won't Start
**Solution:**
```bash
# Clean reinstall
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
npx expo start --clear
```

---

## 🚀 Current Status

### ✅ Completed
- [x] Project initialization (Expo + TypeScript)
- [x] SQLite database setup (all tables)
- [x] Navigation stack (Splash → Auth → DataContract → Main)
- [x] Privacy Gate implementation
- [x] Clerk authentication integration
- [x] Onboarding flow logic

### 🔜 Next Steps
1. Main app UI (dashboard, accounts list)
2. Investment tracking features
3. Convex backend setup (only if user opts-in)
4. Currency conversion engine
5. Notification scheduling
6. Admin analytics dashboard

---

## 📝 Environment Variables

Create a `.env` file in the root directory:

```bash
# Clerk Authentication (Required)
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...

# Convex Backend (Optional - only needed for cloud sync)
# EXPO_PUBLIC_CONVEX_URL=https://...
```

---

## 🤝 Contributing

This is a solo project for now. Contributions welcome post-MVP.

---

## 📄 License

Proprietary (for now)

---

## 👤 Developer

**Arya** (shaharya088@gmail.com)  
*Building tools that respect your privacy.*

