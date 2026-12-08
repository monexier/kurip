import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

// The publishable key is safe to ship in the app: row-level security protects the data.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://vgrlqhgyfjxqireccrbi.supabase.co';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_k4xbb3beu0fMKrDQR6nhHg_ZFsdRRvp';

export const isConfigured = Boolean(url && anonKey);

export const supabase = createClient(url || 'https://example.supabase.co', anonKey || 'missing', {
  auth: {
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // Magic links come back to the app as kurip://auth?code=... (see src/app/auth.tsx)
    flowType: 'pkce',
  },
});

// Keep the session fresh only while the app is in the foreground.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
