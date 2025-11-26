# 🔐 Clerk + Convex Integration Setup

This guide shows you how to integrate Clerk authentication with Convex for secure, authenticated cloud sync.

## ✅ What's Already Done

### 1. ✅ Convex Deployed
- Project: `finapp-30624`
- Dashboard: https://dashboard.convex.dev/d/robust-ptarmigan-475
- URL saved to `.env.local`

### 2. ✅ Code Updated
- `App.tsx` now wraps with `ConvexProviderWithClerk`
- Proper provider hierarchy: `ClerkProvider` → `ConvexProviderWithClerk` → `NavigationContainer`
- Uses Clerk's `useAuth` hook for authentication

### 3. ✅ Required Packages
- ✅ `convex` (includes `/react` and `/react-clerk`)
- ✅ `@clerk/clerk-expo`

---

## 🔧 What You Need to Do

### Step 1: Create JWT Template in Clerk

This is **CRITICAL** for Convex authentication to work.

1. **Go to Clerk Dashboard:**
   - https://dashboard.clerk.com
   - Select your project

2. **Navigate to JWT Templates:**
   - Sidebar → **JWT Templates**
   - Click **+ New template**

3. **Create "Convex" Template:**
   - **Name:** `Convex` (must be exactly this)
   - **Template Type:** Select **Convex** from the dropdown
   - Click **Create**

4. **Copy the Issuer URL:**
   - You'll see a URL like: `https://your-app.clerk.accounts.dev`
   - Or: `https://clerk.your-app.com`
   - **Copy this entire URL**

### Step 2: Configure Clerk in Convex

1. **Go to Convex Dashboard:**
   - https://dashboard.convex.dev/d/robust-ptarmigan-475

2. **Navigate to Settings:**
   - Sidebar → **Settings**
   - Click **Authentication** tab

3. **Add Clerk Provider:**
   - Click **Add Provider**
   - Select **Clerk**

4. **Paste Issuer URL:**
   - Paste the URL from Step 1
   - Should look like: `https://your-app.clerk.accounts.dev`
   - Click **Save**

5. **Verify Configuration:**
   - You should see "Clerk" listed under Authentication Providers
   - Status should be "Active"

### Step 3: Restart Expo

The environment variables are in `.env.local`, so restart to load them:

```bash
# Stop Expo (Ctrl+C in terminal 1)

# Restart with clear cache
npx expo start --clear
```

---

## 🧪 Testing the Integration

### Test 1: Sign In & Check Auth

1. **Open the app**
2. **Sign in with Clerk** (Google OAuth or email)
3. **Check logs** for:
   ```
   ✅ Database initialized successfully
   ```

### Test 2: Admin Tab (Admin Only)

1. **Sign in as:** `shaharya088@gmail.com`
2. **Look for 👑 Admin tab** in bottom navigation
3. **Tap Admin tab**
4. **Should see:**
   - "Admin Analytics" header
   - "God Mode Dashboard" subtitle
   - Refresh button
   - "Loading analytics..." or data

### Test 3: Cloud Sync (Any User)

1. **Go to Settings tab**
2. **Toggle "Cloud Sync & Analytics" ON**
3. **Should see success message**

4. **Generate Mock Data:**
   - Dashboard → Dev Tools → Generate Mock Data

5. **Sync to Cloud:**
   - Settings → Sync Now
   - Should see "Data synced successfully"

6. **Verify in Convex:**
   - Go to Convex Dashboard
   - Click **Data** tab
   - Check `users` table → Should have your email
   - Check `portfolios` table → Should have your data

---

## 🔍 Troubleshooting

### Issue: "Unauthorized" in Admin Tab

**Cause:** Clerk JWT not configured properly

**Solution:**
1. Verify JWT template named exactly "Convex"
2. Check Issuer URL is correct in Convex
3. Sign out and sign back in
4. Check Convex logs: `npx convex logs`

### Issue: Admin Tab Not Showing

**Cause:** Not signed in as admin email

**Solution:**
1. Must sign in with: `shaharya088@gmail.com`
2. Check your Clerk user profile
3. Try signing out and back in

### Issue: "Convex not configured" Error

**Cause:** Environment variable not loaded

**Solution:**
1. Check `.env.local` has `EXPO_PUBLIC_CONVEX_URL`
2. Restart Expo: `npx expo start --clear`
3. Verify URL in code: `console.log(process.env.EXPO_PUBLIC_CONVEX_URL)`

### Issue: Sync Fails Silently

**Cause:** Authentication not working

**Solution:**
1. Check Clerk JWT template exists
2. Verify Issuer URL in Convex
3. Check Convex logs: `npx convex logs`
4. Look for authentication errors

### Issue: "No data available" in Admin

**Cause:** No users have synced yet

**Solution:**
1. Need at least one user to enable cloud sync
2. Generate mock data
3. Enable cloud sync in Settings
4. Click "Sync Now"
5. Refresh Admin dashboard

---

## 📋 Complete Architecture

### Provider Hierarchy (CRITICAL ORDER)

```typescript
<ClerkProvider>               // 1. Clerk auth (outermost)
  <ClerkLoaded>               // 2. Wait for Clerk to load
    <ConvexProviderWithClerk> // 3. Convex with Clerk auth
      <NavigationContainer>   // 4. React Navigation
        <RootNavigator />     // 5. Your app
      </NavigationContainer>
    </ConvexProviderWithClerk>
  </ClerkLoaded>
</ClerkProvider>
```

**Why This Order:**
- Clerk must be outermost (provides auth context)
- Convex wraps inside Clerk (uses Clerk's auth)
- Navigation comes last (uses both Clerk & Convex)

### Authentication Flow

```
1. User signs in with Clerk
   ↓
2. Clerk generates JWT with "Convex" template
   ↓
3. ConvexProviderWithClerk passes JWT to Convex
   ↓
4. Convex validates JWT against Issuer URL
   ↓
5. User identity available in Convex functions
   ↓
6. Admin check: identity.email === "shaharya088@gmail.com"
```

### Data Flow

```
Local SQLite (Device)
      ↓
   User enables Cloud Sync
      ↓
syncService.syncToCloud()
      ↓
Convex Mutation (authenticated)
      ↓
Convex Database (Cloud)
      ↓
Admin Analytics (aggregated, anonymous)
```

---

## 🔐 Security Features

### 1. JWT Template
- Convex-specific JWT claims
- Short-lived tokens (auto-refreshed)
- Validated against Clerk's public keys

### 2. Issuer Validation
- Convex checks JWT issuer matches configured URL
- Prevents token spoofing
- Ensures tokens come from your Clerk instance

### 3. Admin Access Control
```typescript
const identity = await ctx.auth.getUserIdentity();
if (!identity || identity.email !== "shaharya088@gmail.com") {
  throw new Error("Unauthorized");
}
```

### 4. Data Separation
- PII (email) in `users` table
- Financial data in `portfolios` table (linked by opaque ID)
- Analytics never join these tables

### 5. Anonymous Aggregation
- Admin queries use SUM, AVG, COUNT
- No individual user data exposed
- All analytics are aggregated

---

## 📊 Environment Variables

### `.env` (Your main config)
```env
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
```

### `.env.local` (Auto-generated by Convex)
```env
CONVEX_DEPLOYMENT=dev:robust-ptarmigan-475
EXPO_PUBLIC_CONVEX_URL=https://robust-ptarmigan-475.convex.cloud
```

**Note:** `.env.local` is auto-generated when you run `npx convex dev`

---

## ✅ Verification Checklist

After setup, verify everything works:

- [ ] **Clerk Dashboard**
  - [ ] JWT template "Convex" exists
  - [ ] Can see Issuer URL

- [ ] **Convex Dashboard**
  - [ ] Clerk provider added
  - [ ] Issuer URL matches Clerk
  - [ ] Status: Active

- [ ] **App**
  - [ ] Can sign in with Clerk
  - [ ] No console errors
  - [ ] `EXPO_PUBLIC_CONVEX_URL` is set

- [ ] **Admin (as shaharya088@gmail.com)**
  - [ ] 👑 Admin tab visible
  - [ ] Can open Admin dashboard
  - [ ] Can refresh analytics

- [ ] **Cloud Sync (any user)**
  - [ ] Can toggle sync ON
  - [ ] Can generate mock data
  - [ ] Can sync to cloud
  - [ ] Data appears in Convex

- [ ] **Convex Data**
  - [ ] `users` table has entries
  - [ ] `portfolios` table has data
  - [ ] Email matches signed-in user

---

## 🎯 Next Steps

### 1. Test Full Flow
1. Sign in as admin
2. Generate mock data
3. Enable cloud sync
4. Sync data
5. View in Admin dashboard

### 2. Test Regular User
1. Sign in as different user
2. Enable cloud sync
3. Add some data manually
4. Sync to cloud
5. Verify in Convex

### 3. Test Multi-Device
1. Sign in on device 1
2. Add data and sync
3. Sign in on device 2 (same account)
4. Restore from cloud
5. Verify data matches

---

## 📚 Documentation

- **Convex + Clerk:** https://docs.convex.dev/auth/clerk
- **Clerk JWT Templates:** https://clerk.com/docs/request-authentication/jwt-templates
- **Convex Auth:** https://docs.convex.dev/auth/overview

---

## 🚀 Summary

**Current Status:** ✅ Ready to Configure

**What Works:**
- ✅ Convex deployed
- ✅ Code integrated
- ✅ Provider hierarchy correct

**What You Need:**
1. Create JWT template in Clerk (2 minutes)
2. Add Issuer URL to Convex (1 minute)
3. Restart Expo (30 seconds)
4. Test! (5 minutes)

**Total Time:** ~10 minutes

You're almost there! Just follow Steps 1-3 above and you'll be fully operational. 🎉

