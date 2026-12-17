import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveApiUrl } from '../src/api/base-url.ts';
import { ApiError, apiFetch, configureApiDevHost, getErrorMessage, parseApiErrorPayload } from '../src/api/client.ts';
import { clearStoredTokens, saveStoredTokens } from '../src/api/token-storage.ts';
import { loginAccount, logoutAccount } from '../src/features/auth/auth.api.ts';
import type { AuthResponse } from '../src/features/auth/auth.type.ts';

const MOCK_AUTH_RESPONSE: AuthResponse = {
  accessToken: 'new-access-token',
  refreshToken: 'new-refresh-token',
  tokenType: 'Bearer',
  expiresIn: 900,
  refreshTokenExpiresAt: '2027-01-16T00:00:00Z',
  sessionExpiresAt: '2027-03-17T00:00:00Z',
  user: {
    id: '550e8400-e29b-41d4-a716-446655440000',
    fullName: 'Nguyen Van A',
    email: 'alice@example.com',
    mobileNumber: '+84912345678',
    dateOfBirth: '2000-05-20',
    createdAt: '2026-12-17T00:00:00Z',
  },
};

test('parseApiErrorPayload prefers first field validation message', () => {
  const err = parseApiErrorPayload(400, {
    status: 400,
    message: 'Validation failed',
    errors: {
      dateOfBirth: 'Date of birth must be in the past',
      email: 'Email format is invalid',
    },
  });

  assert.ok(err instanceof ApiError);
  assert.equal(err.status, 400);
  assert.equal(err.getFirstErrorMessage(), 'Date of birth must be in the past');
});

test('apiFetch posts JSON to /api/auth/register without Authorization header when auth is false', async () => {
  const prevUrl = process.env.EXPO_PUBLIC_API_URL;
  const prevFetch = globalThis.fetch;
  process.env.EXPO_PUBLIC_API_URL = 'http://localhost:8080';

  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedInit = init;
    return new Response(JSON.stringify(MOCK_AUTH_RESPONSE), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const res = await apiFetch<AuthResponse>('/api/auth/register', {
      method: 'POST',
      auth: false,
      body: {
        fullName: 'Nguyen Van A',
        email: 'alice@example.com',
        mobileNumber: '+84912345678',
        dateOfBirth: '2000-05-20',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
    });

    assert.equal(capturedUrl, 'http://localhost:8080/api/auth/register');
    assert.equal(capturedInit?.method, 'POST');
    const headers = capturedInit?.headers as Record<string, string>;
    assert.equal(headers['Content-Type'], 'application/json');
    assert.equal(headers.Authorization, undefined);
    assert.equal(res.user.email, 'alice@example.com');
  } finally {
    globalThis.fetch = prevFetch;
    if (prevUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = prevUrl;
  }
});

test('resolveApiUrl auto-replaces emulator host with LAN IP on physical devices', () => {
  assert.equal(
    resolveApiUrl('http://10.0.2.2:8080', '192.168.1.25:8081'),
    'http://192.168.1.25:8080',
  );
  assert.equal(
    resolveApiUrl(undefined, '192.168.1.25:8081'),
    'http://192.168.1.25:8080',
  );
  // Emulator / tunnel / production URLs stay untouched.
  assert.equal(
    resolveApiUrl('http://10.0.2.2:8080', '10.0.2.2:8081'),
    'http://10.0.2.2:8080',
  );
  assert.equal(
    resolveApiUrl('http://10.0.2.2:8080', 'abc.exp.direct:80'),
    'http://10.0.2.2:8080',
  );
  assert.equal(
    resolveApiUrl('https://api.finzeli.com', '192.168.1.25:8081'),
    'https://api.finzeli.com',
  );
});

test('apiFetch wraps missing EXPO_PUBLIC_API_URL into ApiError and getErrorMessage handles plain Errors', async () => {
  const prevUrl = process.env.EXPO_PUBLIC_API_URL;
  delete process.env.EXPO_PUBLIC_API_URL;
  configureApiDevHost(null);
  try {
    await assert.rejects(
      () => apiFetch('/api/auth/register', { method: 'POST', auth: false }),
      (err: unknown) => {
        assert.ok(err instanceof ApiError);
        assert.equal(err.status, 0);
        assert.match(err.message, /EXPO_PUBLIC_API_URL/);
        return true;
      },
    );
    assert.equal(getErrorMessage(new Error('Plain runtime error')), 'Plain runtime error');
  } finally {
    if (prevUrl !== undefined) process.env.EXPO_PUBLIC_API_URL = prevUrl;
  }
});

test('apiFetch coalesces parallel 401 responses into a single refresh call and retries', async () => {
  const prevUrl = process.env.EXPO_PUBLIC_API_URL;
  const prevFetch = globalThis.fetch;
  process.env.EXPO_PUBLIC_API_URL = 'http://localhost:8080';

  await saveStoredTokens({
    accessToken: 'expired-access-token',
    refreshToken: 'old-refresh-token',
    refreshTokenExpiresAt: '2027-01-16T00:00:00Z',
    sessionExpiresAt: '2027-03-17T00:00:00Z',
  });

  let refreshCalls = 0;

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const headers = (init?.headers ?? {}) as Record<string, string>;

    if (url.endsWith('/api/auth/refresh')) {
      refreshCalls += 1;
      await new Promise((resolve) => setTimeout(resolve, 15));
      return new Response(JSON.stringify(MOCK_AUTH_RESPONSE), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (headers.Authorization === 'Bearer expired-access-token') {
      return new Response(JSON.stringify({ status: 401, message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    assert.equal(headers.Authorization, 'Bearer new-access-token');
    return new Response(JSON.stringify({ ok: true, path: url }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const [first, second] = await Promise.all([
      apiFetch<{ ok: boolean; path: string }>('/api/users/me'),
      apiFetch<{ ok: boolean; path: string }>('/api/budgets'),
    ]);

    assert.equal(refreshCalls, 1);
    assert.equal(first.ok, true);
    assert.equal(second.ok, true);
  } finally {
    await clearStoredTokens();
    globalThis.fetch = prevFetch;
    if (prevUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = prevUrl;
  }
});

test('loginAccount posts credentials to /api/auth/login and logoutAccount handles 204', async () => {
  const prevUrl = process.env.EXPO_PUBLIC_API_URL;
  const prevFetch = globalThis.fetch;
  process.env.EXPO_PUBLIC_API_URL = 'http://localhost:8080';

  const seenPaths: string[] = [];

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    seenPaths.push(`${init?.method ?? 'GET'} ${url}`);

    if (url.endsWith('/api/auth/login')) {
      return new Response(JSON.stringify(MOCK_AUTH_RESPONSE), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.endsWith('/api/auth/logout')) {
      return new Response(null, { status: 204 });
    }
    throw new Error(`Unexpected URL: ${url}`);
  }) as typeof fetch;

  try {
    const auth = await loginAccount({
      email: 'alice@example.com',
      password: 'Password123!',
    });
    assert.equal(auth.accessToken, 'new-access-token');

    const logoutResult = await logoutAccount({ refreshToken: auth.refreshToken });
    assert.equal(logoutResult, undefined);
    assert.deepEqual(seenPaths, [
      'POST http://localhost:8080/api/auth/login',
      'POST http://localhost:8080/api/auth/logout',
    ]);
  } finally {
    globalThis.fetch = prevFetch;
    if (prevUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = prevUrl;
  }
});
