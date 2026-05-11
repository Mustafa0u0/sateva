import * as SecureStore from 'expo-secure-store';
import { MobileSession } from '../api/client';

const SESSION_KEY = 'sateva-mobile-session';

export const loadSession = async (): Promise<MobileSession | null> => {
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  return raw ? (JSON.parse(raw) as MobileSession) : null;
};

export const saveSession = async (session: MobileSession): Promise<void> => {
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
};

export const clearSession = async (): Promise<void> => {
  await SecureStore.deleteItemAsync(SESSION_KEY);
};
