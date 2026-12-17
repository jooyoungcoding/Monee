import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearStoredSession,
  getStoredSession,
  isStoredSessionWithinWindow,
  saveStoredSession,
} from '../src/api/token-storage.ts';
import type { AuthResponse, StoredAuthSession } from '../src/features/auth/auth.type.ts';
import { restoreStoredSession } from '../src/store/auth.store.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const BASE_NOW = Date.parse('2026-12-17T00:00:00Z');

const SAMPLE_USER = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  fullName: 'Nguyen Van A',
  email: 'alice@example.com',
  mobileNumber: '+84912345678',
  dateOfBirth: '2000-05-20',
  createdAt: '2026-12-17T00:00:00Z',
};

function makeSession(refreshDaysAhead: number, sessionDaysAhead: number): StoredAuthSession {
  return {
    accessToken: 'stored-access-token',
    refreshToken: 'stored-refresh-token',
    refreshTokenExpiresAt: new Date(BASE_NOW + refreshDaysAhead * DAY_MS).toISOString(),
    sessionExpiresAt: new Date(BASE_NOW + sessionDaysAhead * DAY_MS).toISOString(),
    user: SAMPLE_USER,
  };
}

test('isStoredSessionWithinWindow enforces 30d refresh and 90d absolute session expiry', () => {
  const session = makeSession(30, 90);
  assert.equal(isStoredSessionWithinWindow(session, BASE_NOW + 15 * DAY_MS), true);
  assert.equal(isStoredSessionWithinWindow(session, BASE_NOW + 30 * DAY_MS), false);
  assert.equal(isStoredSessionWithinWindow(makeSession(100, 90), BASE_NOW + 90 * DAY_MS), false);
});

test('restoreStoredSession returns unauthenticated when storage is empty', async () => {
  await clearStoredSession();
  const result = await restoreStoredSession(BASE_NOW);
  assert.equal(result.status, 'unauthenticated');
  assert.equal(result.session, null);
});

test('restoreStoredSession clears and marks expired when past 90-day session cap', async () => {
  await saveStoredSession(makeSession(30, 90));
  const result = await restoreStoredSession(BASE_NOW + 91 * DAY_MS);
  assert.equal(result.status, 'expired');
  assert.equal(result.session, null);
  assert.equal(await getStoredSession(), null);
});

test('restoreStoredSession silently refreshes and persists rotated tokens within 90 days', async () => {
  const prevUrl = process.env.EXPO_PUBLIC_API_URL;
  const prevFetch = globalThis.fetch;
  process.env.EXPO_PUBLIC_API_URL = 'http://localhost:8080';

  await saveStoredSession(makeSession(30, 90));

  const rotated: AuthResponse = {
    accessToken: 'rotated-access-token',
    refreshToken: 'rotated-refresh-token',
    tokenType: 'Bearer',
    expiresIn: 900,
    refreshTokenExpiresAt: new Date(BASE_NOW + 40 * DAY_MS).toISOString(),
    sessionExpiresAt: new Date(BASE_NOW + 90 * DAY_MS).toISOString(),
    user: SAMPLE_USER,
  };

  globalThis.fetch = (async () =>
    new Response(JSON.stringify(rotated), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;

  try {
    const result = await restoreStoredSession(BASE_NOW + 10 * DAY_MS);
    assert.equal(result.status, 'authenticated');
    assert.equal(result.session?.accessToken, 'rotated-access-token');
    assert.equal(result.session?.refreshToken, 'rotated-refresh-token');

    const persisted = await getStoredSession();
    assert.equal(persisted?.refreshToken, 'rotated-refresh-token');
  } finally {
    await clearStoredSession();
    globalThis.fetch = prevFetch;
    if (prevUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = prevUrl;
  }
});

test('restoreStoredSession clears session when backend rejects refresh token with 401', async () => {
  const prevUrl = process.env.EXPO_PUBLIC_API_URL;
  const prevFetch = globalThis.fetch;
  process.env.EXPO_PUBLIC_API_URL = 'http://localhost:8080';

  await saveStoredSession(makeSession(30, 90));

  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ status: 401, message: 'Refresh token has been revoked' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;

  try {
    const result = await restoreStoredSession(BASE_NOW + 5 * DAY_MS);
    assert.equal(result.status, 'expired');
    assert.equal(await getStoredSession(), null);
  } finally {
    await clearStoredSession();
    globalThis.fetch = prevFetch;
    if (prevUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = prevUrl;
  }
});

test('restoreStoredSession keeps valid 90-day session when offline', async () => {
  const prevUrl = process.env.EXPO_PUBLIC_API_URL;
  const prevFetch = globalThis.fetch;
  process.env.EXPO_PUBLIC_API_URL = 'http://localhost:8080';

  await saveStoredSession(makeSession(30, 90));

  globalThis.fetch = (async () => {
    throw new TypeError('Network request failed');
  }) as typeof fetch;

  try {
    const result = await restoreStoredSession(BASE_NOW + 5 * DAY_MS);
    assert.equal(result.status, 'authenticated');
    assert.equal(result.session?.user.email, SAMPLE_USER.email);
    assert.notEqual(await getStoredSession(), null);
  } finally {
    await clearStoredSession();
    globalThis.fetch = prevFetch;
    if (prevUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = prevUrl;
  }
});
