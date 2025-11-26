import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Dimensions, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { LineChart } from 'react-native-chart-kit';
import { 
  getCurrency,
  calculateNetWorth,
  getAccountsCount,
  getPositionsCount,
  getDepositsCount,
  isSyncEnabled,
  getNetWorthHistory,
  saveNetWorthSnapshot
} from '../db';
import { formatCurrency } from '../utils/currency';
import { generateMockData, clearAllData } from '../utils/mockData';

const screenWidth = Dimensions.get('window').width;

type DashboardNavigationProp = BottomTabNavigationProp<any, 'Dashboard'>;

export const DashboardScreen = () => {
  const navigation = useNavigation<DashboardNavigationProp>();
  const currency = 'HKD' as const;
  const [netWorth, setNetWorth] = useState<number>(0);
  const [accountsCount, setAccountsCount] = useState<number>(0);
  const [positionsCount, setPositionsCount] = useState<number>(0);
  const [depositsCount, setDepositsCount] = useState<number>(0);
  const [syncEnabled, setSyncEnabled] = useState<boolean>(false);
  const [netWorthHistory, setNetWorthHistory] = useState<Array<{ month: string; netWorth: number }>>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const loadData = async (showLoader = true) => {
    if (showLoader) setIsLoading(true);
    try {
      // Get net worth (in HKD)
      const netWorthAmount = await calculateNetWorth();
      setNetWorth(netWorthAmount);
      
      // Get counts
      const accounts = await getAccountsCount();
      const positions = await getPositionsCount();
      const deposits = await getDepositsCount();
      
      setAccountsCount(accounts);
      setPositionsCount(positions);
      setDepositsCount(deposits);
      
      // Save snapshot for history tracking
      await saveNetWorthSnapshot();
      
      // Get net worth history
      const history = await getNetWorthHistory();
      setNetWorthHistory(history);
      
      // Check sync status
      const sync = await isSyncEnabled();
      setSyncEnabled(sync);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    loadData(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Reload data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [])
  );



  const handleGenerateMockData = async () => {
    Alert.alert(
      '🧪 Developer Tools',
      'Generate mock data for testing?',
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
              await loadData();
              Alert.alert('✅ Success', 'All data cleared');
            } catch (error) {
              Alert.alert('❌ Error', 'Failed to clear data');
            }
          },
        },
        {
          text: 'Generate Mock Data',
          onPress: async () => {
            try {
              await generateMockData();
              await loadData();
              Alert.alert('✅ Success', 'Mock data generated for the past year!');
            } catch (error) {
              Alert.alert('❌ Error', 'Failed to generate mock data');
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>FinApp</Text>
              <Text style={styles.headerSubtitle}>Track Every Cent</Text>
            </View>
            <View style={styles.currencyBadge}>
              <Text style={styles.currencyText}>HKD</Text>
            </View>
          </View>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Loading dashboard...</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>FinApp</Text>
            <Text style={styles.headerSubtitle}>Track Every Cent</Text>
          </View>
          <View style={styles.currencyBadge}>
            <Text style={styles.currencyText}>HKD</Text>
          </View>
        </View>

        <ScrollView 
          style={styles.content} 
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor="#007AFF"
            />
          }
        >
          {/* Net Worth Card */}
          <View style={styles.netWorthCard}>
            <Text style={styles.netWorthLabel}>Total Net Worth</Text>
            <Text style={styles.netWorthValue}>
              {formatCurrency(netWorth, currency)}
            </Text>
            <Text style={styles.netWorthSubtext}>
              {syncEnabled ? 'Cloud sync enabled' : 'Local data only • No sync'}
            </Text>
          </View>

          {/* Net Worth Trend Graph */}
          {netWorthHistory.length > 0 && (
            <View style={styles.chartSection}>
              <Text style={styles.chartTitle}>Net Worth Trend (6 Months)</Text>
              <LineChart
                data={{
                  labels: netWorthHistory.map(d => d.month.slice(5)), // Get MM from YYYY-MM
                  datasets: [{
                    data: netWorthHistory.map(d => d.netWorth),
                  }],
                }}
                width={screenWidth - 40}
                height={220}
                chartConfig={{
                  backgroundColor: '#ffffff',
                  backgroundGradientFrom: '#ffffff',
                  backgroundGradientTo: '#ffffff',
                  decimalPlaces: 0,
                  color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                  style: {
                    borderRadius: 16,
                  },
                  propsForDots: {
                    r: '6',
                    strokeWidth: '2',
                    stroke: '#007AFF',
                  },
                }}
                bezier
                style={styles.chart}
              />
            </View>
          )}

          {/* Overall Analytics */}
          <View style={styles.analyticsSection}>
            <Text style={styles.analyticsSectionTitle}>Overview</Text>
            <View style={styles.analyticsGrid}>
              <View style={styles.analyticsCard}>
                <Text style={styles.analyticsIcon}>📊</Text>
                <Text style={styles.analyticsValue}>{positionsCount}</Text>
                <Text style={styles.analyticsLabel}>Positions</Text>
              </View>
              <View style={styles.analyticsCard}>
                <Text style={styles.analyticsIcon}>💳</Text>
                <Text style={styles.analyticsValue}>{accountsCount}</Text>
                <Text style={styles.analyticsLabel}>Accounts</Text>
              </View>
              <View style={styles.analyticsCard}>
                <Text style={styles.analyticsIcon}>💰</Text>
                <Text style={styles.analyticsValue}>{depositsCount}</Text>
                <Text style={styles.analyticsLabel}>Deposits</Text>
              </View>
            </View>
          </View>

          {/* Status */}
          <View style={styles.statusCard}>
            <Text style={styles.statusIcon}>🔒</Text>
            <Text style={styles.statusTitle}>Local Vault Mode</Text>
            <Text style={styles.statusText}>
              All your data is stored securely on this device. No cloud backup enabled.
            </Text>
          </View>

          {/* Developer Tools (DEV ONLY) */}
          {__DEV__ && (
            <TouchableOpacity style={styles.devButton} onPress={handleGenerateMockData}>
              <Text style={styles.devButtonIcon}>🧪</Text>
              <Text style={styles.devButtonText}>Developer Tools (Mock Data)</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  container: {
    flex: 1,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  currencyBadge: {
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  currencyText: {
    color: '#666',
    fontWeight: '600',
    fontSize: 14,
  },
  content: {
    flex: 1,
  },
  netWorthCard: {
    backgroundColor: '#007AFF',
    margin: 20,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  netWorthLabel: {
    color: '#fff',
    fontSize: 16,
    opacity: 0.9,
  },
  netWorthValue: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
    marginTop: 8,
  },
  netWorthSubtext: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.8,
    marginTop: 8,
  },
  chartSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    color: '#000',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  analyticsSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  analyticsSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    color: '#000',
  },
  analyticsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  analyticsCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  analyticsIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  analyticsValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  analyticsLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
  statusCard: {
    backgroundColor: '#F0F8FF',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
    alignItems: 'center',
  },
  statusIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 4,
  },
  statusText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  devButton: {
    backgroundColor: '#FF9500',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: '#FF6B00',
  },
  devButtonIcon: {
    fontSize: 20,
  },
  devButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

