import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error('Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in rider-app/.env');

const secureStorage: SupportedStorage = {
  getItem: async (name) => {
    let secureValue: string | null = null;
    try {
      secureValue = await SecureStore.getItemAsync(name);
    } catch {
      // Expo Go/native module versions can differ. Keep auth usable with the
      // platform's async storage adapter if SecureStore is unavailable.
    }
    return secureValue ?? AsyncStorage.getItem(name);
  },
  setItem: async (name, value) => {
    if (value.length < 1800) {
      try {
        await SecureStore.setItemAsync(name, value);
        await AsyncStorage.removeItem(name);
        return;
      } catch {
        // Fall through to AsyncStorage when SecureStore is unavailable.
      }
    }
    await AsyncStorage.setItem(name, value);
    try { await SecureStore.deleteItemAsync(name); } catch { /* no secure value to remove */ }
  },
  removeItem: async (name) => {
    await AsyncStorage.removeItem(name);
    try { await SecureStore.deleteItemAsync(name); } catch { /* no secure value to remove */ }
  }
};

export const supabase = createClient(url, key, {
  auth: { storage: secureStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false }
});
