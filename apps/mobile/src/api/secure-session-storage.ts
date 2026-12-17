import * as SecureStore from 'expo-secure-store';
import type { StoredAuthSession } from '../features/auth/auth.type';
import {
  type SessionStorageAdapter,
  setSessionStorageAdapter,
} from './token-storage';

const SESSION_STORAGE_KEY = 'finzeli_auth_session_v1';

let cachedSession: StoredAuthSession | null | undefined;

function isValidStoredSession(value: unknown): value is StoredAuthSession {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  const user = obj.user as Record<string, unknown> | undefined;
  return (
    typeof obj.accessToken === 'string' &&
    typeof obj.refreshToken === 'string' &&
    typeof obj.refreshTokenExpiresAt === 'string' &&
    typeof obj.sessionExpiresAt === 'string' &&
    Boolean(user) &&
    typeof user?.id === 'string' &&
    typeof user?.email === 'string' &&
    typeof user?.fullName === 'string'
  );
}

const secureStoreAdapter: SessionStorageAdapter = {
  async getSession() {
    if (cachedSession !== undefined) {
      return cachedSession;
    }
    try {
      const raw = await SecureStore.getItemAsync(SESSION_STORAGE_KEY);
      if (!raw) {
        cachedSession = null;
        return null;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!isValidStoredSession(parsed)) {
        await SecureStore.deleteItemAsync(SESSION_STORAGE_KEY);
        cachedSession = null;
        return null;
      }
      cachedSession = parsed;
      return parsed;
    } catch {
      cachedSession = null;
      return null;
    }
  },
  async setSession(session) {
    cachedSession = session;
    await SecureStore.setItemAsync(SESSION_STORAGE_KEY, JSON.stringify(session));
  },
  async clearSession() {
    cachedSession = null;
    try {
      await SecureStore.deleteItemAsync(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors when key does not exist.
    }
  },
};

export function installSecureSessionStorage(): void {
  setSessionStorageAdapter(secureStoreAdapter);
}
