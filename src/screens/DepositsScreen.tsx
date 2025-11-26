import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList, Alert, ScrollView, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { getDatabase, getCurrency } from '../db';
import { formatCurrency } from '../utils/currency';

type Deposit = {
  id: number;
  principal: number;
  rate: number;
  start_date: string;
  maturity_date: string;
  interest_type?: string;
  compound_frequency?: string;
};

type InterestType = 'simple' | 'compound';
type CompoundFrequency = 'monthly' | 'quarterly' | 'semi-annually' | 'annually';

export const DepositsScreen = () => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [principal, setPrincipal] = useState('');
  const [rate, setRate] = useState('');
  const [maturityDate, setMaturityDate] = useState('');
  const [interestType, setInterestType] = useState<InterestType>('simple');
  const [compoundFrequency, setCompoundFrequency] = useState<CompoundFrequency>('monthly');
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const currency = 'HKD' as const;

  useEffect(() => {
    loadData();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    await loadDeposits();
  };

  const loadDeposits = async () => {
    try {
      const db = await getDatabase();
      const result = await db.getAllAsync<Deposit>('SELECT * FROM deposits ORDER BY maturity_date ASC');
      setDeposits(result);
    } catch (error) {
      console.error('Error loading deposits:', error);
    }
  };

  const handleAddDeposit = async () => {
    if (!principal || !rate || !maturityDate) {
      Alert.alert('Error', 'Please enter principal, rate, and maturity date');
      return;
    }

    try {
      const db = await getDatabase();
      await db.runAsync(
        'INSERT INTO deposits (principal, rate, start_date, maturity_date, interest_type, compound_frequency) VALUES (?, ?, ?, ?, ?, ?)',
        [parseFloat(principal), parseFloat(rate), new Date().toISOString(), maturityDate, interestType, compoundFrequency]
      );
      setPrincipal('');
      setRate('');
      setMaturityDate('');
      setInterestType('simple');
      setCompoundFrequency('monthly');
      setShowAddModal(false);
      loadDeposits();
      Alert.alert('✅ Success', 'Deposit added!');
    } catch (error) {
      console.error('Error adding deposit:', error);
      Alert.alert('❌ Error', 'Failed to add deposit');
    }
  };

  const calculateInterest = (deposit: Deposit): number => {
    const startDate = new Date(deposit.start_date);
    const maturityDate = new Date(deposit.maturity_date);
    const now = new Date();
    
    const endDate = maturityDate > now ? now : maturityDate;
    const timeInDays = Math.max(0, (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const timeInYears = timeInDays / 365;
    
    if (timeInYears <= 0) return 0;
    
    const principal = deposit.principal;
    const rate = deposit.rate / 100;
    const interestTypeValue = deposit.interest_type || 'simple';
    
    if (interestTypeValue === 'simple') {
      return principal * rate * timeInYears;
    } else {
      const frequency = deposit.compound_frequency || 'monthly';
      let n = 12;
      
      switch (frequency) {
        case 'monthly': n = 12; break;
        case 'quarterly': n = 4; break;
        case 'semi-annually': n = 2; break;
        case 'annually': n = 1; break;
      }
      
      const amount = principal * Math.pow(1 + rate / n, n * timeInYears);
      return amount - principal;
    }
  };

  const isCompleted = (deposit: Deposit): boolean => {
    return new Date(deposit.maturity_date) < new Date();
  };

  const activeDeposits = deposits.filter(d => !isCompleted(d));
  const completedDeposits = deposits.filter(d => isCompleted(d));

  const renderItem = ({ item }: { item: Deposit }) => {
    const interestEarned = calculateInterest(item);
    const interestTypeLabel = item.interest_type === 'compound' 
      ? `${item.interest_type} (${item.compound_frequency})`
      : item.interest_type || 'simple';
    const completed = isCompleted(item);
    
    return (
      <View style={[styles.item, completed && styles.itemCompleted]}>
        <View style={styles.itemLeft}>
          <Text style={styles.statusIcon}>{completed ? '✓' : '⏳'}</Text>
          <View>
            <Text style={styles.label}>{formatCurrency(item.principal, currency)}</Text>
            <Text style={styles.subtext}>Rate: {item.rate}% ({interestTypeLabel})</Text>
            <Text style={styles.subtext}>
              {completed ? 'Matured: ' : 'Matures: '}
              {new Date(item.maturity_date).toLocaleDateString()}
            </Text>
          </View>
        </View>
        <View style={styles.rightSide}>
          <Text style={[styles.interest, completed && styles.interestCompleted]}>
            +{formatCurrency(interestEarned, currency)}
          </Text>
          <Text style={styles.interestLabel}>{completed ? 'Earned' : 'Est.'}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Deposits</Text>
          <Text style={styles.headerSubtitle}>Fixed deposits with interest</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={() => setShowAddModal(true)}>
          <Text style={styles.addButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView>
        {/* Active Deposits */}
        {activeDeposits.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Active Deposits ({activeDeposits.length})</Text>
            {activeDeposits.map((deposit) => (
              <View key={deposit.id}>{renderItem({ item: deposit })}</View>
            ))}
          </View>
        )}

        {/* Completed Deposits */}
        {completedDeposits.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Completed Deposits ({completedDeposits.length})</Text>
            {completedDeposits.map((deposit) => (
              <View key={deposit.id}>{renderItem({ item: deposit })}</View>
            ))}
          </View>
        )}

        {/* Empty State */}
        {deposits.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>💰</Text>
            <Text style={styles.emptyTitle}>No Deposits Yet</Text>
            <Text style={styles.emptyText}>
              Add your first fixed deposit to track interest earnings
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Add Deposit Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add Deposit</Text>
                <TouchableOpacity onPress={() => setShowAddModal(false)} style={styles.closeButton}>
                  <Text style={styles.closeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.currencyInfo}>Amounts in HKD</Text>
              
              <TextInput
                style={styles.input}
                placeholder="Principal Amount (HKD)"
                keyboardType="decimal-pad"
                value={principal}
                onChangeText={setPrincipal}
              />
              <TextInput
                style={styles.input}
                placeholder="Interest Rate (%)"
                keyboardType="decimal-pad"
                value={rate}
                onChangeText={setRate}
              />
              <TextInput
                style={styles.input}
                placeholder="Maturity Date (YYYY-MM-DD)"
                value={maturityDate}
                onChangeText={setMaturityDate}
              />
              
              <View style={styles.selectorContainer}>
                <Text style={styles.selectorLabel}>Interest Type</Text>
                <View style={styles.selectorButtons}>
                  <TouchableOpacity
                    style={[styles.selectorButton, interestType === 'simple' && styles.selectorButtonActive]}
                    onPress={() => setInterestType('simple')}
                  >
                    <Text style={[styles.selectorButtonText, interestType === 'simple' && styles.selectorButtonTextActive]}>
                      Simple
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.selectorButton, interestType === 'compound' && styles.selectorButtonActive]}
                    onPress={() => setInterestType('compound')}
                  >
                    <Text style={[styles.selectorButtonText, interestType === 'compound' && styles.selectorButtonTextActive]}>
                      Compound
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
              
              {interestType === 'compound' && (
                <View style={styles.selectorContainer}>
                  <Text style={styles.selectorLabel}>Compound Frequency</Text>
                  <View style={styles.selectorButtons}>
                    <TouchableOpacity
                      style={[styles.frequencyButton, compoundFrequency === 'monthly' && styles.selectorButtonActive]}
                      onPress={() => setCompoundFrequency('monthly')}
                    >
                      <Text style={[styles.selectorButtonText, compoundFrequency === 'monthly' && styles.selectorButtonTextActive]}>
                        Monthly
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.frequencyButton, compoundFrequency === 'quarterly' && styles.selectorButtonActive]}
                      onPress={() => setCompoundFrequency('quarterly')}
                    >
                      <Text style={[styles.selectorButtonText, compoundFrequency === 'quarterly' && styles.selectorButtonTextActive]}>
                        Quarterly
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.selectorButtons}>
                    <TouchableOpacity
                      style={[styles.frequencyButton, compoundFrequency === 'semi-annually' && styles.selectorButtonActive]}
                      onPress={() => setCompoundFrequency('semi-annually')}
                    >
                      <Text style={[styles.selectorButtonText, compoundFrequency === 'semi-annually' && styles.selectorButtonTextActive]}>
                        Semi-Annual
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.frequencyButton, compoundFrequency === 'annually' && styles.selectorButtonActive]}
                      onPress={() => setCompoundFrequency('annually')}
                    >
                      <Text style={[styles.selectorButtonText, compoundFrequency === 'annually' && styles.selectorButtonTextActive]}>
                        Annually
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              
              <TouchableOpacity style={styles.button} onPress={handleAddDeposit}>
                <Text style={styles.buttonText}>Create Deposit</Text>
              </TouchableOpacity>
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
    backgroundColor: '#34C759',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#000',
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: '#34C759',
  },
  itemCompleted: {
    borderColor: '#E5E5EA',
    opacity: 0.7,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  label: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  subtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  rightSide: {
    alignItems: 'flex-end',
  },
  interest: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#34C759',
  },
  interestCompleted: {
    color: '#666',
  },
  interestLabel: {
    fontSize: 10,
    color: '#666',
    marginTop: 2,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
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
  currencyInfo: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  selectorContainer: {
    marginBottom: 16,
  },
  selectorLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  selectorButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  selectorButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  selectorButtonActive: {
    backgroundColor: '#34C759',
    borderColor: '#34C759',
  },
  selectorButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  selectorButtonTextActive: {
    color: '#fff',
  },
  frequencyButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  button: {
    backgroundColor: '#34C759',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
