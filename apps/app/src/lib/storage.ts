import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThemeStorage } from '@trivia/ui';

/**
 * AsyncStorage uses localStorage on the web and native storage on device.
 * Everything that outlives a render goes through this module.
 */

export const THEME_KEY = 'trivia.theme';
export const TOKEN_KEY = 'trivia.token';

export const themeStorage: ThemeStorage = {
  async getItem(key) {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async setItem(key, value) {
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      /* storage can be unavailable in private modes — the theme still works */
    }
  },
};

export async function getToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setToken(token: string | null): Promise<void> {
  try {
    if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
    else await AsyncStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}
