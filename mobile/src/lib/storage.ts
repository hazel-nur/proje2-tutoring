// Token'lar SecureStore'da (iOS Keychain / Android Keystore) saklanır.
// Web'de SecureStore yoktur; sadece geliştirme kolaylığı için localStorage'a düşer.
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const web = Platform.OS === 'web';

export async function saveItem(key: string, value: string): Promise<void> {
  if (web) {
    globalThis.localStorage?.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function readItem(key: string): Promise<string | null> {
  if (web) return globalThis.localStorage?.getItem(key) ?? null;
  return SecureStore.getItemAsync(key);
}

export async function removeItem(key: string): Promise<void> {
  if (web) {
    globalThis.localStorage?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const KEYS = { access: 'tutoring_access', refresh: 'tutoring_refresh', user: 'tutoring_user' };
