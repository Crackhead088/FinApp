import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DashboardScreen } from '../screens/DashboardScreen';
import { InvestmentsScreen } from '../screens/InvestmentsScreen';
import { TransactionsScreen } from '../screens/TransactionsScreen';
import { DepositsScreen } from '../screens/DepositsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { AdminScreen } from '../screens/AdminScreen';
import { useUser } from '@clerk/clerk-expo';
import { isAdmin as checkIsAdmin } from '../config';

const Tab = createBottomTabNavigator();

export const TabNavigator = () => {
  const { user } = useUser();
  const isAdminUser = checkIsAdmin(user?.primaryEmailAddress?.emailAddress);

  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerShown: false,
        tabBarStyle: { paddingBottom: 5, paddingTop: 5 },
        tabBarActiveTintColor: '#000',
        tabBarInactiveTintColor: '#999',
      }}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DashboardScreen} 
        options={{
          tabBarIcon: ({ color, size }) => (
            <Text style={{ color, fontSize: size }}>🏠</Text>
          ),
        }}
      />
      <Tab.Screen 
        name="Investments" 
        component={InvestmentsScreen} 
        options={{
          tabBarIcon: ({ color, size }) => (
            <Text style={{ color, fontSize: size }}>📈</Text>
          ),
        }}
      />
      <Tab.Screen 
        name="Transactions" 
        component={TransactionsScreen} 
        options={{
          tabBarIcon: ({ color, size }) => (
            <Text style={{ color, fontSize: size }}>📝</Text>
          ),
        }}
      />
      <Tab.Screen 
        name="Deposits" 
        component={DepositsScreen} 
        options={{
          tabBarIcon: ({ color, size }) => (
            <Text style={{ color, fontSize: size }}>💰</Text>
          ),
        }}
      />
      <Tab.Screen 
        name="Settings" 
        component={SettingsScreen} 
        options={{
          tabBarIcon: ({ color, size }) => (
            <Text style={{ color, fontSize: size }}>⚙️</Text>
          ),
        }}
      />
      {isAdminUser && (
        <Tab.Screen 
          name="Admin" 
          component={AdminScreen} 
          options={{
            tabBarIcon: ({ color, size }) => (
              <Text style={{ color, fontSize: size }}>👑</Text>
            ),
          }}
        />
      )}
    </Tab.Navigator>
  );
};
