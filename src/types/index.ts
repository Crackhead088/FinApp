/**
 * Type definitions for the FinApp
 */

// Settings
export interface Setting {
  id: number;
  sync_enabled: boolean;
  last_sync_time: string | null;
  onboarding_completed: boolean;
}

// Navigation
export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined;
  DataContract: undefined;
  Main: undefined;
};

// Database Entities
export interface Account {
  id: number;
  name: string;
  type: AccountType;
}

export type AccountType = 'binance' | 'stocks' | 'cash' | 'commodity' | 'deposit';

export interface Position {
  id: number;
  account_id: number;
  symbol: string;
  quantity: number;
  avg_cost: number | null;
  current_price: number | null;
}

export interface PositionWithAccount extends Position {
  account_name: string;
  account_type: string;
}

export interface Transaction {
  id: number;
  amount: number;
  category: string;
  date: string;
  notes: string | null;
}

export interface Deposit {
  id: number;
  principal: number;
  rate: number;
  start_date: string;
  maturity_date: string;
  interest_type: InterestType;
  compound_frequency: CompoundFrequency;
}

export type InterestType = 'simple' | 'compound';
export type CompoundFrequency = 'monthly' | 'quarterly' | 'semi-annually' | 'annually';

export interface Category {
  id: number;
  name: string;
  icon: string;
}

export interface RecurringTransaction {
  id: number;
  amount: number;
  category: string;
  notes: string | null;
  frequency: RecurringFrequency;
  day_of_month: number | null;
  day_of_week: number | null;
  start_date: string;
  end_date: string | null;
  last_generated: string | null;
  is_active: boolean;
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

// Net Worth History
export interface NetWorthSnapshot {
  id: number;
  date: string;
  net_worth: number;
  positions_value: number;
  deposits_value: number;
  transactions_total: number;
}

// Currency
export type Currency = 'HKD' | 'USD';

// Analytics
export interface SpendingByCategory {
  category: string;
  amount: number;
}

export interface MonthlySpending {
  month: string;
  amount: number;
}
