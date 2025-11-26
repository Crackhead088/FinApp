import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { 
  getDatabase, 
  getCurrency, 
  getAccountsCount, 
  getPositionsCount,
  getDepositsCount,
  deleteAccount,
  deletePosition
} from '../db';
import { formatCurrency } from '../utils/currency';
import { AddAccountModal } from '../components/AddAccountModal';
import { AddPositionModal } from '../components/AddPositionModal';
import { Account, Position, PositionWithAccount } from '../types';

export const InvestmentsScreen = () => {
  const currency = 'HKD' as const;
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [positions, setPositions] = useState<PositionWithAccount[]>([]);
  const [accountsCount, setAccountsCount] = useState(0);
  const [positionsCount, setPositionsCount] = useState(0);
  const [depositsCount, setDepositsCount] = useState(0);
  const [totalInvested, setTotalInvested] = useState(0);
  const [currentValue, setCurrentValue] = useState(0);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [showAddPosition, setShowAddPosition] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [])
  );

  const loadData = async (showLoader = true) => {
    if (showLoader) setIsLoading(true);
    try {
      await loadAccounts();
      await loadPositions();
      await loadAnalytics();
    } catch (error) {
      console.error('Error loading investments data:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    loadData(false);
  };

  const loadAccounts = async () => {
    try {
      const db = await getDatabase();
      const result = await db.getAllAsync<Account>('SELECT * FROM accounts ORDER BY id DESC');
      setAccounts(result);
    } catch (error) {
      console.error('Error loading accounts:', error);
    }
  };

  const loadPositions = async () => {
    try {
      const db = await getDatabase();
      const result = await db.getAllAsync<PositionWithAccount>(
        `SELECT p.*, a.name as account_name, a.type as account_type 
         FROM positions p 
         LEFT JOIN accounts a ON p.account_id = a.id 
         ORDER BY p.id DESC`
      );
      setPositions(result);
    } catch (error) {
      console.error('Error loading positions:', error);
    }
  };

  const loadAnalytics = async () => {
    try {
      const db = await getDatabase();
      
      // Get counts
      const accCount = await getAccountsCount();
      const posCount = await getPositionsCount();
      const depCount = await getDepositsCount();
      
      setAccountsCount(accCount);
      setPositionsCount(posCount);
      setDepositsCount(depCount);
      
      // Calculate total invested (cost basis)
      const investedResult = await db.getFirstAsync(
        'SELECT SUM(quantity * COALESCE(avg_cost, 0)) as total FROM positions'
      ) as any;
      const invested = investedResult?.total || 0;
      setTotalInvested(invested);
      
      // Calculate current value
      const valueResult = await db.getFirstAsync(
        'SELECT SUM(quantity * COALESCE(current_price, avg_cost, 0)) as total FROM positions'
      ) as any;
      const value = valueResult?.total || 0;
      setCurrentValue(value);
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const handleAddAccount = async (name: string, type: string) => {
    try {
      const db = await getDatabase();
      await db.runAsync(
        'INSERT INTO accounts (name, type) VALUES (?, ?)',
        [name, type]
      );
      await loadData();
      Alert.alert('✅ Success', 'Account added successfully!');
    } catch (error) {
      console.error('Error adding account:', error);
      Alert.alert('❌ Error', 'Failed to add account');
    }
  };

  const handleAddPosition = async (
    accountId: number,
    symbol: string,
    quantity: number,
    avgCost: number,
    currentPrice: number
  ) => {
    try {
      const db = await getDatabase();
      await db.runAsync(
        'INSERT INTO positions (account_id, symbol, quantity, avg_cost, current_price) VALUES (?, ?, ?, ?, ?)',
        [accountId, symbol, quantity, avgCost, currentPrice]
      );
      await loadData(false);
      Alert.alert('✅ Success', 'Position added successfully!');
    } catch (error) {
      console.error('Error adding position:', error);
      Alert.alert('❌ Error', 'Failed to add position');
    }
  };

  const handleDeleteAccount = async (account: Account) => {
    Alert.alert(
      'Delete Account',
      `Are you sure you want to delete "${account.name}"? This will also delete all positions in this account.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteAccount(account.id);
            if (success) {
              await loadData(false);
              Alert.alert('✅ Success', 'Account deleted');
            } else {
              Alert.alert('❌ Error', 'Failed to delete account');
            }
          },
        },
      ]
    );
  };

  const handleDeletePosition = async (position: PositionWithAccount) => {
    Alert.alert(
      'Delete Position',
      `Are you sure you want to delete ${position.symbol} (${position.quantity} units)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deletePosition(position.id);
            if (success) {
              await loadData(false);
              Alert.alert('✅ Success', 'Position deleted');
            } else {
              Alert.alert('❌ Error', 'Failed to delete position');
            }
          },
        },
      ]
    );
  };

  const profitLoss = currentValue - totalInvested;
  const profitLossPercent = totalInvested > 0 ? (profitLoss / totalInvested) * 100 : 0;

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Investments</Text>
          <Text style={styles.headerSubtitle}>Track your portfolio</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading investments...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#007AFF"
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Investments</Text>
          <Text style={styles.headerSubtitle}>Track your portfolio</Text>
        </View>

        {/* Analytics Cards */}
        <View style={styles.analyticsSection}>
          <Text style={styles.sectionTitle}>Portfolio Analytics</Text>
          
          <View style={styles.analyticsGrid}>
            <View style={styles.analyticsCard}>
              <Text style={styles.analyticsLabel}>Total Invested</Text>
              <Text style={styles.analyticsValue}>
                {formatCurrency(totalInvested, currency)}
              </Text>
            </View>
            
            <View style={styles.analyticsCard}>
              <Text style={styles.analyticsLabel}>Current Value</Text>
              <Text style={styles.analyticsValue}>
                {formatCurrency(currentValue, currency)}
              </Text>
            </View>
          </View>

          <View style={[styles.profitCard, profitLoss >= 0 ? styles.profitPositive : styles.profitNegative]}>
            <Text style={styles.profitLabel}>Profit/Loss</Text>
            <Text style={styles.profitValue}>
              {profitLoss >= 0 ? '+' : ''}{formatCurrency(Math.abs(profitLoss), currency)}
            </Text>
            <Text style={styles.profitPercent}>
              {profitLoss >= 0 ? '+' : '-'}{Math.abs(profitLossPercent).toFixed(2)}%
            </Text>
          </View>

          {/* Summary Stats */}
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{accountsCount}</Text>
              <Text style={styles.summaryLabel}>Accounts</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{positionsCount}</Text>
              <Text style={styles.summaryLabel}>Positions</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{depositsCount}</Text>
              <Text style={styles.summaryLabel}>Deposits</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsSection}>
          <TouchableOpacity style={styles.addButton} onPress={() => setShowAddAccount(true)}>
            <Text style={styles.addButtonIcon}>🏦</Text>
            <Text style={styles.addButtonText}>Add Account</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.addButton} onPress={() => setShowAddPosition(true)}>
            <Text style={styles.addButtonIcon}>📊</Text>
            <Text style={styles.addButtonText}>Add Position</Text>
          </TouchableOpacity>
        </View>

        {/* Accounts List */}
        {accounts.length > 0 && (
          <View style={styles.listSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Accounts ({accounts.length})</Text>
              <Text style={styles.sectionHint}>Long press to delete</Text>
            </View>
            {accounts.map((account) => (
              <TouchableOpacity 
                key={account.id} 
                style={styles.listItem}
                onLongPress={() => handleDeleteAccount(account)}
                delayLongPress={500}
              >
                <View>
                  <Text style={styles.listItemTitle}>{account.name}</Text>
                  <Text style={styles.listItemSubtitle}>{account.type}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Positions List */}
        {positions.length > 0 && (
          <View style={styles.listSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Positions ({positions.length})</Text>
              <Text style={styles.sectionHint}>Long press to delete</Text>
            </View>
            {positions.map((position) => {
              const cost = position.avg_cost || 0;
              const price = position.current_price || position.avg_cost || 0;
              const totalCost = cost * position.quantity;
              const totalValue = price * position.quantity;
              const positionPL = totalValue - totalCost;
              
              return (
                <TouchableOpacity 
                  key={position.id} 
                  style={styles.listItem}
                  onLongPress={() => handleDeletePosition(position)}
                  delayLongPress={500}
                >
                  <View style={styles.positionInfo}>
                    <Text style={styles.listItemTitle}>{position.symbol}</Text>
                    <Text style={styles.listItemSubtitle}>
                      {position.account_name} • {position.quantity} units
                    </Text>
                    <Text style={styles.positionDetail}>
                      Cost: {formatCurrency(totalCost, currency)}
                    </Text>
                  </View>
                  <View style={styles.positionRight}>
                    <Text style={styles.positionValue}>
                      {formatCurrency(totalValue, currency)}
                    </Text>
                    <Text style={[styles.positionPL, positionPL >= 0 ? styles.positive : styles.negative]}>
                      {positionPL >= 0 ? '+' : ''}{formatCurrency(Math.abs(positionPL), currency)}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Empty State */}
        {accounts.length === 0 && positions.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📊</Text>
            <Text style={styles.emptyTitle}>No Investments Yet</Text>
            <Text style={styles.emptyText}>
              Start by adding an account and tracking your first position
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Modals */}
      <AddAccountModal
        visible={showAddAccount}
        onClose={() => setShowAddAccount(false)}
        onAdd={handleAddAccount}
      />
      
      <AddPositionModal
        visible={showAddPosition}
        onClose={() => setShowAddPosition(false)}
        onAdd={handleAddPosition}
      />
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
  analyticsSection: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionHint: {
    fontSize: 12,
    color: '#999',
  },
  analyticsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  analyticsCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  analyticsLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  analyticsValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  profitCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
  },
  profitPositive: {
    borderColor: '#34C759',
    backgroundColor: '#F0FFF4',
  },
  profitNegative: {
    borderColor: '#FF3B30',
    backgroundColor: '#FFF5F5',
  },
  profitLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  profitValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
  },
  profitPercent: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
    color: '#666',
  },
  summaryRow: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    gap: 16,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  actionsSection: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  addButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addButtonIcon: {
    fontSize: 20,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  listSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  listItem: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  listItemSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  positionInfo: {
    flex: 1,
  },
  positionDetail: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  positionRight: {
    alignItems: 'flex-end',
  },
  positionValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  positionPL: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  positive: {
    color: '#34C759',
  },
  negative: {
    color: '#FF3B30',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});

