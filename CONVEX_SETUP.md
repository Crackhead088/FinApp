# 🚀 Convex Cloud Setup Guide

This guide will help you set up Convex cloud backend for FinApp's cloud sync and admin analytics features.

## ✅ What's Already Done

The following has been completed:

### 1. ✅ Convex Package Installed
```bash
✓ npm install convex --legacy-peer-deps
```

### 2. ✅ Backend Structure Created
```
convex/
├── schema.ts          # Database schema (users, portfolios, market_data)
├── sync.ts            # Sync functions (syncPortfolio, getPortfolio)
├── analytics.ts       # Admin analytics (getMarketIntel, getCategoryTrends)
├── tsconfig.json      # TypeScript config
└── _generated/        # Auto-generated API types
```

### 3. ✅ Frontend Integration
- ✅ `src/convex/client.ts` - Convex client wrapper
- ✅ `src/services/syncService.ts` - Sync/restore functions
- ✅ `src/screens/AdminScreen.tsx` - Admin dashboard
- ✅ Admin tab added to navigation (only visible to admin)

### 4. ✅ Privacy Architecture
- PII (email) stored separately from financial data
- Analytics use aggregation only (no individual user data)
- Admin access restricted to `shaharya088@gmail.com`

---

## 🔧 What You Need to Do

### Step 1: Create Convex Account & Deploy

Open a terminal and run:

```bash
cd /Users/arya/FinApp
npx convex dev
```

This will:
1. Open your browser
2. Prompt you to create/login to Convex account
3. Create a new project
4. Deploy your functions
5. Generate a deployment URL

**Important:** Keep the `npx convex dev` terminal running while developing!

### Step 2: Add Deployment URL to .env

After deployment, you'll see a URL like:
```
https://happy-animal-123.convex.cloud
```

Add it to your `.env` file:

```env
# Clerk Authentication
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=your_existing_clerk_key

# Convex Cloud Database
EXPO_PUBLIC_CONVEX_URL=https://happy-animal-123.convex.cloud
```

### Step 3: Configure Clerk Integration in Convex

1. Go to [Convex Dashboard](https://dashboard.convex.dev)
2. Select your project
3. Go to **Settings** → **Authentication**
4. Click **Add Provider** → **Clerk**
5. Get your Clerk Issuer URL:
   - Go to [Clerk Dashboard](https://dashboard.clerk.com)
   - Your project → **API Keys**
   - Copy the **Issuer URL** (looks like: `https://clerk.your-app.com`)
6. Paste it into Convex Clerk settings
7. Save

### Step 4: Restart Expo

```bash
# Stop Expo (Ctrl+C)
# Restart
npx expo start --clear
```

---

## 🧪 Testing the Setup

### Test 1: Cloud Sync (Any User)

1. **Enable Cloud Sync:**
   - Open app → Settings tab
   - Toggle "Cloud Sync & Analytics" ON
   - Should see success message

2. **Generate Mock Data:**
   - Dashboard → Dev Tools → Generate Mock Data
   - This creates test accounts, positions, deposits, transactions

3. **Sync to Cloud:**
   - Settings → Sync Now button
   - Should see "Data synced successfully"

4. **Verify in Convex Dashboard:**
   - Go to Convex Dashboard → Data
   - Check `portfolios` table has your data
   - Check `users` table has your email

### Test 2: Admin Dashboard (Admin Only)

1. **Sign in as Admin:**
   - Use email: `shaharya088@gmail.com`
   - (Must match exactly!)

2. **Open Admin Tab:**
   - Should see 👑 Admin tab in bottom navigation
   - Tap it

3. **View Analytics:**
   - Platform Overview (users, positions, deposits, transactions)
   - Most Held Assets (top 10 aggregated)
   - Account Types distribution
   - Spending Trends by category

4. **Verify Privacy:**
   - Analytics show aggregated data only
   - No individual user emails or names shown
   - Data is anonymous

### Test 3: Restore from Cloud

1. **Clear Local Data:**
   - Settings → Clear All Data
   - Confirm

2. **Restore:**
   - Settings → Restore from Cloud
   - Should reload your portfolio

---

## 📱 User Features

### Cloud Sync & Analytics Toggle

When user enables this in Settings:

**What They Get:**
- ✅ Secure cloud backup of all financial data
- ✅ Sync across multiple devices
- ✅ Auto-restore on new device
- ✅ Contribute to anonymous community trends

**What They Share:**
- Anonymous portfolio composition (no names/emails)
- Asset holdings (aggregated)
- Spending patterns by category (aggregated)
- Account types (aggregated)

**Privacy Guarantee:**
- User email is stored separately from financial data
- Admin analytics NEVER show individual user data
- All analytics are aggregated (SUM, AVG, COUNT)
- User can disable sync anytime (deletes cloud data)

---

## 👑 Admin Features

### Access Control

Admin dashboard is ONLY accessible to:
- Email: `shaharya088@gmail.com`

**Security:**
```typescript
const identity = await ctx.auth.getUserIdentity();
if (!identity || identity.email !== "shaharya088@gmail.com") {
  throw new Error("Unauthorized");
}
```

### Available Analytics

#### 1. Platform Overview
- Total users with cloud sync enabled
- Total positions across all users
- Total deposits
- Total transactions

#### 2. Most Held Assets
- Top 10 assets by quantity
- Shows symbol and total quantity
- Example: "BTC: 105.5 total"

#### 3. Account Types
- Distribution of account types
- Binance, Stocks, Commodities, Cash, etc.

#### 4. Spending Trends
- Top 10 categories by total spending
- Example: "Food: HKD 50,000 total"

**All data is aggregated and anonymous!**

---

## 🔐 Security & Privacy

### Data Separation

```
┌─────────────────┐
│   users table   │  ← Contains PII
│                 │
│ • tokenIdentifier
│ • email         │  ← Your email
│ • createdAt     │
└─────────────────┘
         │
         │ Linked by opaque user_id
         ▼
┌─────────────────┐
│ portfolios table│  ← NO PII
│                 │
│ • userId        │  ← Opaque ID (jd7s8f...)
│ • data (JSON)   │  ← Financial data
│ • lastSyncTime  │
└─────────────────┘
```

### Analytics Queries

**✅ ALLOWED (Aggregated):**
```typescript
// Returns: { "BTC": 105.5, "AAPL": 5000 }
const totals = {};
for (const portfolio of allPortfolios) {
  for (const position of portfolio.positions) {
    totals[position.symbol] += position.quantity;
  }
}
```

**❌ FORBIDDEN (Individual Data):**
```typescript
// NEVER DO THIS
const userHoldings = allPortfolios.map(p => ({
  email: p.user.email,  // Exposes PII!
  positions: p.positions
}));
```

---

## 🐛 Troubleshooting

### Issue: "Convex not configured" error

**Solution:**
1. Check `.env` has `EXPO_PUBLIC_CONVEX_URL`
2. Restart Expo: `npx expo start --clear`
3. Verify URL is correct in Convex dashboard

### Issue: "Unauthorized" error

**Solution:**
1. Check you're signed in with Clerk
2. For admin: Email must be exactly `shaharya088@gmail.com`
3. Verify Clerk integration in Convex dashboard

### Issue: Sync button does nothing

**Solution:**
1. Check `npx convex dev` is running
2. Check network connectivity
3. View Convex logs: `npx convex logs`
4. Check terminal for errors

### Issue: Admin tab not showing

**Solution:**
1. Must be signed in as `shaharya088@gmail.com`
2. Check Clerk user profile in app
3. Try signing out and back in

### Issue: Analytics show "No data available"

**Solution:**
1. No users have enabled cloud sync yet
2. Generate mock data and sync it
3. Check Convex dashboard → `portfolios` table

---

## 💰 Convex Pricing

### Free Tier (Current)
- ✅ 1M function calls/month
- ✅ 1 GB storage
- ✅ Unlimited users
- ✅ Perfect for < 1,000 active users

### Usage Estimates
- **Per User:** ~720 calls/month (sync every hour)
- **Can Support:** ~1,000 active users on free tier
- **Storage:** ~1 KB per user = 1,000 users = 1 MB

**You're covered for a long time! 🎉**

---

## 📚 Next Steps

### Optional Enhancements

1. **Auto-Sync Background Job**
   - Sync every hour when app is active
   - Use `setInterval` in `App.tsx`

2. **Sync Status Indicator**
   - Show last sync time in Settings
   - Show sync in progress spinner

3. **Conflict Resolution**
   - Handle data conflicts between devices
   - Last-write-wins strategy

4. **Market Data Integration**
   - Populate `market_data` table
   - Fetch live prices from Binance/Yahoo
   - Share price cache across users

---

## 📞 Support

If you encounter issues:

1. **Check Convex Logs:**
   ```bash
   npx convex logs
   ```

2. **Check Expo Logs:**
   - Look for errors in terminal
   - Check Metro bundler output

3. **Convex Dashboard:**
   - View function calls
   - Check database contents
   - Monitor performance

4. **Convex Docs:**
   - [docs.convex.dev](https://docs.convex.dev)
   - [Clerk Integration](https://docs.convex.dev/auth/clerk)

---

## ✨ Summary

**Status:** ✅ Ready to Deploy

**What's Working:**
- ✅ All Convex files created
- ✅ Admin screen implemented
- ✅ Sync service ready
- ✅ Privacy architecture enforced

**What You Need:**
1. Run `npx convex dev` (5 minutes)
2. Add URL to `.env`
3. Configure Clerk in Convex
4. Test!

**You're 99% done! Just need to run the deploy command.** 🚀

