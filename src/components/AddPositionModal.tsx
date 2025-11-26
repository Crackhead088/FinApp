import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { getDatabase } from '../db';

type Account = {
  id: number;
  name: string;
  type: string;
};

interface AddPositionModalProps {
  visible: boolean;
  onClose: () => void;
  onAdd: (accountId: number, symbol: string, quantity: number, avgCost: number, currentPrice: number) => void;
}

export const AddPositionModal: React.FC<AddPositionModalProps> = ({ visible, onClose, onAdd }) => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [symbol, setSymbol] = useState('');
  const [quantity, setQuantity] = useState('');
  const [avgCost, setAvgCost] = useState('');
  const [currentPrice, setCurrentPrice] = useState('');

  useEffect(() => {
    if (visible) {
      loadAccounts();
    }
  }, [visible]);

  const loadAccounts = async () => {
    try {
      const db = await getDatabase();
      const result = await db.getAllAsync<Account>('SELECT * FROM accounts ORDER BY name ASC');
      setAccounts(result);
      if (result.length > 0) {
        setSelectedAccountId(result[0].id);
      }
    } catch (error) {
      console.error('Error loading accounts:', error);
    }
  };

  const handleAdd = () => {
    if (!selectedAccountId) {
      Alert.alert('Error', 'Please select an account first');
      return;
    }
    
    if (!symbol.trim()) {
      Alert.alert('Error', 'Please enter a symbol');
      return;
    }
    
    if (!quantity || !avgCost) {
      Alert.alert('Error', 'Please enter quantity and average cost');
      return;
    }

    const quantityNum = parseFloat(quantity);
    const avgCostNum = parseFloat(avgCost);
    const currentPriceNum = currentPrice ? parseFloat(currentPrice) : avgCostNum;

    if (isNaN(quantityNum) || isNaN(avgCostNum) || quantityNum <= 0 || avgCostNum <= 0) {
      Alert.alert('Error', 'Please enter valid numbers');
      return;
    }

    onAdd(selectedAccountId, symbol.trim().toUpperCase(), quantityNum, avgCostNum, currentPriceNum);
    
    // Reset form
    setSymbol('');
    setQuantity('');
    setAvgCost('');
    setCurrentPrice('');
    onClose();
  };

  if (accounts.length === 0 && visible) {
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
              <Text style={styles.title}>Add Position</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.content}>
              <Text style={styles.emptyText}>
                No accounts found. Please create an account first.
              </Text>
              <TouchableOpacity style={styles.addButton} onPress={onClose}>
                <Text style={styles.addButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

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
              <Text style={styles.title}>Add Position</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.content}>
              <Text style={styles.label}>Select Account</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.accountScroll}>
                {accounts.map((account) => (
                  <TouchableOpacity
                    key={account.id}
                    style={[
                      styles.accountChip,
                      selectedAccountId === account.id && styles.accountChipActive,
                    ]}
                    onPress={() => setSelectedAccountId(account.id)}
                  >
                    <Text
                      style={[
                        styles.accountChipText,
                        selectedAccountId === account.id && styles.accountChipTextActive,
                      ]}
                    >
                      {account.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.label}>Symbol</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., BTC, AAPL, GOLD"
                value={symbol}
                onChangeText={setSymbol}
                autoCapitalize="characters"
              />

              <Text style={styles.label}>Quantity</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 1.5"
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="decimal-pad"
              />

              <Text style={styles.label}>Average Cost (HKD per unit)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 350000"
                value={avgCost}
                onChangeText={setAvgCost}
                keyboardType="decimal-pad"
              />

              <Text style={styles.label}>Current Price (HKD per unit) - Optional</Text>
              <TextInput
                style={styles.input}
                placeholder="Leave blank to use average cost"
                value={currentPrice}
                onChangeText={setCurrentPrice}
                keyboardType="decimal-pad"
              />

              <TouchableOpacity
                style={styles.addButton}
                onPress={handleAdd}
              >
                <Text style={styles.addButtonText}>Add Position</Text>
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
    maxHeight: '85%',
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
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 16,
  },
  accountScroll: {
    marginBottom: 16,
  },
  accountChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E5E5EA',
    backgroundColor: '#fff',
    marginRight: 8,
  },
  accountChipActive: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
  },
  accountChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  accountChipTextActive: {
    color: '#007AFF',
  },
  addButton: {
    backgroundColor: '#007AFF',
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
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginVertical: 24,
  },
});

