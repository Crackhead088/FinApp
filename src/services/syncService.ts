import { ConvexReactClient } from 'convex/react';
import { getDatabase } from '../db';
import { api } from '../../convex/_generated/api';

/**
 * Sync Service
 * 
 * Handles synchronization between local SQLite database and Convex cloud.
 * Only active when user has enabled Cloud Sync in settings.
 * 
 * NOTE: These functions require a Convex client to be passed in.
 * Use the `useConvex()` hook in React components to get the client.
 */

export interface SyncData {
  accounts: Array<{ name: string; type: string }>;
  positions: Array<{
    symbol: string;
    quantity: number;
    avgCost: number;
    currentPrice?: number;
    accountName?: string; // Track which account this position belongs to
  }>;
  deposits: Array<{
    principal: number;
    rate: number;
    startDate: string;
    maturityDate: string;
    interestType: string;
    compoundFrequency: string;
  }>;
  transactions: Array<{
    amount: number;
    category: string;
    date: string;
    notes?: string;
  }>;
}

/**
 * Fetch all data from local SQLite and sync to Convex
 * @param convex - Convex client from useConvex() hook
 */
export const syncToCloud = async (convex: ConvexReactClient): Promise<{ success: boolean; message: string }> => {
  try {
    if (!convex) {
      return { success: false, message: 'Convex client not provided' };
    }

    const db = await getDatabase();

    // Fetch all data from SQLite
    const accounts = await db.getAllAsync<{ name: string; type: string }>(
      'SELECT name, type FROM accounts'
    );

    const positions = await db.getAllAsync<{
      symbol: string;
      quantity: number;
      avg_cost: number;
      current_price: number | null;
      account_name: string;
    }>(`
      SELECT p.symbol, p.quantity, p.avg_cost, p.current_price, a.name as account_name
      FROM positions p
      LEFT JOIN accounts a ON p.account_id = a.id
    `);

    const deposits = await db.getAllAsync<{
      principal: number;
      rate: number;
      start_date: string;
      maturity_date: string;
      interest_type: string;
      compound_frequency: string;
    }>('SELECT principal, rate, start_date, maturity_date, interest_type, compound_frequency FROM deposits');

    const transactions = await db.getAllAsync<{
      amount: number;
      category: string;
      date: string;
      notes: string | null;
    }>('SELECT amount, category, date, notes FROM transactions');

    // Transform data for Convex
    const syncData: SyncData = {
      accounts: accounts.map(a => ({ name: a.name, type: a.type })),
      positions: positions.map(p => ({
        symbol: p.symbol,
        quantity: p.quantity,
        avgCost: p.avg_cost,
        currentPrice: p.current_price ?? undefined,
        accountName: p.account_name ?? undefined,
      })),
      deposits: deposits.map(d => ({
        principal: d.principal,
        rate: d.rate,
        startDate: d.start_date,
        maturityDate: d.maturity_date,
        interestType: d.interest_type,
        compoundFrequency: d.compound_frequency,
      })),
      transactions: transactions.map(t => ({
        amount: t.amount,
        category: t.category,
        date: t.date,
        notes: t.notes ?? undefined,
      })),
    };

    // Call Convex mutation
    await convex.mutation(api.sync.syncPortfolio, { data: syncData });

    return { success: true, message: 'Data synced to cloud' };
  } catch (error) {
    console.error('Sync error:', error);
    return { success: false, message: `Sync failed: ${error}` };
  }
};

/**
 * Fetch data from Convex and restore to local SQLite
 * Used when setting up a new device
 * @param convex - Convex client from useConvex() hook
 */
export const restoreFromCloud = async (convex: ConvexReactClient): Promise<{ success: boolean; message: string }> => {
  try {
    if (!convex) {
      return { success: false, message: 'Convex client not provided' };
    }

    // Fetch from Convex
    const cloudData = await convex.query(api.sync.getPortfolio, {});

    if (!cloudData) {
      return { success: false, message: 'No cloud data found' };
    }

    const db = await getDatabase();

    // Clear existing local data
    await db.execAsync('DELETE FROM accounts');
    await db.execAsync('DELETE FROM positions');
    await db.execAsync('DELETE FROM deposits');
    await db.execAsync('DELETE FROM transactions');

    // Restore accounts
    for (const account of cloudData.accounts) {
      await db.runAsync(
        'INSERT INTO accounts (name, type) VALUES (?, ?)',
        [account.name, account.type]
      );
    }

    // Restore positions (properly link to accounts by name)
    const accountsMap = await db.getAllAsync<{ id: number; name: string }>(
      'SELECT id, name FROM accounts'
    );
    
    // Create a lookup map for account names to IDs
    const accountNameToId: Record<string, number> = {};
    for (const acc of accountsMap) {
      accountNameToId[acc.name] = acc.id;
    }

    for (const position of cloudData.positions) {
      // Find the account by name, or use first account as fallback
      let accountId = accountsMap[0]?.id ?? 1;
      
      if (position.accountName && accountNameToId[position.accountName]) {
        accountId = accountNameToId[position.accountName];
      }
      
      await db.runAsync(
        'INSERT INTO positions (account_id, symbol, quantity, avg_cost, current_price) VALUES (?, ?, ?, ?, ?)',
        [accountId, position.symbol, position.quantity, position.avgCost, position.currentPrice ?? null]
      );
    }

    // Restore deposits
    for (const deposit of cloudData.deposits) {
      await db.runAsync(
        'INSERT INTO deposits (principal, rate, start_date, maturity_date, interest_type, compound_frequency) VALUES (?, ?, ?, ?, ?, ?)',
        [deposit.principal, deposit.rate, deposit.startDate, deposit.maturityDate, deposit.interestType, deposit.compoundFrequency]
      );
    }

    // Restore transactions
    for (const transaction of cloudData.transactions) {
      await db.runAsync(
        'INSERT INTO transactions (amount, category, date, notes) VALUES (?, ?, ?, ?)',
        [transaction.amount, transaction.category, transaction.date, transaction.notes ?? null]
      );
    }

    return { success: true, message: 'Data restored from cloud' };
  } catch (error) {
    console.error('Restore error:', error);
    return { success: false, message: `Restore failed: ${error}` };
  }
};

