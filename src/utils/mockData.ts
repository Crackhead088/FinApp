/**
 * Mock data generator for development and testing
 * Generates realistic financial data for the past year
 */

import { getDatabase, getCurrency } from '../db';

/**
 * Generates mock data for accounts, positions, transactions, and deposits
 * Covers the past 12 months with realistic values
 */
export const generateMockData = async (): Promise<void> => {
  try {
    const db = await getDatabase();
    const currency = await getCurrency();
    console.log(`🧪 Generating mock data in ${currency}...`);

    // Base multiplier for currency (HKD values are ~7.8x USD)
    const multiplier = currency === 'HKD' ? 7.8 : 1;

    // 1. Create Mock Accounts
    const accounts = [
      { name: 'Binance Portfolio', type: 'binance' },
      { name: 'Stocks Trading', type: 'stocks' },
      { name: 'Commodity Holdings', type: 'commodity' },
      { name: 'Cash Reserve', type: 'cash' },
    ];

    const accountIds: number[] = [];
    for (const account of accounts) {
      const result = await db.runAsync(
        'INSERT INTO accounts (name, type) VALUES (?, ?)',
        [account.name, account.type]
      );
      accountIds.push(result.lastInsertRowId);
    }
    console.log(`✅ Created ${accounts.length} accounts`);

    // 2. Create Mock Positions
    const positions = [
      // Binance positions
      { account_id: accountIds[0], symbol: 'BTC', quantity: 0.5, avg_cost: 40000 * multiplier, current_price: 45000 * multiplier },
      { account_id: accountIds[0], symbol: 'ETH', quantity: 5, avg_cost: 2500 * multiplier, current_price: 3000 * multiplier },
      { account_id: accountIds[0], symbol: 'BNB', quantity: 20, avg_cost: 300 * multiplier, current_price: 350 * multiplier },
      
      // Stock positions
      { account_id: accountIds[1], symbol: 'AAPL', quantity: 50, avg_cost: 150 * multiplier, current_price: 180 * multiplier },
      { account_id: accountIds[1], symbol: 'TSLA', quantity: 30, avg_cost: 200 * multiplier, current_price: 250 * multiplier },
      { account_id: accountIds[1], symbol: 'NVDA', quantity: 25, avg_cost: 400 * multiplier, current_price: 500 * multiplier },
      { account_id: accountIds[1], symbol: 'MSFT', quantity: 40, avg_cost: 300 * multiplier, current_price: 380 * multiplier },
      
      // Commodities
      { account_id: accountIds[2], symbol: 'GOLD', quantity: 10, avg_cost: 1800 * multiplier, current_price: 2000 * multiplier },
      { account_id: accountIds[2], symbol: 'SILVER', quantity: 100, avg_cost: 23 * multiplier, current_price: 25 * multiplier },
    ];

    for (const position of positions) {
      await db.runAsync(
        'INSERT INTO positions (account_id, symbol, quantity, avg_cost, current_price) VALUES (?, ?, ?, ?, ?)',
        [position.account_id, position.symbol, position.quantity, position.avg_cost, position.current_price]
      );
    }
    console.log(`✅ Created ${positions.length} positions`);

    // 3. Create Mock Transactions (past 12 months)
    const categories = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Utilities', 'Healthcare', 'Education'];
    const now = new Date();
    let transactionCount = 0;

    for (let month = 0; month < 12; month++) {
      const transactionsPerMonth = Math.floor(Math.random() * 20) + 30; // 30-50 transactions per month
      
      for (let i = 0; i < transactionsPerMonth; i++) {
        const date = new Date(now);
        date.setMonth(date.getMonth() - month);
        date.setDate(Math.floor(Math.random() * 28) + 1);
        
        const category = categories[Math.floor(Math.random() * categories.length)];
        const amount = (Math.random() * 500 + 50) * multiplier; // 50-550 in base currency
        const notes = ['Grocery shopping', 'Lunch', 'Dinner', 'Coffee', 'Gas', 'Movie', 'Books', ''][Math.floor(Math.random() * 8)];
        
        await db.runAsync(
          'INSERT INTO transactions (amount, category, date, notes) VALUES (?, ?, ?, ?)',
          [amount, category, date.toISOString(), notes]
        );
        transactionCount++;
      }
    }
    console.log(`✅ Created ${transactionCount} transactions`);

    // 4. Create Mock Deposits
    const deposits = [
      {
        principal: 10000 * multiplier,
        rate: 4.5,
        start_date: new Date(now.getFullYear(), now.getMonth() - 6, 1).toISOString(),
        maturity_date: new Date(now.getFullYear() + 1, now.getMonth(), 1).toISOString(),
        interest_type: 'simple',
        compound_frequency: 'monthly',
      },
      {
        principal: 25000 * multiplier,
        rate: 5.2,
        start_date: new Date(now.getFullYear(), now.getMonth() - 9, 15).toISOString(),
        maturity_date: new Date(now.getFullYear() + 1, now.getMonth() + 3, 15).toISOString(),
        interest_type: 'compound',
        compound_frequency: 'quarterly',
      },
      {
        principal: 50000 * multiplier,
        rate: 6.0,
        start_date: new Date(now.getFullYear() - 1, now.getMonth(), 1).toISOString(),
        maturity_date: new Date(now.getFullYear() + 2, now.getMonth(), 1).toISOString(),
        interest_type: 'compound',
        compound_frequency: 'semi-annually',
      },
      {
        principal: 15000 * multiplier,
        rate: 3.8,
        start_date: new Date(now.getFullYear(), now.getMonth() - 3, 10).toISOString(),
        maturity_date: new Date(now.getFullYear(), now.getMonth() + 9, 10).toISOString(),
        interest_type: 'simple',
        compound_frequency: 'monthly',
      },
    ];

    for (const deposit of deposits) {
      await db.runAsync(
        'INSERT INTO deposits (principal, rate, start_date, maturity_date, interest_type, compound_frequency) VALUES (?, ?, ?, ?, ?, ?)',
        [deposit.principal, deposit.rate, deposit.start_date, deposit.maturity_date, deposit.interest_type, deposit.compound_frequency]
      );
    }
    console.log(`✅ Created ${deposits.length} deposits`);

    console.log('🎉 Mock data generation complete!');
  } catch (error) {
    console.error('❌ Error generating mock data:', error);
    throw error;
  }
};

/**
 * Clears all data from the database (for testing)
 */
export const clearAllData = async (): Promise<void> => {
  try {
    const db = await getDatabase();
    console.log('🗑️ Clearing all data...');

    await db.runAsync('DELETE FROM positions');
    await db.runAsync('DELETE FROM accounts');
    await db.runAsync('DELETE FROM transactions');
    await db.runAsync('DELETE FROM deposits');

    console.log('✅ All data cleared');
  } catch (error) {
    console.error('❌ Error clearing data:', error);
    throw error;
  }
};

