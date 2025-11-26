import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, TouchableOpacity, ScrollView, Alert, Switch } from 'react-native';
import { getCategories } from '../db';

type Category = {
  id: number;
  name: string;
  icon: string;
};

type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

interface AddTransactionModalProps {
  visible: boolean;
  onClose: () => void;
  onAddTransaction: (amount: number, category: string, notes: string) => void;
  onAddRecurring: (
    amount: number,
    category: string,
    notes: string,
    frequency: Frequency,
    dayOfMonth?: number,
    dayOfWeek?: number,
    endDate?: string
  ) => void;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({
  visible,
  onClose,
  onAddTransaction,
  onAddRecurring,
}) => {
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  
  // Recurring fields
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [dayOfMonth, setDayOfMonth] = useState('1');
  const [dayOfWeek, setDayOfWeek] = useState('1');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    if (visible) {
      loadCategories();
    }
  }, [visible]);

  const loadCategories = async () => {
    const cats = await getCategories();
    setCategories(cats);
    if (cats.length > 0 && !selectedCategory) {
      setSelectedCategory(cats[0].name);
    }
  };

  const handleAdd = () => {
    if (!amount || !selectedCategory) {
      Alert.alert('Error', 'Please enter amount and select a category');
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    if (isRecurring) {
      // Add recurring transaction
      let dayOfMonthNum: number | undefined;
      let dayOfWeekNum: number | undefined;

      if (frequency === 'monthly') {
        dayOfMonthNum = parseInt(dayOfMonth);
        if (isNaN(dayOfMonthNum) || dayOfMonthNum < 1 || dayOfMonthNum > 31) {
          Alert.alert('Error', 'Please enter a valid day of month (1-31)');
          return;
        }
      }

      if (frequency === 'weekly') {
        dayOfWeekNum = parseInt(dayOfWeek);
      }

      onAddRecurring(
        parsedAmount,
        selectedCategory,
        notes || 'Transaction',
        frequency,
        dayOfMonthNum,
        dayOfWeekNum,
        endDate || undefined
      );
    } else {
      // Add one-time transaction
      onAddTransaction(parsedAmount, selectedCategory, notes);
    }

    // Reset form
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setAmount('');
    setNotes('');
    setIsRecurring(false);
    setFrequency('monthly');
    setDayOfMonth('1');
    setDayOfWeek('1');
    setEndDate('');
  };

  const daysOfWeek = [
    { value: 0, label: 'Sun' },
    { value: 1, label: 'Mon' },
    { value: 2, label: 'Tue' },
    { value: 3, label: 'Wed' },
    { value: 4, label: 'Thu' },
    { value: 5, label: 'Fri' },
    { value: 6, label: 'Sat' },
  ];

  // Generate day numbers 1-31
  const daysOfMonth = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <Text style={styles.title}>Add Transaction</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <Text style={styles.currencyInfo}>Amounts in HKD</Text>

            {/* Amount */}
            <Text style={styles.label}>Amount</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 500"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />

            {/* Category */}
            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryChip,
                    selectedCategory === cat.name && styles.categoryChipActive,
                  ]}
                  onPress={() => setSelectedCategory(cat.name)}
                >
                  <Text style={styles.categoryChipIcon}>{cat.icon}</Text>
                  <Text
                    style={[
                      styles.categoryChipText,
                      selectedCategory === cat.name && styles.categoryChipTextActive,
                    ]}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Notes */}
            <Text style={styles.label}>Notes (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Grocery shopping"
              value={notes}
              onChangeText={setNotes}
            />

            {/* Recurring Toggle */}
            <View style={styles.recurringToggleContainer}>
              <View>
                <Text style={styles.label}>Recurring Transaction</Text>
                <Text style={styles.recurringSubtext}>
                  {isRecurring ? 'This will repeat automatically' : 'One-time transaction'}
                </Text>
              </View>
              <Switch
                value={isRecurring}
                onValueChange={setIsRecurring}
                trackColor={{ false: '#D1D1D6', true: '#FF9500' }}
                thumbColor="#fff"
              />
            </View>

            {/* Recurring Options */}
            {isRecurring && (
              <View style={styles.recurringOptions}>
                {/* Frequency */}
                <Text style={styles.label}>Frequency</Text>
                <View style={styles.frequencyGrid}>
                  {(['daily', 'weekly', 'monthly', 'yearly'] as Frequency[]).map((freq) => (
                    <TouchableOpacity
                      key={freq}
                      style={[
                        styles.frequencyButton,
                        frequency === freq && styles.frequencyButtonActive,
                      ]}
                      onPress={() => setFrequency(freq)}
                    >
                      <Text
                        style={[
                          styles.frequencyButtonText,
                          frequency === freq && styles.frequencyButtonTextActive,
                        ]}
                      >
                        {freq.charAt(0).toUpperCase() + freq.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Day of Month Picker (for monthly) */}
                {frequency === 'monthly' && (
                  <>
                    <Text style={styles.label}>Day of Month</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.dayPickerScroll}
                    >
                      {daysOfMonth.map((day) => (
                        <TouchableOpacity
                          key={day}
                          style={[
                            styles.dayChip,
                            parseInt(dayOfMonth) === day && styles.dayChipActive,
                          ]}
                          onPress={() => setDayOfMonth(day.toString())}
                        >
                          <Text
                            style={[
                              styles.dayChipText,
                              parseInt(dayOfMonth) === day && styles.dayChipTextActive,
                            ]}
                          >
                            {day}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </>
                )}

                {/* Day of Week Picker (for weekly) */}
                {frequency === 'weekly' && (
                  <>
                    <Text style={styles.label}>Day of Week</Text>
                    <View style={styles.weekDayGrid}>
                      {daysOfWeek.map((day) => (
                        <TouchableOpacity
                          key={day.value}
                          style={[
                            styles.weekDayChip,
                            parseInt(dayOfWeek) === day.value && styles.dayChipActive,
                          ]}
                          onPress={() => setDayOfWeek(day.value.toString())}
                        >
                          <Text
                            style={[
                              styles.dayChipText,
                              parseInt(dayOfWeek) === day.value && styles.dayChipTextActive,
                            ]}
                          >
                            {day.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                )}

                {/* End Date */}
                <Text style={styles.label}>End Date (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="YYYY-MM-DD (leave blank for no end)"
                  value={endDate}
                  onChangeText={setEndDate}
                />
              </View>
            )}

            <TouchableOpacity style={styles.addButton} onPress={handleAdd}>
              <Text style={styles.addButtonText}>
                {isRecurring ? 'Add Recurring Transaction' : 'Add Transaction'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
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
  content: {
    padding: 20,
  },
  currencyInfo: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 8,
    color: '#000',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  categoryScroll: {
    marginBottom: 16,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E5E5EA',
    backgroundColor: '#fff',
    marginRight: 8,
  },
  categoryChipActive: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
  },
  categoryChipIcon: {
    fontSize: 18,
    marginRight: 6,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  categoryChipTextActive: {
    color: '#007AFF',
  },
  recurringToggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  recurringSubtext: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  recurringOptions: {
    backgroundColor: '#FFF5E5',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  frequencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  frequencyButton: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E5E5EA',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  frequencyButtonActive: {
    borderColor: '#FF9500',
    backgroundColor: '#FF9500',
  },
  frequencyButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  frequencyButtonTextActive: {
    color: '#fff',
  },
  dayPickerScroll: {
    marginBottom: 16,
  },
  dayChip: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#E5E5EA',
    backgroundColor: '#fff',
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChipActive: {
    borderColor: '#FF9500',
    backgroundColor: '#FF9500',
  },
  dayChipText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  dayChipTextActive: {
    color: '#fff',
  },
  weekDayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  weekDayChip: {
    flex: 1,
    minWidth: '12%',
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E5E5EA',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  addButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

