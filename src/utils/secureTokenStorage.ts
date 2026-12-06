import AsyncStorage from '@react-native-async-storage/async-storage';

const DRIVER_TOKEN_KEY = 'driverToken';

type SecureStoreLike = {
  getItemAsync?: (key: string) => Promise<string | null>;
  setItemAsync?: (key: string, value: string) => Promise<void>;
  deleteItemAsync?: (key: string) => Promise<void>;
};

function getNativeSecureStore(): SecureStoreLike | null {
  try {
    // Load dynamically to access hardware-backed Keystore / Keychain encryption
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-secure-store') as SecureStoreLike;
    if (mod && typeof mod.getItemAsync === 'function' && typeof mod.setItemAsync === 'function') {
      return mod;
    }
  } catch {
    // expo-secure-store unavailable
  }
  return null;
}

export async function setDriverToken(token: string): Promise<void> {
  const store = getNativeSecureStore();
  if (!store?.setItemAsync) {
    throw new Error('Secure credential storage is unavailable on this device');
  }
  await store.setItemAsync(DRIVER_TOKEN_KEY, token);
  // Purge any plaintext legacy entry in AsyncStorage (ASVS V14.3)
  await AsyncStorage.removeItem(DRIVER_TOKEN_KEY).catch(() => {});
}

export async function getDriverToken(): Promise<string | null> {
  const store = getNativeSecureStore();
  if (!store?.getItemAsync) {
    return null;
  }
  const secureVal = await store.getItemAsync(DRIVER_TOKEN_KEY);
  if (secureVal) {
    return secureVal;
  }
  // Remove any legacy unencrypted token rather than continuing to trust plaintext AsyncStorage
  await AsyncStorage.removeItem(DRIVER_TOKEN_KEY).catch(() => {});
  return null;
}

export async function clearDriverToken(): Promise<void> {
  const store = getNativeSecureStore();
  if (store?.deleteItemAsync) {
    await store.deleteItemAsync(DRIVER_TOKEN_KEY).catch(() => {});
  }
  await AsyncStorage.removeItem(DRIVER_TOKEN_KEY).catch(() => {});
}
