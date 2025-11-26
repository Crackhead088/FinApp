import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { ClerkProvider, ClerkLoaded, useAuth } from '@clerk/clerk-expo';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { ConvexReactClient } from 'convex/react';
import { RootNavigator } from './src/navigation/RootNavigator';
import { initDB, processRecurringTransactions, initNetWorthSnapshots, saveNetWorthSnapshot } from './src/db';
import { tokenCache } from './src/utils/tokenCache';
import { StatusBar } from 'expo-status-bar';
import { config, isClerkConfigured, isConvexConfigured } from './src/config';

const publishableKey = config.clerkPublishableKey || 'pk_test_placeholder';
const convexUrl = config.convexUrl;

if (!isClerkConfigured()) {
  console.warn('⚠️ Missing Clerk Publishable Key. Please set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in your .env');
}

if (!isConvexConfigured()) {
  console.warn('⚠️ Missing Convex URL. Please set EXPO_PUBLIC_CONVEX_URL in your .env');
}

// Initialize Convex client
const convex = new ConvexReactClient(convexUrl, {
  unsavedChangesWarning: false,
});

export default function App() {
  useEffect(() => {
    const setupDatabase = async () => {
      try {
        await initDB();
        console.log('✅ Database initialized successfully');
        
        // Initialize net worth tracking
        await initNetWorthSnapshots();
        
        // Process recurring transactions on app start
        const generated = await processRecurringTransactions();
        if (generated > 0) {
          console.log(`✅ Generated ${generated} recurring transactions`);
        }
        
        // Save today's net worth snapshot
        await saveNetWorthSnapshot();
      } catch (e) {
        console.error('❌ Database initialization failed:', e);
      }
    };
    
    setupDatabase();
  }, []);

  return (
    <ClerkProvider tokenCache={tokenCache} publishableKey={publishableKey}>
      <ClerkLoaded>
        <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
          <NavigationContainer>
            <RootNavigator />
      <StatusBar style="auto" />
          </NavigationContainer>
        </ConvexProviderWithClerk>
      </ClerkLoaded>
    </ClerkProvider>
  );
}
