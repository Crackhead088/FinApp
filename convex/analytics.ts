import { query } from "./_generated/server";

/**
 * Admin Analytics Dashboard - "God Mode"
 * 
 * STRICT ACCESS CONTROL: Only accessible by shaharya088@gmail.com
 * PRIVACY: Uses aggregation only - never returns individual user data
 * 
 * Returns anonymous market intelligence:
 * - Most held assets across all users
 * - Total quantities per symbol
 * - Average portfolio metrics
 */
export const getMarketIntel = query({
  args: {},
  handler: async (ctx) => {
    // 1. STRICT ACCESS CONTROL
    const identity = await ctx.auth.getUserIdentity();
    
    if (!identity || identity.email !== "shaharya088@gmail.com") {
      throw new Error("Unauthorized: Admin access only");
    }

    // 2. FETCH ALL PORTFOLIOS (but never return them)
    const allPortfolios = await ctx.db.query("portfolios").collect();

    // 3. ANONYMOUS AGGREGATION (The Privacy Layer)
    const assetHoldings: Record<string, number> = {};
    const accountTypes: Record<string, number> = {};
    let totalUsers = 0;
    let totalPositions = 0;
    let totalDeposits = 0;
    let totalTransactions = 0;

    for (const portfolio of allPortfolios) {
      totalUsers++;

      // Aggregate positions
      for (const position of portfolio.data.positions) {
        if (!assetHoldings[position.symbol]) {
          assetHoldings[position.symbol] = 0;
        }
        assetHoldings[position.symbol] += position.quantity;
        totalPositions++;
      }

      // Aggregate account types
      for (const account of portfolio.data.accounts) {
        if (!accountTypes[account.type]) {
          accountTypes[account.type] = 0;
        }
        accountTypes[account.type]++;
      }

      // Count deposits and transactions
      totalDeposits += portfolio.data.deposits.length;
      totalTransactions += portfolio.data.transactions.length;
    }

    // 4. RETURN ONLY AGGREGATED DATA
    return {
      summary: {
        totalUsers,
        totalPositions,
        totalDeposits,
        totalTransactions,
      },
      assetHoldings: Object.entries(assetHoldings)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10) // Top 10 assets
        .map(([symbol, quantity]) => ({ symbol, quantity })),
      accountTypes: Object.entries(accountTypes)
        .map(([type, count]) => ({ type, count })),
    };
  },
});

/**
 * Get aggregated category spending trends
 * Shows which categories users spend most on (anonymous)
 */
export const getCategoryTrends = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    
    if (!identity || identity.email !== "shaharya088@gmail.com") {
      throw new Error("Unauthorized: Admin access only");
    }

    const allPortfolios = await ctx.db.query("portfolios").collect();
    const categorySpending: Record<string, number> = {};

    for (const portfolio of allPortfolios) {
      for (const transaction of portfolio.data.transactions) {
        if (!categorySpending[transaction.category]) {
          categorySpending[transaction.category] = 0;
        }
        categorySpending[transaction.category] += transaction.amount;
      }
    }

    return Object.entries(categorySpending)
      .sort(([, a], [, b]) => b - a)
      .map(([category, totalSpent]) => ({ category, totalSpent }));
  },
});

