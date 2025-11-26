/**
 * Centralized Configuration
 * All environment variables and constants should be accessed through this module
 */

// Environment Variables
export const config = {
  // Clerk Configuration
  clerkPublishableKey: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || '',
  
  // Convex Configuration
  convexUrl: process.env.EXPO_PUBLIC_CONVEX_URL || '',
  
  // Admin Configuration
  adminEmail: process.env.EXPO_PUBLIC_ADMIN_EMAIL || 'shaharya088@gmail.com',
  
  // App Info
  appVersion: '1.0.0',
  appName: 'FinApp',
  
  // Feature Flags
  isDev: __DEV__,
} as const;

// Theme Colors
export const colors = {
  primary: '#007AFF',
  success: '#34C759',
  warning: '#FF9500',
  danger: '#FF3B30',
  
  // Backgrounds
  background: '#F8F9FA',
  card: '#FFFFFF',
  
  // Text
  text: '#000000',
  textSecondary: '#666666',
  textMuted: '#999999',
  
  // Borders
  border: '#E5E5EA',
  borderLight: '#F2F2F7',
} as const;

// Spacing
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

// Currency Configuration
export const currency = {
  default: 'HKD' as const,
  symbol: 'HK$',
  exchangeRate: 7.8, // USD to HKD
} as const;

// Validation helpers
export const isClerkConfigured = (): boolean => {
  return !!config.clerkPublishableKey && config.clerkPublishableKey !== 'pk_test_placeholder';
};

export const isConvexConfigured = (): boolean => {
  return !!config.convexUrl;
};

export const isAdmin = (email: string | undefined | null): boolean => {
  if (!email) return false;
  return email.toLowerCase() === config.adminEmail.toLowerCase();
};

