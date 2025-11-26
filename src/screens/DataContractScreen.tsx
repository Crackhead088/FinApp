import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { updateSyncSettings, completeOnboarding } from '../db';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'DataContract'>;

export const DataContractScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const [isCloudEnabled, setIsCloudEnabled] = useState(false);

  const handleContinue = async () => {
    try {
      await updateSyncSettings(isCloudEnabled);
      await completeOnboarding();
      console.log('✅ Onboarding completed');
      navigation.replace('Main');
    } catch (error) {
      console.error('Error completing onboarding:', error);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.headline}>Choose Your Mode</Text>

      {/* Option A: Local Vault */}
      <View style={[styles.optionCard, !isCloudEnabled && styles.selectedCard]}>
        <Text style={styles.icon}>🔒</Text>
        <Text style={styles.optionTitle}>Option A: Local Vault (Default)</Text>
        <Text style={styles.description}>
          Data stays on this device. No backup. 100% Private.
        </Text>
      </View>

      {/* Option B: Cloud Sync */}
      <View style={[styles.optionCard, isCloudEnabled && styles.selectedCard]}>
        <Text style={styles.icon}>☁️</Text>
        <Text style={styles.optionTitle}>Option B: Cloud Sync + Analytics</Text>
        <Text style={styles.description}>
          Secure cloud backup, sync across devices, and community trend analysis.
        </Text>
      </View>

      <View style={styles.toggleContainer}>
        <Text style={styles.label}>Enable Cloud Sync & Analytics</Text>
        <Switch
          value={isCloudEnabled}
          onValueChange={setIsCloudEnabled}
          trackColor={{ false: "#767577", true: "#81b0ff" }}
          thumbColor={isCloudEnabled ? "#f5dd4b" : "#f4f3f4"}
        />
      </View>
      
      {isCloudEnabled && (
        <Text style={styles.subtext}>
          I agree to share anonymous portfolio trends with the developer in exchange for secure cloud backup.
        </Text>
      )}

      <TouchableOpacity style={styles.button} onPress={handleContinue}>
        <Text style={styles.buttonText}>Continue</Text>
      </TouchableOpacity>

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headline: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 30,
    textAlign: 'center',
  },
  optionCard: {
    width: '100%',
    padding: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    marginBottom: 20,
    alignItems: 'center',
  },
  selectedCard: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
  },
  icon: {
    fontSize: 40,
    marginBottom: 10,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 5,
  },
  description: {
    textAlign: 'center',
    color: '#555',
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginVertical: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    maxWidth: '70%',
  },
  subtext: {
    fontSize: 12,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    paddingHorizontal: 40,
    borderRadius: 25,
    marginTop: 20,
    width: '100%',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

