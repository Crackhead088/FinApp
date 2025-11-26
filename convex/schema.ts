import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Convex Cloud Database Schema
 * 
 * This schema defines the cloud storage structure for FinApp.
 * Only populated when user enables "Cloud Sync & Analytics" in settings.
 * 
 * Privacy Architecture:
 * - users table: Contains PII (email, tokenIdentifier)
 * - portfolios table: Contains anonymous financial data linked by user_id
 * - market_data table: Shared price cache (no user linkage)
 * 
 * Analytics queries MUST use aggregation (SUM, AVG, GROUP BY) 
 * and never fetch individual user portfolios to maintain anonymity.
 */

export default defineSchema({
  // Users table - Contains PII (Protected)
  users: defineTable({
    tokenIdentifier: v.string(),  // Clerk tokenIdentifier
    email: v.string(),             // User email (PII)
    createdAt: v.number(),
  }).index("by_token", ["tokenIdentifier"]),

  // Portfolios table - Anonymous financial data
  portfolios: defineTable({
    userId: v.id("users"),         // Link to user (opaque ID)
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
    lastSyncTime: v.number(),
  }).index("by_user", ["userId"]),

  // Market data - Shared price cache (No PII)
  market_data: defineTable({
    symbol: v.string(),            // e.g., "BTC", "AAPL", "GOLD"
    priceUSD: v.number(),
    priceHKD: v.number(),
    lastUpdated: v.number(),
  }).index("by_symbol", ["symbol"]),
});

