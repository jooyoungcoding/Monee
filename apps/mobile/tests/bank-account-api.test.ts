import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearStoredSession,
  getStoredSession,
  saveStoredTokens,
} from '../src/api/token-storage.ts';
import type { AuthResponse } from '../src/features/auth/auth.type.ts';
import {
  createBankAccount,
  getBankAccount,
  listBankAccounts,
} from '../src/features/bank-accounts/bank-account.api.ts';
import type { BankAccount } from '../src/features/bank-accounts/bank-account.type.ts';
import { useAuthStore } from '../src/store/auth.store.ts';

const MOCK_BANK_ACCOUNT: BankAccount = {
  id: '770e8400-e29b-41d4-a716-446655440000',
  userId: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Main Balance',
  currency: 'VND',
  initialBalance: 15000000,
  currentBalance: 15000000,
  setupMethod: 'manual',
  isDefault: true,
  isArchived: false,
  createdAt: '2026-12-21T07:45:00Z',
  updatedAt: '2026-12-21T07:45:00Z',
};

test('createBankAccount posts initialBalance to /api/bank-accounts with Bearer token', async () => {
  const prevUrl = process.env.EXPO_PUBLIC_API_URL;
  const prevFetch = globalThis.fetch;
  process.env.EXPO_PUBLIC_API_URL = 'http://localhost:8080';

  await saveStoredTokens({
    accessToken: 'valid-access-token',
    refreshToken: 'valid-refresh-token',
    refreshTokenExpiresAt: '2027-01-20T00:00:00Z',
    sessionExpiresAt: '2027-03-21T00:00:00Z',
  });

  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedInit = init;
    return new Response(JSON.stringify(MOCK_BANK_ACCOUNT), {
      status: 201,
      headers: {
        'Content-Type': 'application/json',
        Location: `/api/bank-accounts/${MOCK_BANK_ACCOUNT.id}`,
      },
    });
  }) as typeof fetch;

  try {
    const created = await createBankAccount({
      initialBalance: 15000000,
      currency: 'VND',
    });

    assert.equal(capturedUrl, 'http://localhost:8080/api/bank-accounts');
    assert.equal(capturedInit?.method, 'POST');
    const headers = capturedInit?.headers as Record<string, string>;
    assert.equal(headers.Authorization, 'Bearer valid-access-token');
    assert.equal(headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(String(capturedInit?.body)), {
      initialBalance: 15000000,
      currency: 'VND',
    });
    assert.equal(created.id, MOCK_BANK_ACCOUNT.id);
    assert.equal(created.initialBalance, 15000000);
    assert.equal(created.setupMethod, 'manual');
  } finally {
    await clearStoredSession();
    globalThis.fetch = prevFetch;
    if (prevUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = prevUrl;
  }
});

test('listBankAccounts and getBankAccount send authenticated GET requests', async () => {
  const prevUrl = process.env.EXPO_PUBLIC_API_URL;
  const prevFetch = globalThis.fetch;
  process.env.EXPO_PUBLIC_API_URL = 'http://localhost:8080';

  await saveStoredTokens({
    accessToken: 'valid-access-token',
    refreshToken: 'valid-refresh-token',
    refreshTokenExpiresAt: '2027-01-20T00:00:00Z',
    sessionExpiresAt: '2027-03-21T00:00:00Z',
  });

  const seenRequests: string[] = [];

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const headers = (init?.headers ?? {}) as Record<string, string>;
    assert.equal(headers.Authorization, 'Bearer valid-access-token');
    seenRequests.push(`${init?.method ?? 'GET'} ${url}`);

    if (url.endsWith('/api/bank-accounts')) {
      return new Response(JSON.stringify([MOCK_BANK_ACCOUNT]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(MOCK_BANK_ACCOUNT), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const accounts = await listBankAccounts();
    assert.equal(accounts.length, 1);
    assert.equal(accounts[0].currency, 'VND');

    const single = await getBankAccount(MOCK_BANK_ACCOUNT.id);
    assert.equal(single.id, MOCK_BANK_ACCOUNT.id);

    assert.deepEqual(seenRequests, [
      'GET http://localhost:8080/api/bank-accounts',
      `GET http://localhost:8080/api/bank-accounts/${MOCK_BANK_ACCOUNT.id}`,
    ]);
  } finally {
    await clearStoredSession();
    globalThis.fetch = prevFetch;
    if (prevUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = prevUrl;
  }
});

test('markAccountActive transitions stored session and store user status to active', async () => {
  await clearStoredSession();

  const initialAuth: AuthResponse = {
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    tokenType: 'Bearer',
    expiresIn: 900,
    refreshTokenExpiresAt: '2027-01-20T00:00:00Z',
    sessionExpiresAt: '2027-03-21T00:00:00Z',
    user: {
      id: '550e8400-e29b-41d4-a716-446655440000',
      fullName: 'Alice Nguyen',
      email: 'alice@example.com',
      mobileNumber: '+84912345678',
      dateOfBirth: '2000-05-20',
      accountStatus: 'balance_setup',
      createdAt: '2026-12-21T07:45:00Z',
    },
  };

  try {
    await useAuthStore.getState().setSession(initialAuth);
    assert.equal(useAuthStore.getState().user?.accountStatus, 'balance_setup');

    await useAuthStore.getState().markAccountActive();

    assert.equal(useAuthStore.getState().user?.accountStatus, 'active');
    const stored = await getStoredSession();
    assert.equal(stored?.user.accountStatus, 'active');
  } finally {
    await useAuthStore.getState().clearSession();
  }
});
