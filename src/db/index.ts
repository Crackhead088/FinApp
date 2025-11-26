import * as SQLite from 'expo-sqlite';
import { Setting } from '../types';

// Global database instance
let database: SQLite.SQLiteDatabase | null = null;

/**
 * Opens and returns the database instance.
 * Uses a singleton pattern to ensure only one connection.
 */
const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (database) {
    return database;
  }

  try {
    database = await SQLite.openDatabaseAsync('trackeverycent.db');
    console.log('✅ Database connection established');
    return database;
  } catch (error) {
    console.error('❌ Failed to open database:', error);
    throw new Error(`Database connection failed: ${error}`);
  }
};

/**
 * Initializes the database and creates all required tables.
 * Should be called once on app startup.
 */
export const initDB = async (): Promise<void> => {
  try {
    const db = await getDatabase();
    console.log('📊 Initializing database tables...');
    
    // Create settings table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY NOT NULL,
        sync_enabled BOOLEAN DEFAULT 0,
        last_sync_time TEXT,
        onboarding_completed BOOLEAN DEFAULT 0
      );
    `);
    
    // Create accounts table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL
      );
    `);

    // Create positions table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS positions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_id INTEGER NOT NULL,
        symbol TEXT NOT NULL,
        quantity REAL NOT NULL,
        avg_cost REAL,
        current_price REAL,
        FOREIGN KEY(account_id) REFERENCES accounts(id)
      );
    `);

    // Create transactions table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        amount REAL NOT NULL,
        category TEXT,
        date TEXT NOT NULL,
        notes TEXT
      );
    `);

    // Create deposits table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS deposits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        principal REAL NOT NULL,
        rate REAL NOT NULL,
        start_date TEXT NOT NULL,
        maturity_date TEXT NOT NULL,
        interest_type TEXT DEFAULT 'simple',
        compound_frequency TEXT DEFAULT 'monthly'
      );
    `);
    
    // Create categories table for transaction categorization
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        icon TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    // Create recurring_transactions table for bills and recurring expenses
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS recurring_transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        amount REAL NOT NULL,
        category TEXT NOT NULL,
        notes TEXT,
        frequency TEXT NOT NULL,
        day_of_month INTEGER,
        day_of_week INTEGER,
        start_date TEXT NOT NULL,
        end_date TEXT,
        last_generated TEXT,
        is_active BOOLEAN DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    // Add missing columns if they don't exist (for existing databases)
    try {
      await db.execAsync(`ALTER TABLE deposits ADD COLUMN interest_type TEXT DEFAULT 'simple'`);
      console.log('✅ Added interest_type column to deposits');
    } catch (e) {
      // Column already exists, ignore
    }
    
    try {
      await db.execAsync(`ALTER TABLE deposits ADD COLUMN compound_frequency TEXT DEFAULT 'monthly'`);
      console.log('✅ Added compound_frequency column to deposits');
    } catch (e) {
      // Column already exists, ignore
    }
    
    // Initialize default categories
    const categoriesExist = await db.getAllAsync('SELECT * FROM categories LIMIT 1');
    if (categoriesExist.length === 0) {
      const defaultCategories = [
        { name: 'Food', icon: '🍔' },
        { name: 'Transport', icon: '🚗' },
        { name: 'Shopping', icon: '🛍️' },
        { name: 'Entertainment', icon: '🎬' },
        { name: 'Utilities', icon: '💡' },
        { name: 'Healthcare', icon: '🏥' },
        { name: 'Education', icon: '📚' },
        { name: 'Other', icon: '📦' },
      ];
      
      for (const category of defaultCategories) {
        await db.runAsync(
          'INSERT INTO categories (name, icon) VALUES (?, ?)',
          [category.name, category.icon]
        );
      }
      console.log('✅ Default categories created');
    }
    
    // Initialize default settings if not exists
    const settings = await db.getAllAsync('SELECT * FROM settings');
    if (settings.length === 0) {
      await db.runAsync(
        'INSERT INTO settings (id, sync_enabled, last_sync_time, onboarding_completed) VALUES (1, 0, NULL, 0)'
      );
      console.log('✅ Default settings created');
    } else {
      console.log('✅ Settings already exist');
    }
  
    
    console.log('✅ Database initialization complete');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw new Error(`Database initialization failed: ${error}`);
  }
};

// Type for raw settings from SQLite (integers instead of booleans)
interface RawSetting {
  id: number;
  sync_enabled: number;
  last_sync_time: string | null;
  onboarding_completed: number;
}

/**
 * Retrieves app settings from the database.
 */
export const getSettings = async (): Promise<Setting | null> => {
  try {
    const db = await getDatabase();
    const result = await db.getFirstAsync<RawSetting>('SELECT * FROM settings WHERE id = 1');
    
    if (!result) {
      console.warn('⚠️ No settings found in database');
      return null;
    }
    
    // Convert SQLite integers (0/1) to booleans
    return {
      id: result.id,
      sync_enabled: Boolean(result.sync_enabled),
      last_sync_time: result.last_sync_time,
      onboarding_completed: Boolean(result.onboarding_completed),
    };
  } catch (error) {
    console.error('❌ Error getting settings:', error);
    return null;
  }
};

/**
 * Updates sync settings in the database.
 */
export const updateSyncSettings = async (enabled: boolean): Promise<void> => {
  try {
    const db = await getDatabase();
    await db.runAsync('UPDATE settings SET sync_enabled = ? WHERE id = 1', [enabled ? 1 : 0]);
    console.log(`✅ Sync settings updated: ${enabled ? 'enabled' : 'disabled'}`);
  } catch (error) {
    console.error('❌ Error updating sync settings:', error);
    throw error;
  }
};

/**
 * Marks onboarding as completed.
 */
export const completeOnboarding = async (): Promise<void> => {
  try {
    const db = await getDatabase();
    await db.runAsync('UPDATE settings SET onboarding_completed = 1 WHERE id = 1');
    console.log('✅ Onboarding marked as complete');
  } catch (error) {
    console.error('❌ Error completing onboarding:', error);
    throw error;
  }
};

/**
 * Gets the current currency (always HKD).
 */
export const getCurrency = (): 'HKD' => {
  return 'HKD';
};

/**
 * Checks if cloud sync is enabled.
 */
export const isSyncEnabled = async (): Promise<boolean> => {
  const settings = await getSettings();
  return settings?.sync_enabled || false;
};

// Type for count queries
interface CountResult {
  count: number;
}

/**
 * Gets the total count of accounts.
 */
export const getAccountsCount = async (): Promise<number> => {
  try {
    const db = await getDatabase();
    const result = await db.getFirstAsync<CountResult>('SELECT COUNT(*) as count FROM accounts');
    return result?.count || 0;
  } catch (error) {
    console.error('❌ Error getting accounts count:', error);
    return 0;
  }
};

/**
 * Gets the total count of positions.
 */
export const getPositionsCount = async (): Promise<number> => {
  try {
    const db = await getDatabase();
    const result = await db.getFirstAsync<CountResult>('SELECT COUNT(*) as count FROM positions');
    return result?.count || 0;
  } catch (error) {
    console.error('❌ Error getting positions count:', error);
    return 0;
  }
};

/**
 * Gets the total count of deposits.
 */
export const getDepositsCount = async (): Promise<number> => {
  try {
    const db = await getDatabase();
    const result = await db.getFirstAsync<CountResult>('SELECT COUNT(*) as count FROM deposits');
    return result?.count || 0;
  } catch (error) {
    console.error('❌ Error getting deposits count:', error);
    return 0;
  }
};

// Type for sum queries
interface SumResult {
  total: number | null;
}

/**
 * Calculates total net worth from all sources.
 * Returns the value in the current user's preferred currency (HKD or USD).
 */
export const calculateNetWorth = async (): Promise<number> => {
  try {
    const db = await getDatabase();
    
    // Sum of all positions (quantity * current_price)
    const positionsResult = await db.getFirstAsync<SumResult>(
      'SELECT SUM(quantity * COALESCE(current_price, avg_cost, 0)) as total FROM positions'
    );
    const positionsTotal = positionsResult?.total || 0;
    
    // Sum of all deposits (principal)
    const depositsResult = await db.getFirstAsync<SumResult>(
      'SELECT SUM(principal) as total FROM deposits'
    );
    const depositsTotal = depositsResult?.total || 0;
    
    // Note: Transactions are expenses, so we subtract them
    const transactionsResult = await db.getFirstAsync<SumResult>(
      'SELECT SUM(amount) as total FROM transactions'
    );
    const transactionsTotal = transactionsResult?.total || 0;
    
    // Net worth = positions + deposits - transactions
    // All values are stored in the user's current currency
    return positionsTotal + depositsTotal - transactionsTotal;
  } catch (error) {
    console.error('❌ Error calculating net worth:', error);
    return 0;
  }
};

// Type for category
interface CategoryRow {
  id: number;
  name: string;
  icon: string;
}

/**
 * Gets all categories for transaction categorization
 */
export const getCategories = async (): Promise<Array<{ id: number; name: string; icon: string }>> => {
  try {
    const db = await getDatabase();
    const result = await db.getAllAsync<CategoryRow>('SELECT * FROM categories ORDER BY name ASC');
    return result;
  } catch (error) {
    console.error('❌ Error getting categories:', error);
    return [];
  }
};

/**
 * Adds a new custom category
 */
export const addCategory = async (name: string, icon: string = '📦'): Promise<boolean> => {
  try {
    const db = await getDatabase();
    await db.runAsync('INSERT INTO categories (name, icon) VALUES (?, ?)', [name, icon]);
    console.log(`✅ Category "${name}" added`);
    return true;
  } catch (error) {
    console.error('❌ Error adding category:', error);
    return false;
  }
};

// Types for spending queries
interface SpendingByCategoryRow {
  category: string;
  amount: number;
}

interface MonthlySpendingRow {
  month: string;
  amount: number;
}

/**
 * Gets spending by category
 */
export const getSpendingByCategory = async (): Promise<Array<{ category: string; amount: number }>> => {
  try {
    const db = await getDatabase();
    const result = await db.getAllAsync<SpendingByCategoryRow>(
      'SELECT category, SUM(amount) as amount FROM transactions GROUP BY category ORDER BY amount DESC'
    );
    return result;
  } catch (error) {
    console.error('❌ Error getting spending by category:', error);
    return [];
  }
};

/**
 * Gets monthly spending for the last 6 months
 */
export const getMonthlySpending = async (): Promise<Array<{ month: string; amount: number }>> => {
  try {
    const db = await getDatabase();
    const result = await db.getAllAsync<MonthlySpendingRow>(`
      SELECT 
        strftime('%Y-%m', date) as month,
        SUM(amount) as amount
      FROM transactions
      WHERE date >= date('now', '-6 months')
      GROUP BY strftime('%Y-%m', date)
      ORDER BY month ASC
    `);
    return result;
  } catch (error) {
    console.error('❌ Error getting monthly spending:', error);
    return [];
  }
};

/**
 * Gets net worth over time (last 6 months)
 * Now uses actual tracked snapshots instead of simulated data
 */
export const getNetWorthHistory = async (): Promise<Array<{ month: string; netWorth: number }>> => {
  try {
    const db = await getDatabase();
    
    // Ensure table exists
    await initNetWorthSnapshots();
    
    // Get monthly aggregated data (average per month)
    const result = await db.getAllAsync(`
      SELECT 
        strftime('%Y-%m', date) as month,
        AVG(net_worth) as netWorth
      FROM net_worth_snapshots
      WHERE date >= date('now', '-6 months')
      GROUP BY strftime('%Y-%m', date)
      ORDER BY month ASC
    `) as Array<{ month: string; netWorth: number }>;
    
    // If no historical data, return current net worth
    if (result.length === 0) {
      const currentNetWorth = await calculateNetWorth();
      const today = new Date();
      const currentMonth = today.toISOString().slice(0, 7);
      return [{ month: currentMonth, netWorth: currentNetWorth }];
    }
    
    return result;
  } catch (error) {
    console.error('❌ Error getting net worth history:', error);
    return [];
  }
};

/**
 * Adds a recurring transaction
 */
export const addRecurringTransaction = async (
  amount: number,
  category: string,
  notes: string,
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly',
  dayOfMonth?: number,
  dayOfWeek?: number,
  startDate?: string,
  endDate?: string
): Promise<boolean> => {
  try {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO recurring_transactions 
       (amount, category, notes, frequency, day_of_month, day_of_week, start_date, end_date, last_generated, is_active) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 1)`,
      [amount, category, notes, frequency, dayOfMonth || null, dayOfWeek || null, startDate || new Date().toISOString(), endDate || null]
    );
    console.log('✅ Recurring transaction added');
    return true;
  } catch (error) {
    console.error('❌ Error adding recurring transaction:', error);
    return false;
  }
};

// Type for recurring transaction from DB
interface RecurringTransactionRow {
  id: number;
  amount: number;
  category: string;
  notes: string | null;
  frequency: string;
  day_of_month: number | null;
  day_of_week: number | null;
  start_date: string;
  end_date: string | null;
  last_generated: string | null;
  is_active: number;
  created_at: string;
}

/**
 * Gets all active recurring transactions
 */
export const getRecurringTransactions = async (): Promise<RecurringTransactionRow[]> => {
  try {
    const db = await getDatabase();
    const result = await db.getAllAsync<RecurringTransactionRow>(
      'SELECT * FROM recurring_transactions WHERE is_active = 1 ORDER BY created_at DESC'
    );
    return result;
  } catch (error) {
    console.error('❌ Error getting recurring transactions:', error);
    return [];
  }
};

/**
 * Toggles a recurring transaction active status
 */
export const toggleRecurringTransaction = async (id: number, isActive: boolean): Promise<boolean> => {
  try {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE recurring_transactions SET is_active = ? WHERE id = ?',
      [isActive ? 1 : 0, id]
    );
    return true;
  } catch (error) {
    console.error('❌ Error toggling recurring transaction:', error);
    return false;
  }
};

/**
 * Deletes a recurring transaction
 */
export const deleteRecurringTransaction = async (id: number): Promise<boolean> => {
  try {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM recurring_transactions WHERE id = ?', [id]);
    return true;
  } catch (error) {
    console.error('❌ Error deleting recurring transaction:', error);
    return false;
  }
};

/**
 * Processes recurring transactions and generates new transactions if needed
 */
export const processRecurringTransactions = async (): Promise<number> => {
  try {
    const db = await getDatabase();
    const recurringTxns = await getRecurringTransactions();
    let generated = 0;
    
    const now = new Date();
    
    for (const rtxn of recurringTxns) {
      const startDate = new Date(rtxn.start_date);
      const endDate = rtxn.end_date ? new Date(rtxn.end_date) : null;
      const lastGenerated = rtxn.last_generated ? new Date(rtxn.last_generated) : null;
      
      // Check if end date has passed
      if (endDate && now > endDate) {
        await toggleRecurringTransaction(rtxn.id, false);
        continue;
      }
      
      // Check if we need to generate a transaction
      let shouldGenerate = false;
      
      if (!lastGenerated) {
        // First time - check if start date has passed
        shouldGenerate = now >= startDate;
      } else {
        // Check based on frequency
        switch (rtxn.frequency) {
          case 'daily':
            // Generate if it's a new day
            shouldGenerate = now.toDateString() !== lastGenerated.toDateString();
            break;
            
          case 'weekly':
            // Generate if it's the correct day of week and hasn't been generated this week
            const daysDiff = Math.floor((now.getTime() - lastGenerated.getTime()) / (1000 * 60 * 60 * 24));
            shouldGenerate = daysDiff >= 7 && now.getDay() === rtxn.day_of_week;
            break;
            
          case 'monthly':
            // Generate if it's the correct day of month and a new month
            shouldGenerate = 
              now.getDate() === rtxn.day_of_month &&
              (now.getMonth() !== lastGenerated.getMonth() || now.getFullYear() !== lastGenerated.getFullYear());
            break;
            
          case 'yearly':
            // Generate if it's a new year and the correct date
            shouldGenerate = 
              now.getFullYear() !== lastGenerated.getFullYear() &&
              now.getMonth() === startDate.getMonth() &&
              now.getDate() === startDate.getDate();
            break;
        }
      }
      
      if (shouldGenerate) {
        // Generate the transaction
        await db.runAsync(
          'INSERT INTO transactions (amount, category, date, notes) VALUES (?, ?, ?, ?)',
          [rtxn.amount, rtxn.category, now.toISOString(), `${rtxn.notes} (Recurring)`]
        );
        
        // Update last_generated
        await db.runAsync(
          'UPDATE recurring_transactions SET last_generated = ? WHERE id = ?',
          [now.toISOString(), rtxn.id]
        );
        
        generated++;
        console.log(`✅ Generated recurring transaction: ${rtxn.notes}`);
      }
    }
    
    if (generated > 0) {
      console.log(`✅ Generated ${generated} recurring transactions`);
    }
    
    return generated;
  } catch (error) {
    console.error('❌ Error processing recurring transactions:', error);
    return 0;
  }
};

// ==========================================
// CRUD Operations for Accounts
// ==========================================

/**
 * Deletes an account and all its associated positions
 */
export const deleteAccount = async (accountId: number): Promise<boolean> => {
  try {
    const db = await getDatabase();
    // First delete associated positions
    await db.runAsync('DELETE FROM positions WHERE account_id = ?', [accountId]);
    // Then delete the account
    await db.runAsync('DELETE FROM accounts WHERE id = ?', [accountId]);
    console.log(`✅ Account ${accountId} deleted`);
    return true;
  } catch (error) {
    console.error('❌ Error deleting account:', error);
    return false;
  }
};

/**
 * Updates an account
 */
export const updateAccount = async (accountId: number, name: string, type: string): Promise<boolean> => {
  try {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE accounts SET name = ?, type = ? WHERE id = ?',
      [name, type, accountId]
    );
    console.log(`✅ Account ${accountId} updated`);
    return true;
  } catch (error) {
    console.error('❌ Error updating account:', error);
    return false;
  }
};

// ==========================================
// CRUD Operations for Positions
// ==========================================

/**
 * Deletes a position
 */
export const deletePosition = async (positionId: number): Promise<boolean> => {
  try {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM positions WHERE id = ?', [positionId]);
    console.log(`✅ Position ${positionId} deleted`);
    return true;
  } catch (error) {
    console.error('❌ Error deleting position:', error);
    return false;
  }
};

/**
 * Updates a position
 */
export const updatePosition = async (
  positionId: number,
  symbol: string,
  quantity: number,
  avgCost: number,
  currentPrice: number
): Promise<boolean> => {
  try {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE positions SET symbol = ?, quantity = ?, avg_cost = ?, current_price = ? WHERE id = ?',
      [symbol, quantity, avgCost, currentPrice, positionId]
    );
    console.log(`✅ Position ${positionId} updated`);
    return true;
  } catch (error) {
    console.error('❌ Error updating position:', error);
    return false;
  }
};

// ==========================================
// CRUD Operations for Transactions
// ==========================================

/**
 * Deletes a transaction
 */
export const deleteTransaction = async (transactionId: number): Promise<boolean> => {
  try {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM transactions WHERE id = ?', [transactionId]);
    console.log(`✅ Transaction ${transactionId} deleted`);
    return true;
  } catch (error) {
    console.error('❌ Error deleting transaction:', error);
    return false;
  }
};

/**
 * Updates a transaction
 */
export const updateTransaction = async (
  transactionId: number,
  amount: number,
  category: string,
  date: string,
  notes: string
): Promise<boolean> => {
  try {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE transactions SET amount = ?, category = ?, date = ?, notes = ? WHERE id = ?',
      [amount, category, date, notes, transactionId]
    );
    console.log(`✅ Transaction ${transactionId} updated`);
    return true;
  } catch (error) {
    console.error('❌ Error updating transaction:', error);
    return false;
  }
};

// ==========================================
// CRUD Operations for Deposits
// ==========================================

/**
 * Deletes a deposit
 */
export const deleteDeposit = async (depositId: number): Promise<boolean> => {
  try {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM deposits WHERE id = ?', [depositId]);
    console.log(`✅ Deposit ${depositId} deleted`);
    return true;
  } catch (error) {
    console.error('❌ Error deleting deposit:', error);
    return false;
  }
};

/**
 * Updates a deposit
 */
export const updateDeposit = async (
  depositId: number,
  principal: number,
  rate: number,
  maturityDate: string,
  interestType: string,
  compoundFrequency: string
): Promise<boolean> => {
  try {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE deposits SET principal = ?, rate = ?, maturity_date = ?, interest_type = ?, compound_frequency = ? WHERE id = ?',
      [principal, rate, maturityDate, interestType, compoundFrequency, depositId]
    );
    console.log(`✅ Deposit ${depositId} updated`);
    return true;
  } catch (error) {
    console.error('❌ Error updating deposit:', error);
    return false;
  }
};

// ==========================================
// Net Worth History Tracking
// ==========================================

/**
 * Creates the net worth snapshots table if it doesn't exist
 */
export const initNetWorthSnapshots = async (): Promise<void> => {
  try {
    const db = await getDatabase();
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS net_worth_snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        net_worth REAL NOT NULL,
        positions_value REAL DEFAULT 0,
        deposits_value REAL DEFAULT 0,
        transactions_total REAL DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Net worth snapshots table ready');
  } catch (error) {
    console.error('❌ Error creating net worth snapshots table:', error);
  }
};

/**
 * Saves a net worth snapshot for the current day
 */
export const saveNetWorthSnapshot = async (): Promise<boolean> => {
  try {
    const db = await getDatabase();
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    // Check if we already have a snapshot for today
    const existing = await db.getFirstAsync(
      'SELECT id FROM net_worth_snapshots WHERE date = ?',
      [today]
    );
    
    // Calculate current values
    const positionsResult = await db.getFirstAsync(
      'SELECT SUM(quantity * COALESCE(current_price, avg_cost, 0)) as total FROM positions'
    ) as { total: number | null } | null;
    const positionsValue = positionsResult?.total || 0;
    
    const depositsResult = await db.getFirstAsync(
      'SELECT SUM(principal) as total FROM deposits'
    ) as { total: number | null } | null;
    const depositsValue = depositsResult?.total || 0;
    
    const transactionsResult = await db.getFirstAsync(
      'SELECT SUM(amount) as total FROM transactions'
    ) as { total: number | null } | null;
    const transactionsTotal = transactionsResult?.total || 0;
    
    const netWorth = positionsValue + depositsValue - transactionsTotal;
    
    if (existing) {
      // Update existing snapshot
      await db.runAsync(
        `UPDATE net_worth_snapshots SET 
         net_worth = ?, positions_value = ?, deposits_value = ?, transactions_total = ?
         WHERE date = ?`,
        [netWorth, positionsValue, depositsValue, transactionsTotal, today]
      );
    } else {
      // Insert new snapshot
      await db.runAsync(
        `INSERT INTO net_worth_snapshots (date, net_worth, positions_value, deposits_value, transactions_total)
         VALUES (?, ?, ?, ?, ?)`,
        [today, netWorth, positionsValue, depositsValue, transactionsTotal]
      );
    }
    
    console.log(`✅ Net worth snapshot saved for ${today}: ${netWorth}`);
    return true;
  } catch (error) {
    console.error('❌ Error saving net worth snapshot:', error);
    return false;
  }
};

/**
 * Gets historical net worth data (last N months)
 */
export const getNetWorthSnapshots = async (months: number = 6): Promise<Array<{ date: string; netWorth: number }>> => {
  try {
    const db = await getDatabase();
    
    // Initialize table if needed
    await initNetWorthSnapshots();
    
    // Get monthly snapshots (last entry of each month)
    const result = await db.getAllAsync(`
      SELECT date, net_worth as netWorth
      FROM net_worth_snapshots
      WHERE date >= date('now', '-${months} months')
      ORDER BY date ASC
    `) as Array<{ date: string; netWorth: number }>;
    
    // If we don't have enough data, supplement with current net worth
    if (result.length === 0) {
      const currentNetWorth = await calculateNetWorth();
      const today = new Date().toISOString().split('T')[0];
      return [{ date: today, netWorth: currentNetWorth }];
    }
    
    return result;
  } catch (error) {
    console.error('❌ Error getting net worth snapshots:', error);
    return [];
  }
};

// ==========================================
// Input Validation Helpers
// ==========================================

/**
 * Validates a date string in YYYY-MM-DD format
 */
export const isValidDate = (dateString: string): boolean => {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateString)) return false;
  
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date.getTime());
};

/**
 * Validates a positive number
 */
export const isValidPositiveNumber = (value: string | number): boolean => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return !isNaN(num) && num > 0 && isFinite(num);
};

/**
 * Validates a percentage (0-100)
 */
export const isValidPercentage = (value: string | number): boolean => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return !isNaN(num) && num >= 0 && num <= 100 && isFinite(num);
};

// Export the database getter for direct use in screens
export { getDatabase };
