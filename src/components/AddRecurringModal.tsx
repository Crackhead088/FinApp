import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { getCategories } from '../db';

type Category = {
  id: number;
  name: string;
  icon: string;
};

type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

interface AddRecurringModalProps {
  visible: boolean;
  onClose: () => void;
  onAdd: (
    amount: number,
    category: string,
    notes: string,
    frequency: Frequency,
    dayOfMonth?: number,
    dayOfWeek?: number,
    endDate?: string
  ) => void;
}

export const AddRecurringModal: React.FC<AddRecurringModalProps> = ({ visible, onClose, onAdd }) => {
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [dayOfMonth, setDayOfMonth] = useState('1');
  const [dayOfWeek, setDayOfWeek] = useState('1'); // 0=Sunday, 1=Monday, etc.
  const [endDate, setEndDate] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('');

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
    if (!amount || !selectedCategory || !notes) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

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

    onAdd(parsedAmount, selectedCategory, notes, frequency, dayOfMonthNum, dayOfWeekNum, endDate || undefined);
    
    // Reset form
    setAmount('');
    setNotes('');
    setFrequency('monthly');
    setDayOfMonth('1');
    setDayOfWeek('1');
    setEndDate('');
    onClose();
  };

  const daysOfWeek = [
    { value: 0, label: 'Sunday' },
    { value: 1, label: 'Monday' },
    { value: 2, label: 'Tuesday' },
    { value: 3, label: 'Wednesday' },
    { value: 4, label: 'Thursday' },
    { value: 5, label: 'Friday' },
    { value: 6, label: 'Saturday' },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <ScrollView>
            <View style={styles.header}>
              <Text style={styles.title}>Add Recurring Bill</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.content}>
              <Text style={styles.label}>Amount (HKD)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 500"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />

              <Text style={styles.label}>Description</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Netflix Subscription"
                value={notes}
                onChangeText={setNotes}
              />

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

              {frequency === 'monthly' && (
                <>
                  <Text style={styles.label}>Day of Month (1-31)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g., 1 for first day of month"
                    keyboardType="number-pad"
                    value={dayOfMonth}
                    onChangeText={setDayOfMonth}
                  />
                </>
              )}

              {frequency === 'weekly' && (
                <>
                  <Text style={styles.label}>Day of Week</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dayScroll}>
                    {daysOfWeek.map((day) => (
                      <TouchableOpacity
                        key={day.value}
                        style={[
                          styles.dayChip,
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
                  </ScrollView>
                </>
              )}

              <Text style={styles.label}>End Date (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD (leave blank for no end date)"
                value={endDate}
                onChangeText={setEndDate}
              />

              <TouchableOpacity style={styles.addButton} onPress={handleAdd}>
                <Text style={styles.addButtonText}>Add Recurring Bill</Text>
              </TouchableOpacity>
            </View>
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
    fontSize: 20,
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
    borderColor: '#FF9500',
    backgroundColor: '#FFF5E5',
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
    color: '#FF9500',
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
    backgroundColor: '#FFF5E5',
  },
  frequencyButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  frequencyButtonTextActive: {
    color: '#FF9500',
  },
  dayScroll: {
    marginBottom: 16,
  },
  dayChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E5E5EA',
    backgroundColor: '#fff',
    marginRight: 8,
  },
  dayChipActive: {
    borderColor: '#FF9500',
    backgroundColor: '#FFF5E5',
  },
  dayChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  dayChipTextActive: {
    color: '#FF9500',
  },
  addButton: {
    backgroundColor: '#FF9500',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

