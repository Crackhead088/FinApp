import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useAuth } from '@clerk/clerk-expo';
import { getSettings } from '../db';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Splash'>;

export const SplashScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const { isLoaded, isSignedIn } = useAuth();

  useEffect(() => {
    const checkState = async () => {
       // Simulate splash delay/branding time
      await new Promise(resolve => setTimeout(resolve, 2000));

      try {
        const settings = await getSettings();
        const onboardingCompleted = settings?.onboarding_completed;

        // Dev Mode: Skip auth check, use onboarding status only
        if (onboardingCompleted) {
          console.log('✅ Onboarding completed, going to Main');
          navigation.replace('Main');
        } else {
          console.log('⚠️ Onboarding not completed, going to Auth');
          navigation.replace('Auth');
        }
      } catch (error) {
        console.error('Error checking onboarding status:', error);
        navigation.replace('Auth');
      }
    };

    checkState();
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>💰</Text>
      <Text style={styles.title}>FinApp</Text>
      <Text style={styles.motto}>Track Every Cent</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  logo: {
    fontSize: 80,
    marginBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  motto: {
    fontSize: 18,
    fontStyle: 'italic',
    color: '#666',
  },
});

