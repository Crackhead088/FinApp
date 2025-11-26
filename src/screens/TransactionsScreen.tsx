import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Alert, Modal, Switch, RefreshControl, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { 
  getDatabase, 
  getCurrency, 
  getCategories,
  addRecurringTransaction,
  getRecurringTransactions,
  toggleRecurringTransaction,
  deleteRecurringTransaction,
  deleteTransaction
} from '../db';
import { formatCurrency } from '../utils/currency';
import { AddTransactionModal } from '../components/AddTransactionModal';
import { Transaction, Category, RecurringTransaction } from '../types';

export const TransactionsScreen = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([]);
  const [showRecurringList, setShowRecurringList] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const currency = 'HKD' as const;

  // Analytics state
  const [totalSpent, setTotalSpent] = useState(0);
  const [avgPerTransaction, setAvgPerTransaction] = useState(0);
  const [topCategory, setTopCategory] = useState<{ name: string; amount: number } | null>(null);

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
      await loadCategories();
      await loadTransactions();
      await calculateAnalytics();
      await loadRecurringTransactions();
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    loadData(false);
  };

  const loadCategories = async () => {
    const cats = await getCategories();
    setCategories(cats);
  };

  const loadTransactions = async () => {
    try {
      const db = await getDatabase();
      const result = await db.getAllAsync<Transaction>('SELECT * FROM transactions ORDER BY id DESC');
      setTransactions(result);
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
  };

  const calculateAnalytics = async () => {
    try {
      const db = await getDatabase();
      
      const totalResult = await db.getFirstAsync('SELECT SUM(amount) as total FROM transactions') as any;
      const total = totalResult?.total || 0;
      setTotalSpent(total);
      
      const countResult = await db.getFirstAsync('SELECT COUNT(*) as count FROM transactions') as any;
      const count = countResult?.count || 0;
      setAvgPerTransaction(count > 0 ? total / count : 0);
      
      const topResult = await db.getFirstAsync(
        'SELECT category, SUM(amount) as total FROM transactions GROUP BY category ORDER BY total DESC LIMIT 1'
      ) as any;
      
      if (topResult) {
        setTopCategory({ name: topResult.category, amount: topResult.total });
      } else {
        setTopCategory(null);
      }
    } catch (error) {
      console.error('Error calculating analytics:', error);
    }
  };

  const loadRecurringTransactions = async () => {
    const recurring = await getRecurringTransactions();
    setRecurringTransactions(recurring as unknown as RecurringTransaction[]);
  };

  const handleAddTransaction = async (amount: number, category: string, notes: string) => {
    try {
      const db = await getDatabase();
      await db.runAsync(
        'INSERT INTO transactions (amount, category, date, notes) VALUES (?, ?, ?, ?)',
        [amount, category, new Date().toISOString(), notes || '']
      );
      loadData();
      Alert.alert('✅ Success', 'Transaction added!');
    } catch (error) {
      console.error('Error adding transaction:', error);
      Alert.alert('❌ Error', 'Failed to add transaction');
    }
  };

  const handleAddRecurring = async (
    amount: number,
    category: string,
    notes: string,
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly',
    dayOfMonth?: number,
    dayOfWeek?: number,
    endDate?: string
  ) => {
    const success = await addRecurringTransaction(
      amount,
      category,
      notes,
      frequency,
      dayOfMonth,
      dayOfWeek,
      undefined,
      endDate
    );
    
    if (success) {
      loadRecurringTransactions();
      Alert.alert('✅ Success', 'Recurring transaction added!');
    } else {
      Alert.alert('❌ Error', 'Failed to add recurring transaction');
    }
  };

  const handleToggleRecurring = async (id: number, isActive: boolean) => {
    const success = await toggleRecurringTransaction(id, !isActive);
    if (success) {
      loadRecurringTransactions();
    }
  };

  const handleDeleteRecurring = async (id: number) => {
    Alert.alert(
      'Delete Recurring Transaction',
      'Are you sure you want to delete this recurring transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteRecurringTransaction(id);
            if (success) {
              loadRecurringTransactions();
              Alert.alert('✅ Success', 'Recurring transaction deleted');
            }
          },
        },
      ]
    );
  };

  const handleDeleteTransaction = async (id: number, amount: number, category: string) => {
    Alert.alert(
      'Delete Transaction',
      `Are you sure you want to delete this ${category} transaction of ${formatCurrency(amount, currency)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteTransaction(id);
            if (success) {
              loadData(false);
              Alert.alert('✅ Success', 'Transaction deleted');
            } else {
              Alert.alert('❌ Error', 'Failed to delete transaction');
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: Transaction }) => {
    const categoryObj = categories.find(c => c.name === item.category);
    
    return (
      <TouchableOpacity 
        style={styles.item}
        onLongPress={() => handleDeleteTransaction(item.id, item.amount, item.category)}
        delayLongPress={500}
      >
        <View style={styles.itemLeft}>
          <Text style={styles.categoryIcon}>{categoryObj?.icon || '📦'}</Text>
          <View style={styles.itemInfo}>
            <Text style={styles.category}>{item.category}</Text>
            <Text style={styles.date}>{new Date(item.date).toLocaleDateString()}</Text>
            {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}
          </View>
        </View>
        <Text style={styles.amount}>{formatCurrency(item.amount, currency)}</Text>
      </TouchableOpacity>
    );
  };

  const ListHeader = () => (
    <>
      {/* Recurring Bills Section */}
      {recurringTransactions.length > 0 && (
        <View style={styles.recurringSection}>
          <View style={styles.recurringSectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Recurring Bills</Text>
              <Text style={styles.sectionSubtitle}>
                {recurringTransactions.filter(r => r.is_active).length} active
              </Text>
            </View>
            <TouchableOpacity
              style={styles.recurringViewButton}
              onPress={() => setShowRecurringList(true)}
            >
              <Text style={styles.recurringViewButtonText}>Manage</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Analytics Section */}
      <View style={styles.analyticsSection}>
        <Text style={styles.sectionTitle}>Spending Analytics</Text>
        <View style={styles.analyticsGrid}>
          <View style={styles.analyticsCard}>
            <Text style={styles.analyticsLabel}>Total Spent</Text>
            <Text style={styles.analyticsValue}>
              {formatCurrency(totalSpent, currency)}
            </Text>
          </View>
          <View style={styles.analyticsCard}>
            <Text style={styles.analyticsLabel}>Avg/Transaction</Text>
            <Text style={styles.analyticsValue}>
              {formatCurrency(avgPerTransaction, currency)}
            </Text>
          </View>
        </View>
        {topCategory && (
          <View style={styles.topCategoryCard}>
            <Text style={styles.topCategoryLabel}>Top Category</Text>
            <Text style={styles.topCategoryName}>{topCategory.name}</Text>
            <Text style={styles.topCategoryAmount}>
              {formatCurrency(topCategory.amount, currency)}
            </Text>
          </View>
        )}
      </View>

      {/* List Title */}
      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>Recent Transactions ({transactions.length})</Text>
        <Text style={styles.listHint}>Long press to delete</Text>
      </View>
    </>
  );

  const ListEmpty = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>📝</Text>
      <Text style={styles.emptyText}>No transactions yet</Text>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Transactions</Text>
            <Text style={styles.headerSubtitle}>Track your spending</Text>
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading transactions...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Transactions</Text>
          <Text style={styles.headerSubtitle}>Track your spending</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={() => setShowAddModal(true)}>
          <Text style={styles.addButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={transactions}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#007AFF"
          />
        }
      />

      {/* Add Transaction Modal */}
      <AddTransactionModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAddTransaction={handleAddTransaction}
        onAddRecurring={handleAddRecurring}
      />

      {/* View Recurring Transactions Modal */}
      <Modal
        visible={showRecurringList}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRecurringList(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.recurringListModal}>
            <View style={styles.recurringListHeader}>
              <Text style={styles.modalTitle}>Recurring Transactions</Text>
              <TouchableOpacity onPress={() => setShowRecurringList(false)} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.recurringListContent}>
              {recurringTransactions.map((rtxn) => {
                const categoryObj = categories.find(c => c.name === rtxn.category);
                return (
                  <View key={rtxn.id} style={styles.recurringItem}>
                    <View style={styles.recurringItemLeft}>
                      <Text style={styles.recurringItemIcon}>{categoryObj?.icon || '📦'}</Text>
                      <View style={styles.recurringItemInfo}>
                        <Text style={styles.recurringItemName}>{rtxn.notes}</Text>
                        <Text style={styles.recurringItemDetails}>
                          {formatCurrency(rtxn.amount, currency)} • {rtxn.frequency}
                        </Text>
                        {rtxn.frequency === 'monthly' && rtxn.day_of_month && (
                          <Text style={styles.recurringItemDetails}>
                            Day {rtxn.day_of_month} of month
                          </Text>
                        )}
                      </View>
                    </View>
                    <View style={styles.recurringItemRight}>
                      <Switch
                        value={Boolean(rtxn.is_active)}
                        onValueChange={() => handleToggleRecurring(rtxn.id, Boolean(rtxn.is_active))}
                        trackColor={{ false: '#D1D1D6', true: '#FF9500' }}
                        thumbColor="#fff"
                      />
                      <TouchableOpacity
                        style={styles.deleteRecurringButton}
                        onPress={() => handleDeleteRecurring(rtxn.id)}
                      >
                        <Text style={styles.deleteRecurringButtonText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  addButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  recurringSection: {
    backgroundColor: '#FFF5E5',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  recurringSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  recurringViewButton: {
    backgroundColor: '#FF9500',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  recurringViewButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  analyticsSection: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  analyticsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  analyticsCard: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
  },
  analyticsLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  analyticsValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF3B30',
  },
  topCategoryCard: {
    backgroundColor: '#FFF5F5',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  topCategoryLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  topCategoryName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  topCategoryAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF3B30',
  },
  listContainer: {
    paddingBottom: 40,
  },
  listHeader: {
    paddingHorizontal: 20,
    paddingTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  listHint: {
    fontSize: 12,
    color: '#999',
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    marginHorizontal: 20,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  itemInfo: {
    flex: 1,
  },
  categoryIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  category: {
    fontSize: 16,
    fontWeight: '600',
  },
  date: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  notes: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
    fontStyle: 'italic',
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF3B30',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  recurringListModal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    padding: 20,
  },
  recurringListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    color: '#666',
  },
  recurringItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  recurringItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  recurringItemIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  recurringItemInfo: {
    flex: 1,
  },
  recurringItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  recurringItemDetails: {
    fontSize: 12,
    color: '#666',
  },
  recurringItemRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  deleteRecurringButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  deleteRecurringButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  recurringListContent: {
    paddingBottom: 20,
  },
});
