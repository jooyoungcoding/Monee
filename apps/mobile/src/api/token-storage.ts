import type {
  AuthTokens,
  StoredAuthSession,
} from '../features/auth/auth.type.ts';

export const MAX_SESSION_DAYS = 90;
export const MAX_SESSION_DURATION_MS = MAX_SESSION_DAYS * 24 * 60 * 60 * 1000;

export interface SessionStorageAdapter {
  getSession(): Promise<StoredAuthSession | null>;
  setSession(session: StoredAuthSession): Promise<void>;
  clearSession(): Promise<void>;
}

let inMemorySession: StoredAuthSession | null = null;
let inMemoryTokensOnly: AuthTokens | null = null;

const memoryAdapter: SessionStorageAdapter = {
  async getSession() {
    return inMemorySession;
  },
  async setSession(session) {
    inMemorySession = session;
  },
  async clearSession() {
    inMemorySession = null;
  },
};

let activeAdapter: SessionStorageAdapter = memoryAdapter;

export function setSessionStorageAdapter(adapter: SessionStorageAdapter): void {
  activeAdapter = adapter;
}

export function isStoredSessionWithinWindow(
  session: Pick<AuthTokens, 'refreshTokenExpiresAt' | 'sessionExpiresAt'>,
  nowMs: number = Date.now(),
): boolean {
  const refreshExpMs = Date.parse(session.refreshTokenExpiresAt);
  const sessionExpMs = Date.parse(session.sessionExpiresAt);
  if (!Number.isFinite(refreshExpMs) || !Number.isFinite(sessionExpMs)) {
    return false;
  }
  return nowMs < refreshExpMs && nowMs < sessionExpMs;
}

export async function getStoredSession(): Promise<StoredAuthSession | null> {
  return activeAdapter.getSession();
}

export async function saveStoredSession(session: StoredAuthSession): Promise<void> {
  inMemoryTokensOnly = {
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
    refreshTokenExpiresAt: session.refreshTokenExpiresAt,
    sessionExpiresAt: session.sessionExpiresAt,
  };
  await activeAdapter.setSession(session);
}

export async function clearStoredSession(): Promise<void> {
  inMemoryTokensOnly = null;
  await activeAdapter.clearSession();
}

export async function getStoredTokens(): Promise<AuthTokens | null> {
  const session = await activeAdapter.getSession();
  if (session) {
    return {
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      refreshTokenExpiresAt: session.refreshTokenExpiresAt,
      sessionExpiresAt: session.sessionExpiresAt,
    };
  }
  return inMemoryTokensOnly;
}

export async function saveStoredTokens(tokens: AuthTokens): Promise<void> {
  inMemoryTokensOnly = tokens;
  const existing = await activeAdapter.getSession();
  if (existing) {
    await activeAdapter.setSession({
      ...tokens,
      user: existing.user,
    });
  }
}

export async function clearStoredTokens(): Promise<void> {
  await clearStoredSession();
}
