import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { useOAuth, useAuth, useSignIn } from '@clerk/clerk-expo';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useWarmUpBrowser } from '../hooks/useWarmUpBrowser';

WebBrowser.maybeCompleteAuthSession();

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Auth'>;

export const AuthScreen = () => {
  useWarmUpBrowser();
  const navigation = useNavigation<NavigationProp>();
  const { startOAuthFlow } = useOAuth({ strategy: 'oauth_google' });
  const { isSignedIn } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const { signIn, setActive } = useSignIn(); 

  // Monitor auth state and auto-navigate when signed in
  useEffect(() => {
    if (isSignedIn) {
      console.log('✅ User is signed in, navigating to DataContract');
      navigation.replace('DataContract');
    }
  }, [isSignedIn, navigation]);

  const handleGoogleSignIn = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // Per Clerk Docs: Create a redirect URL with the scheme from app.json
      // We add a specific path '/oauth-callback' to avoid root-path ambiguity
      const redirectUrl = Linking.createURL('/oauth-callback', { 
        scheme: 'trackeverycent' 
      });
      
      console.log('🔐 Starting Google OAuth flow...');
      console.log('👉 Redirect URL to whitelist:', redirectUrl);
      
      const { createdSessionId, setActive, signIn, signUp } = await startOAuthFlow({
        redirectUrl,
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        console.log('✅ OAuth successful, session created');
      } else {
        // Handle incomplete flows (MFA, missing requirements, etc.)
        if (signIn?.status === 'complete' && signIn.createdSessionId && setActive) {
           await setActive({ session: signIn.createdSessionId });
           console.log('✅ OAuth successful (via signIn), session created');
        } else if (signUp?.status === 'complete' && signUp.createdSessionId && setActive) {
           await setActive({ session: signUp.createdSessionId });
           console.log('✅ OAuth successful (via signUp), session created');
        } else {
          console.log('⚠️ OAuth flow completed but no session created');
          console.log('SignIn Status:', signIn?.status);
          console.log('SignUp Status:', signUp?.status);
          setIsLoading(false);
        }
      }
    } catch (err: any) {
      console.error('❌ OAuth error:', err);
      setIsLoading(false);
    }
  }, [startOAuthFlow]);

  const handleDevBypass = async () => {
    // ✅ Actually sign in with test credentials
    await signIn?.create({
      identifier: "test@example.com",
      password: "TestPassword123!",
    });
    navigation.replace('DataContract');
  };


  return (
    <View style={styles.container}>
      <Text style={styles.logo}>💰</Text>
      <Text style={styles.title}>FinApp</Text>
      <Text style={styles.subtitle}>Track Every Cent</Text>
      
      <TouchableOpacity 
        style={[styles.button, isLoading && styles.buttonDisabled]} 
        onPress={handleGoogleSignIn}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Text style={styles.buttonIcon}>🔐</Text>
            <Text style={styles.buttonText}>Sign in with Google</Text>
          </>
        )}
      </TouchableOpacity>

      {__DEV__ && (
        <TouchableOpacity 
          style={styles.bypassButton} 
          onPress={handleDevBypass}
        >
          <Text style={styles.bypassText}>Continue Without Sign In (Dev Mode)</Text>
        </TouchableOpacity>
      )}

      {__DEV__ && (
        <Text style={styles.infoText}>
          Development Mode - OAuth bypass available
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  logo: {
    fontSize: 80,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    marginBottom: 40,
    color: '#666',
  },
  button: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    paddingHorizontal: 40,
    borderRadius: 25,
    minWidth: 250,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  bypassButton: {
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#007AFF',
    backgroundColor: 'transparent',
  },
  bypassText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '500',
  },
  infoText: {
    marginTop: 20,
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});

