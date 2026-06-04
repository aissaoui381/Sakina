import AsyncStorage from '@react-native-async-storage/async-storage';

export async function cacheSet<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key);
  if (raw === null) return null;
  return JSON.parse(raw) as T;
}

export async function cacheRemove(key: string): Promise<void> {
  await AsyncStorage.removeItem(key);
}

export async function cacheSetWithTTL<T>(
  key: string,
  value: T,
  ttlMs: number
): Promise<void> {
  await AsyncStorage.setItem(
    key,
    JSON.stringify({ value, expiresAt: Date.now() + ttlMs })
  );
}

export async function cacheGetWithTTL<T>(key: string): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key);
  if (raw === null) return null;
  const parsed = JSON.parse(raw) as { value: T; expiresAt: number };
  if (Date.now() > parsed.expiresAt) {
    await AsyncStorage.removeItem(key);
    return null;
  }
  return parsed.value;
}
