import 'react-native-url-polyfill/auto';
import { createClient, type SupportedStorage } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error('Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in rider-app/.env');

const browserStorage: SupportedStorage = {
  getItem: async (name) => globalThis.localStorage?.getItem(name) ?? null,
  setItem: async (name, value) => { globalThis.localStorage?.setItem(name, value); },
  removeItem: async (name) => { globalThis.localStorage?.removeItem(name); }
};

export const supabase = createClient(url, key, {
  auth: { storage: browserStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false }
});
