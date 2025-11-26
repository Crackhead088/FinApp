import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useConvex } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useUser } from '@clerk/clerk-expo';
import { isAdmin as checkIsAdmin } from '../config';

interface MarketIntel {
  summary: {
    totalUsers: number;
    totalPositions: number;
    totalDeposits: number;
    totalTransactions: number;
  };
  assetHoldings: Array<{
    symbol: string;
    quantity: number;
  }>;
  accountTypes: Array<{
    type: string;
    count: number;
  }>;
}

interface CategoryTrend {
  category: string;
  totalSpent: number;
}

export const AdminScreen = () => {
  const { user } = useUser();
  const convex = useConvex();
  const [loading, setLoading] = useState(false);
  const [marketIntel, setMarketIntel] = useState<MarketIntel | null>(null);
  const [categoryTrends, setCategoryTrends] = useState<CategoryTrend[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Check if user is admin
  const isAdmin = checkIsAdmin(user?.primaryEmailAddress?.emailAddress);

  useEffect(() => {
    if (isAdmin) {
      loadAnalytics();
    }
  }, [isAdmin]);

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch market intelligence
      const intel = await convex.query(api.analytics.getMarketIntel, {});
      setMarketIntel(intel as MarketIntel);

      // Fetch category trends
      const trends = await convex.query(api.analytics.getCategoryTrends, {});
      setCategoryTrends(trends as CategoryTrend[]);

      setLoading(false);
    } catch (err: any) {
      console.error('Error loading analytics:', err);
      setError(err.message || 'Failed to load analytics');
      setLoading(false);
    }
  };

  const formatNumber = (num: number): string => {
    return new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 2,
    }).format(num);
  };

  const formatCurrency = (amount: number): string => {
    return `HKD ${formatNumber(amount)}`;
  };

  if (!isAdmin) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.icon}>🔒</Text>
          <Text style={styles.errorTitle}>Access Denied</Text>
          <Text style={styles.errorText}>
            Admin access is restricted to authorized personnel only.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Admin Analytics</Text>
          <Text style={styles.subtitle}>God Mode Dashboard</Text>
          <TouchableOpacity 
            style={styles.refreshButton} 
            onPress={loadAnalytics}
            disabled={loading}
          >
            <Text style={styles.refreshButtonText}>
              {loading ? '⟳ Loading...' : '🔄 Refresh'}
            </Text>
          </TouchableOpacity>
        </View>

        {loading && !marketIntel ? (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Loading analytics...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.icon}>⚠️</Text>
            <Text style={styles.errorTitle}>Error</Text>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadAnalytics}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : marketIntel ? (
          <>
            {/* Summary Cards */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Platform Overview</Text>
              <View style={styles.summaryGrid}>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryIcon}>👥</Text>
                  <Text style={styles.summaryValue}>{marketIntel.summary.totalUsers}</Text>
                  <Text style={styles.summaryLabel}>Total Users</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryIcon}>📊</Text>
                  <Text style={styles.summaryValue}>{marketIntel.summary.totalPositions}</Text>
                  <Text style={styles.summaryLabel}>Positions</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryIcon}>💰</Text>
                  <Text style={styles.summaryValue}>{marketIntel.summary.totalDeposits}</Text>
                  <Text style={styles.summaryLabel}>Deposits</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryIcon}>💳</Text>
                  <Text style={styles.summaryValue}>{marketIntel.summary.totalTransactions}</Text>
                  <Text style={styles.summaryLabel}>Transactions</Text>
                </View>
              </View>
            </View>

            {/* Top Assets */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🏆 Most Held Assets</Text>
              <Text style={styles.sectionSubtitle}>
                Aggregated across all users (anonymous)
              </Text>
              {marketIntel.assetHoldings.length > 0 ? (
                marketIntel.assetHoldings.map((asset, index) => (
                  <View key={asset.symbol} style={styles.assetCard}>
                    <View style={styles.assetRank}>
                      <Text style={styles.rankText}>#{index + 1}</Text>
                    </View>
                    <View style={styles.assetInfo}>
                      <Text style={styles.assetSymbol}>{asset.symbol}</Text>
                      <Text style={styles.assetQuantity}>
                        Total Quantity: {formatNumber(asset.quantity)}
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={styles.emptyText}>No asset data available</Text>
              )}
            </View>

            {/* Account Types Distribution */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>💼 Account Types</Text>
              {marketIntel.accountTypes.length > 0 ? (
                marketIntel.accountTypes.map((accType) => (
                  <View key={accType.type} style={styles.typeCard}>
                    <Text style={styles.typeLabel}>
                      {accType.type.charAt(0).toUpperCase() + accType.type.slice(1)}
                    </Text>
                    <Text style={styles.typeCount}>{accType.count} accounts</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.emptyText}>No account data available</Text>
              )}
            </View>

            {/* Category Spending Trends */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>📈 Spending Trends</Text>
              <Text style={styles.sectionSubtitle}>
                Top categories by total spending (anonymous)
              </Text>
              {categoryTrends.length > 0 ? (
                categoryTrends.slice(0, 10).map((trend, index) => (
                  <View key={trend.category} style={styles.trendCard}>
                    <View style={styles.trendRank}>
                      <Text style={styles.trendRankText}>#{index + 1}</Text>
                    </View>
                    <View style={styles.trendInfo}>
                      <Text style={styles.trendCategory}>{trend.category}</Text>
                      <Text style={styles.trendAmount}>
                        {formatCurrency(trend.totalSpent)}
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={styles.emptyText}>No spending data available</Text>
              )}
            </View>

            {/* Privacy Notice */}
            <View style={styles.privacyNotice}>
              <Text style={styles.privacyIcon}>🔒</Text>
              <Text style={styles.privacyText}>
                All data displayed is aggregated and anonymous. Individual user information is never exposed.
              </Text>
            </View>
          </>
        ) : (
          <View style={styles.centerContent}>
            <Text style={styles.emptyText}>No data available</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 4,
  },
  refreshButton: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#007AFF',
    borderRadius: 8,
    alignItems: 'center',
  },
  refreshButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    padding: 40,
    alignItems: 'center',
  },
  icon: {
    fontSize: 64,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    padding: 12,
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingHorizontal: 24,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    padding: 20,
    backgroundColor: '#fff',
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  summaryIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  assetCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    marginBottom: 8,
  },
  assetRank: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rankText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  assetInfo: {
    flex: 1,
  },
  assetSymbol: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  assetQuantity: {
    fontSize: 14,
    color: '#666',
  },
  typeCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    marginBottom: 8,
  },
  typeLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  typeCount: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  trendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    marginBottom: 8,
  },
  trendRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#34C759',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  trendRankText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  trendInfo: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trendCategory: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  trendAmount: {
    fontSize: 16,
    color: '#34C759',
    fontWeight: 'bold',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    padding: 20,
  },
  privacyNotice: {
    margin: 20,
    padding: 16,
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  privacyIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  privacyText: {
    flex: 1,
    fontSize: 14,
    color: '#2E7D32',
    lineHeight: 20,
  },
});

