# Convex Cloud Setup

This directory contains the Convex backend for FinApp's cloud sync feature.

## Overview

Convex provides:
- **Cloud backup** of user portfolio data
- **Device sync** across multiple devices
- **Anonymous analytics** for the admin dashboard

## Architecture

### Privacy-First Design

```
┌─────────────┐          ┌──────────────────┐
│   Users     │          │   Portfolios     │
│             │          │                  │
│ • email     │──────┐   │ • data (JSON)    │
│ • token     │      └──▶│ • userId         │
│             │          │ • lastSyncTime   │
└─────────────┘          └──────────────────┘
     (PII)                   (Anonymous)
```

**Key Privacy Features:**
- PII (email) stored separately from financial data
- Analytics queries use aggregation only (SUM, AVG, GROUP BY)
- No individual user portfolios exposed in admin dashboard

## Setup Instructions

### 1. Create Convex Account

```bash
npx convex dev
```

This will:
- Open browser to create/login to Convex account
- Create a new project
- Generate deployment URL

### 2. Add to .env

Copy the deployment URL and add to your `.env` file:

```env
EXPO_PUBLIC_CONVEX_URL=https://your-project.convex.cloud
```

### 3. Deploy Functions

```bash
npx convex deploy
```

This uploads:
- `schema.ts` - Database schema
- `sync.ts` - Sync mutations/queries
- `analytics.ts` - Admin analytics (God Mode)

### 4. Configure Clerk Integration

In Convex dashboard:
1. Go to Settings → Authentication
2. Enable Clerk
3. Add your Clerk Issuer URL

## Files

### `schema.ts`
Defines the cloud database structure:
- **users** - PII (email, tokenIdentifier)
- **portfolios** - Anonymous financial data
- **market_data** - Shared price cache

### `sync.ts`
Sync functions:
- `syncPortfolio` - Upload local data to cloud
- `getPortfolio` - Download cloud data to device

### `analytics.ts`
Admin analytics (God Mode):
- `getMarketIntel` - Aggregated asset holdings
- `getCategoryTrends` - Anonymous spending trends

**Access:** Only `shaharya088@gmail.com` can call these functions.

## Usage in App

### Enable Cloud Sync

User toggles "Cloud Sync" in Settings → Data Management

This triggers:
1. `syncToCloud()` - Uploads SQLite data to Convex
2. Periodic background sync (every hour)

### Restore on New Device

When user logs in on new device:
1. Check if cloud data exists
2. Prompt "Restore from cloud?"
3. `restoreFromCloud()` - Downloads data to local SQLite

### Admin Analytics

Hidden button in Settings (visible if email matches):
- Shows aggregated market intelligence
- Asset distribution across all users
- Category spending trends
- **Never shows individual user data**

## Security

### Access Control

```typescript
const identity = await ctx.auth.getUserIdentity();
if (!identity || identity.email !== "shaharya088@gmail.com") {
  throw new Error("Unauthorized");
}
```

### Data Anonymization

Analytics queries **MUST** use aggregation:

```typescript
// ✅ GOOD - Aggregated
const totalBTC = portfolios.reduce((sum, p) => 
  sum + p.positions.filter(pos => pos.symbol === 'BTC')
    .reduce((s, pos) => s + pos.quantity, 0), 0
);

// ❌ BAD - Exposes individual data
const userPortfolios = portfolios.map(p => ({
  email: p.user.email,
  holdings: p.positions
}));
```

## Local Development

```bash
# Start Convex dev server
npx convex dev

# Watch for changes and hot-reload
```

## Production Deployment

```bash
# Deploy to production
npx convex deploy --prod

# View logs
npx convex logs --prod
```

## Troubleshooting

### "Unauthorized" error
- Check Clerk integration is configured
- Verify user is signed in
- Check email matches for admin functions

### Sync not working
- Verify `EXPO_PUBLIC_CONVEX_URL` is set
- Check network connectivity
- View logs in Convex dashboard

### Data not restoring
- Ensure user has synced before on another device
- Check `portfolios` table has data for user
- Verify user is authenticated with same account

## Cost Optimization

Convex free tier includes:
- 1M function calls/month
- 1 GB storage
- Unlimited users

For FinApp:
- Sync once per hour = 720 calls/month per user
- Can support ~1,000 active users on free tier

