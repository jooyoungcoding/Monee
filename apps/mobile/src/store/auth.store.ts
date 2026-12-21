import { create } from 'zustand';
import { ApiError, configureApiSessionHooks } from '../api/client.ts';
import {
  clearStoredSession,
  getStoredSession,
  isStoredSessionWithinWindow,
  saveStoredSession,
} from '../api/token-storage.ts';
import { refreshSession } from '../features/auth/auth.api.ts';
import type {
  AuthResponse,
  AuthUser,
  SessionRestoreStatus,
  StoredAuthSession,
} from '../features/auth/auth.type.ts';

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  sessionExpiresAt: string | null;
  isRestoring: boolean;
  setSession: (auth: AuthResponse) => Promise<void>;
  markAccountActive: () => Promise<void>;
  clearSession: () => Promise<void>;
  restoreSession: () => Promise<SessionRestoreStatus>;
}

let inflightRestore: Promise<SessionRestoreStatus> | null = null;

function toStoredSession(auth: AuthResponse): StoredAuthSession {
  return {
    accessToken: auth.accessToken,
    refreshToken: auth.refreshToken,
    refreshTokenExpiresAt: auth.refreshTokenExpiresAt,
    sessionExpiresAt: auth.sessionExpiresAt,
    user: auth.user,
  };
}

export async function restoreStoredSession(
  nowMs: number = Date.now(),
): Promise<{ status: SessionRestoreStatus; session: StoredAuthSession | null }> {
  const stored = await getStoredSession();
  if (!stored?.refreshToken || !stored.user) {
    return { status: 'unauthenticated', session: null };
  }

  if (!isStoredSessionWithinWindow(stored, nowMs)) {
    await clearStoredSession();
    return { status: 'expired', session: null };
  }

  try {
    const refreshed = await refreshSession({ refreshToken: stored.refreshToken });
    const nextSession = toStoredSession(refreshed);
    await saveStoredSession(nextSession);
    return { status: 'authenticated', session: nextSession };
  } catch (error) {
    // Only invalidate the stored 90-day session when the server explicitly rejects
    // the refresh token (revoked, rotated reuse, or expired on backend).
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      await clearStoredSession();
      return { status: 'expired', session: null };
    }
    // Temporary network/offline outage while still inside the 90-day window:
    // keep the stored session so the user enters Home seamlessly.
    return { status: 'authenticated', session: stored };
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  sessionExpiresAt: null,
  isRestoring: false,
  setSession: async (auth) => {
    await saveStoredSession(toStoredSession(auth));
    set({
      user: auth.user,
      isAuthenticated: true,
      sessionExpiresAt: auth.sessionExpiresAt,
    });
  },
  markAccountActive: async () => {
    const stored = await getStoredSession();
    if (stored?.user) {
      await saveStoredSession({
        ...stored,
        user: {
          ...stored.user,
          accountStatus: 'active',
        },
      });
    }
    set((state) => ({
      user: state.user
        ? { ...state.user, accountStatus: 'active' }
        : state.user,
    }));
  },
  clearSession: async () => {
    await clearStoredSession();
    set({
      user: null,
      isAuthenticated: false,
      sessionExpiresAt: null,
    });
  },
  restoreSession: () => {
    if (inflightRestore) {
      return inflightRestore;
    }

    set({ isRestoring: true });
    inflightRestore = (async () => {
      try {
        const result = await restoreStoredSession();
        if (result.status === 'authenticated' && result.session) {
          set({
            user: result.session.user,
            isAuthenticated: true,
            sessionExpiresAt: result.session.sessionExpiresAt,
          });
        } else {
          set({
            user: null,
            isAuthenticated: false,
            sessionExpiresAt: null,
          });
        }
        return result.status;
      } finally {
        set({ isRestoring: false });
        inflightRestore = null;
      }
    })();

    return inflightRestore;
  },
}));

configureApiSessionHooks({
  onTokensRefreshed: (auth) => {
    useAuthStore.setState({
      user: auth.user,
      isAuthenticated: true,
      sessionExpiresAt: auth.sessionExpiresAt,
    });
  },
  onSessionExpired: () => {
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      sessionExpiresAt: null,
    });
  },
});
