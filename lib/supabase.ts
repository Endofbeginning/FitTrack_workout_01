import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Storage adapter that works on all platforms
// Uses SecureStore on native, localStorage on web
const getStorageAdapter = () => {
  if (Platform.OS === 'web') {
    // Web: Use localStorage
    return {
      getItem: (key: string) => {
        if (typeof window !== 'undefined') {
          return Promise.resolve(window.localStorage.getItem(key));
        }
        return Promise.resolve(null);
      },
      setItem: (key: string, value: string) => {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(key, value);
        }
        return Promise.resolve();
      },
      removeItem: (key: string) => {
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(key);
        }
        return Promise.resolve();
      },
    };
  } else {
    // Native: Use SecureStore
    return {
      getItem: (key: string) => {
        return SecureStore.getItemAsync(key);
      },
      setItem: (key: string, value: string) => {
        SecureStore.setItemAsync(key, value);
        return Promise.resolve();
      },
      removeItem: (key: string) => {
        SecureStore.deleteItemAsync(key);
        return Promise.resolve();
      },
    };
  }
};

// Get Supabase URL and Anon Key from environment variables
// Try multiple sources for compatibility across platforms
function getSupabaseConfig() {
  // Try Constants.expoConfig (newer API)
  const fromExpoConfig = Constants.expoConfig?.extra;
  
  // Try Constants.manifest2 (newer Expo SDK)
  const fromManifest2 = Constants.manifest2?.extra;
  
  // Try Constants.manifest (older Expo SDK)
  const fromManifest = (Constants.manifest as any)?.extra;
  
  // Try process.env (works on web and with .env files)
  const fromEnv = process.env;
  
  // Try window.__EXPO_CONFIG__ (web fallback)
  const fromWindow = typeof window !== 'undefined' ? (window as any).__EXPO_CONFIG__?.extra : null;
  
  const supabaseUrl =
    fromExpoConfig?.supabaseUrl ||
    fromManifest2?.supabaseUrl ||
    fromManifest?.supabaseUrl ||
    fromWindow?.supabaseUrl ||
    fromEnv.EXPO_PUBLIC_SUPABASE_URL ||
    '';
    
  const supabaseAnonKey =
    fromExpoConfig?.supabaseAnonKey ||
    fromManifest2?.supabaseAnonKey ||
    fromManifest?.supabaseAnonKey ||
    fromWindow?.supabaseAnonKey ||
    fromEnv.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
    '';

  // Debug logging (only in development)
  if (__DEV__) {
    console.log('🔍 Supabase Config Check:', {
      fromExpoConfig: !!fromExpoConfig?.supabaseUrl,
      fromManifest2: !!fromManifest2?.supabaseUrl,
      fromManifest: !!fromManifest?.supabaseUrl,
      fromWindow: !!fromWindow?.supabaseUrl,
      fromEnv: !!fromEnv.EXPO_PUBLIC_SUPABASE_URL,
      foundUrl: !!supabaseUrl,
      foundKey: !!supabaseAnonKey,
    });
  }

  return { supabaseUrl, supabaseAnonKey };
}

const { supabaseUrl, supabaseAnonKey } = getSupabaseConfig();

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    '❌ Supabase configuration error:',
    '\n  supabaseUrl:',
    supabaseUrl || 'MISSING',
    '\n  supabaseAnonKey:',
    supabaseAnonKey ? 'SET' : 'MISSING',
    '\n\nPlease ensure your app.json has:',
    '\n  "extra": {',
    '\n    "supabaseUrl": "your-url",',
    '\n    "supabaseAnonKey": "your-key"',
    '\n  }',
  );
  throw new Error(
    'Supabase URL and Anon Key are required. Please configure them in app.json extra section.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: getStorageAdapter(),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

