/**
 * Clerk token cache.
 *
 * On native we persist the session token in the OS secure keystore via
 * expo-secure-store. On web, SecureStore is unavailable — returning `undefined`
 * tells Clerk to fall back to its own browser storage.
 */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export interface TokenCache {
  getToken: (key: string) => Promise<string | null | undefined>;
  saveToken: (key: string, token: string) => Promise<void>;
  clearToken?: (key: string) => void;
}

const secureStoreCache: TokenCache = {
  async getToken(key) {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async saveToken(key, token) {
    try {
      await SecureStore.setItemAsync(key, token);
    } catch {
      // ignore write failures — Clerk will re-fetch a token if needed
    }
  },
};

export const tokenCache: TokenCache | undefined =
  Platform.OS === 'web' ? undefined : secureStoreCache;
