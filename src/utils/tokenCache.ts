import * as SecureStore from 'expo-secure-store';

export const tokenCache = {
  async getToken(key: string) {
    try {
      const item = await SecureStore.getItemAsync(key);
      if (__DEV__) {
        if (item) {
          console.log(`🔐 Token retrieved for key: ${key.substring(0, 10)}...`);
        } else {
          console.log(`⚠️ No token found for key: ${key.substring(0, 10)}...`);
        }
      }
      return item;
    } catch (error) {
      if (__DEV__) {
        console.error('SecureStore get item error:', error);
      }
      await SecureStore.deleteItemAsync(key);
      return null;
    }
  },
  async saveToken(key: string, value: string) {
    try {
      await SecureStore.setItemAsync(key, value);
      if (__DEV__) {
        console.log(`🔐 Token saved for key: ${key.substring(0, 10)}...`);
      }
    } catch (err) {
      if (__DEV__) {
        console.error('SecureStore save item error:', err);
      }
    }
  },
};

