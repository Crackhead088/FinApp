import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Switch, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { useConvex } from 'convex/react';
import { getSettings, updateSyncSettings, isSyncEnabled } from '../db';
import { clearAllData } from '../utils/mockData';
import { syncToCloud } from '../services/syncService';
import { RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const SettingsScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const { signOut, isSignedIn } = useAuth();
  const { user } = useUser();
  const convex = useConvex();
  
  const [syncEnabled, setSyncEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [])
  );

  const loadSettings = async () => {
    try {
      setIsLoading(true);
      const settings = await getSettings();
      setSyncEnabled(settings?.sync_enabled || false);
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSyncToggle = async (value: boolean) => {
    try {
      await updateSyncSettings(value);
      setSyncEnabled(value);
      
      if (value && isSignedIn) {
        // Trigger initial sync when enabling
        setIsSyncing(true);
        const result = await syncToCloud(convex);
        setIsSyncing(false);
        
        Alert.alert(
          '☁️ Cloud Sync Enabled',
          result.success 
            ? 'Your data has been synced to the cloud!' 
            : `Sync enabled, but initial sync failed: ${result.message}`
        );
      } else if (value && !isSignedIn) {
        Alert.alert(
          '⚠️ Sign In Required',
          'Please sign in to enable cloud sync. Your preference has been saved.'
        );
      } else {
        Alert.alert('🔒 Local Only', 'Your data will remain on this device only');
      }
    } catch (error) {
      console.error('Error updating sync settings:', error);
      Alert.alert('Error', 'Failed to update sync settings');
    }
  };

  const handleManualSync = async () => {
    if (!isSignedIn) {
      Alert.alert('Sign In Required', 'Please sign in to sync your data');
      return;
    }
    
    setIsSyncing(true);
    try {
      const result = await syncToCloud(convex);
      Alert.alert(
        result.success ? '✅ Sync Complete' : '❌ Sync Failed',
        result.message
      );
    } catch (error) {
      Alert.alert('❌ Sync Failed', 'An unexpected error occurred');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out? Your local data will remain on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
              navigation.reset({
                index: 0,
                routes: [{ name: 'Auth' }],
              });
            } catch (error) {
              console.error('Error signing out:', error);
              Alert.alert('Error', 'Failed to sign out');
            }
          },
        },
      ]
    );
  };

  const handleClearData = () => {
    Alert.alert(
      '⚠️ Clear All Data',
      'This will permanently delete all accounts, positions, transactions, and deposits. This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Clear All Data',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearAllData();
              Alert.alert('✅ Success', 'All data has been cleared');
            } catch (error) {
              Alert.alert('❌ Error', 'Failed to clear data');
            }
          },
        },
      ]
    );
  };

  const handleAbout = () => {
    Alert.alert(
      'About FinApp',
      `FinApp - Track Every Cent
      
Version: 1.0.0 (Development)
Currency: HKD Only

A local-first financial tracking app designed for privacy and simplicity.

© 2025 FinApp`,
      [{ text: 'OK' }]
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Settings</Text>
          <Text style={styles.headerSubtitle}>Manage your preferences</Text>
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          {isSignedIn && user ? (
            <View style={styles.accountCard}>
              <View style={styles.avatarContainer}>
                <Text style={styles.avatarText}>
                  {user.primaryEmailAddress?.emailAddress?.charAt(0).toUpperCase() || '?'}
                </Text>
              </View>
              <View style={styles.accountInfo}>
                <Text style={styles.accountName}>
                  {user.firstName || user.primaryEmailAddress?.emailAddress?.split('@')[0] || 'User'}
                </Text>
                <Text style={styles.accountEmail}>
                  {user.primaryEmailAddress?.emailAddress || 'No email'}
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.settingItem}>
              <View>
                <Text style={styles.settingLabel}>Not Signed In</Text>
                <Text style={styles.settingDescription}>Sign in to enable cloud sync</Text>
              </View>
            </View>
          )}
        </View>

        {/* Currency Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Currency</Text>
          <View style={styles.settingItem}>
            <View>
              <Text style={styles.settingLabel}>Default Currency</Text>
              <Text style={styles.settingDescription}>HKD (Hong Kong Dollar)</Text>
            </View>
            <View style={styles.currencyBadge}>
              <Text style={styles.currencyBadgeText}>HKD</Text>
            </View>
          </View>
        </View>

        {/* Sync Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data & Sync</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingLabel}>Cloud Sync</Text>
              <Text style={styles.settingDescription}>
                {syncEnabled
                  ? 'Data synced to cloud'
                  : 'Data stored locally only'}
              </Text>
            </View>
            <Switch
              value={syncEnabled}
              onValueChange={handleSyncToggle}
              trackColor={{ false: '#D1D1D6', true: '#34C759' }}
              thumbColor="#fff"
              disabled={isSyncing}
            />
          </View>

          {syncEnabled && isSignedIn && (
            <TouchableOpacity 
              style={[styles.settingItem, isSyncing && styles.settingItemDisabled]} 
              onPress={handleManualSync}
              disabled={isSyncing}
            >
              <View>
                <Text style={styles.settingLabel}>
                  {isSyncing ? 'Syncing...' : 'Sync Now'}
                </Text>
                <Text style={styles.settingDescription}>
                  Manually sync your data to the cloud
                </Text>
              </View>
              {isSyncing ? (
                <ActivityIndicator size="small" color="#007AFF" />
              ) : (
                <Text style={styles.settingArrow}>↻</Text>
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.settingItem} onPress={handleClearData}>
            <View>
              <Text style={[styles.settingLabel, styles.dangerText]}>Clear All Data</Text>
              <Text style={styles.settingDescription}>
                Permanently delete all financial data
              </Text>
            </View>
            <Text style={styles.settingArrow}>›</Text>
          </TouchableOpacity>
        </View>

        {/* App Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App</Text>
          
          <TouchableOpacity style={styles.settingItem} onPress={handleAbout}>
            <View>
              <Text style={styles.settingLabel}>About FinApp</Text>
              <Text style={styles.settingDescription}>Version & app information</Text>
            </View>
            <Text style={styles.settingArrow}>›</Text>
          </TouchableOpacity>

          {isSignedIn && (
            <TouchableOpacity style={styles.settingItem} onPress={handleSignOut}>
              <View>
                <Text style={[styles.settingLabel, styles.dangerText]}>Sign Out</Text>
                <Text style={styles.settingDescription}>
                  Sign out of your account
                </Text>
              </View>
              <Text style={styles.settingArrow}>›</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Info Section */}
        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>🔒</Text>
          <Text style={styles.infoTitle}>Privacy First</Text>
          <Text style={styles.infoText}>
            All your financial data is stored securely on your device. Cloud sync is
            optional and requires sign-in.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  accountCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  accountEmail: {
    fontSize: 14,
    color: '#666',
  },
  settingItem: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingItemDisabled: {
    opacity: 0.6,
  },
  settingTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#666',
  },
  settingArrow: {
    fontSize: 24,
    color: '#C7C7CC',
  },
  currencyBadge: {
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  currencyBadgeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  dangerText: {
    color: '#FF3B30',
  },
  infoCard: {
    backgroundColor: '#F0F8FF',
    margin: 20,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
    alignItems: 'center',
  },
  infoIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});

