/**
 * Convex Client for React Native
 * 
 * NOTE: The main Convex client is now initialized in App.tsx using ConvexProviderWithClerk.
 * This file provides helper utilities for checking Convex configuration.
 * 
 * For direct Convex access, use the `useConvex()` hook from 'convex/react' in components.
 */

export const isConvexConfigured = (): boolean => {
  return !!process.env.EXPO_PUBLIC_CONVEX_URL;
};

export const getConvexUrl = (): string | null => {
  return process.env.EXPO_PUBLIC_CONVEX_URL || null;
};

