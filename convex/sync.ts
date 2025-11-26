import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Sync user's portfolio data to cloud
 * Called when user has cloud sync enabled
 */
export const syncPortfolio = mutation({
  args: {
    data: v.object({
      accounts: v.array(v.object({
        name: v.string(),
        type: v.string(),
      })),
      positions: v.array(v.object({
        symbol: v.string(),
        quantity: v.number(),
        avgCost: v.number(),
        currentPrice: v.optional(v.number()),
      })),
      deposits: v.array(v.object({
        principal: v.number(),
        rate: v.number(),
        startDate: v.string(),
        maturityDate: v.string(),
        interestType: v.string(),
        compoundFrequency: v.string(),
      })),
      transactions: v.array(v.object({
        amount: v.number(),
        category: v.string(),
        date: v.string(),
        notes: v.optional(v.string()),
      })),
    }),
  },
  handler: async (ctx, args) => {
    // Get authenticated user
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthorized: User must be signed in");
    }

    // Find or create user
    let user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (!user) {
      const userId = await ctx.db.insert("users", {
        tokenIdentifier: identity.tokenIdentifier,
        email: identity.email || "",
        createdAt: Date.now(),
      });
      user = await ctx.db.get(userId);
    }

    if (!user) {
      throw new Error("Failed to create user");
    }

    // Find existing portfolio for this user
    const existingPortfolio = await ctx.db
      .query("portfolios")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();

    const portfolioData = {
      userId: user._id,
      data: args.data,
      lastSyncTime: Date.now(),
    };

    if (existingPortfolio) {
      // Update existing portfolio
      await ctx.db.patch(existingPortfolio._id, portfolioData);
      return { success: true, message: "Portfolio updated" };
    } else {
      // Create new portfolio
      await ctx.db.insert("portfolios", portfolioData);
      return { success: true, message: "Portfolio created" };
    }
  },
});

/**
 * Fetch user's portfolio data from cloud
 * Used for restoring data on new device
 */
export const getPortfolio = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthorized: User must be signed in");
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (!user) {
      return null;
    }

    const portfolio = await ctx.db
      .query("portfolios")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();

    return portfolio ? portfolio.data : null;
  },
});

