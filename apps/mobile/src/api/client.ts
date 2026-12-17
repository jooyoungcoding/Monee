import type { AuthResponse } from '../features/auth/auth.type';
import { resolveApiUrl } from './base-url.ts';
import {
  clearStoredSession,
  getStoredTokens,
  saveStoredSession,
} from './token-storage.ts';

const DEFAULT_TIMEOUT_MS = 10_000;
const REFRESH_ENDPOINT = '/api/auth/refresh';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequestOptions<TBody = unknown> {
  method?: HttpMethod;
  body?: TBody;
  headers?: Record<string, string>;
  auth?: boolean;
  timeoutMs?: number;
}

export interface ApiErrorBody {
  timestamp?: string;
  status?: number;
  message?: string;
  errors?: Record<string, string>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }

  getFirstErrorMessage(): string {
    if (this.fieldErrors) {
      const firstFieldMessage = Object.values(this.fieldErrors).find((msg) => Boolean(msg?.trim()));
      if (firstFieldMessage) return firstFieldMessage;
    }
    return this.message;
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.getFirstErrorMessage();
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

interface SessionLifecycleHooks {
  onTokensRefreshed?: (response: AuthResponse) => void;
  onSessionExpired?: () => void;
}

let sessionHooks: SessionLifecycleHooks = {};
let inflightRefresh: Promise<string | null> | null = null;
let configuredDevHostUri: string | null = null;

export function configureApiSessionHooks(hooks: SessionLifecycleHooks): void {
  sessionHooks = hooks;
}

export function configureApiDevHost(hostUri: string | null | undefined): void {
  configuredDevHostUri = hostUri ?? null;
}

export function getResolvedApiBaseUrl(): string {
  return resolveApiUrl(process.env.EXPO_PUBLIC_API_URL, configuredDevHostUri);
}

export function parseApiErrorPayload(status: number, payload: unknown): ApiError {
  if (payload && typeof payload === 'object') {
    const body = payload as ApiErrorBody;
    const message =
      typeof body.message === 'string' && body.message.trim()
        ? body.message.trim()
        : `Request failed with status ${status}`;
    const fieldErrors =
      body.errors && typeof body.errors === 'object' ? body.errors : undefined;
    return new ApiError(status, message, fieldErrors);
  }
  return new ApiError(status, `Request failed with status ${status}`);
}

async function readResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function rawRequest<TResponse>(
  path: string,
  options: ApiRequestOptions,
  accessToken?: string,
): Promise<{ status: number; ok: boolean; data: unknown }> {
  let baseUrl: string;
  try {
    baseUrl = getResolvedApiBaseUrl();
  } catch (error) {
    const message =
      error instanceof Error && error.message.trim()
        ? error.message
        : 'API URL is not configured.';
    throw new ApiError(0, message);
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  try {
    const response = await fetch(`${baseUrl}${normalizedPath}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    const data = await readResponseBody(response);
    return { status: response.status, ok: response.ok, data: data as TResponse };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(0, `Request timed out (${baseUrl}). Please try again.`);
    }
    throw new ApiError(
      0,
      `Unable to reach server (${baseUrl}). Ensure backend is running and port is open.`,
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  inflightRefresh = (async () => {
    const stored = await getStoredTokens();
    if (!stored?.refreshToken) {
      await clearStoredSession();
      sessionHooks.onSessionExpired?.();
      return null;
    }

    try {
      const result = await rawRequest<AuthResponse>(REFRESH_ENDPOINT, {
        method: 'POST',
        body: { refreshToken: stored.refreshToken },
        auth: false,
      });

      if (!result.ok || !result.data || typeof result.data !== 'object') {
        if (result.status === 401 || result.status === 403) {
          await clearStoredSession();
          sessionHooks.onSessionExpired?.();
        }
        return null;
      }

      const authResponse = result.data as AuthResponse;
      await saveStoredSession({
        accessToken: authResponse.accessToken,
        refreshToken: authResponse.refreshToken,
        refreshTokenExpiresAt: authResponse.refreshTokenExpiresAt,
        sessionExpiresAt: authResponse.sessionExpiresAt,
        user: authResponse.user,
      });
      sessionHooks.onTokensRefreshed?.(authResponse);
      return authResponse.accessToken;
    } catch {
      return null;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

export async function apiFetch<TResponse, TBody = unknown>(
  path: string,
  options: ApiRequestOptions<TBody> = {},
): Promise<TResponse> {
  const requiresAuth = options.auth ?? true;
  const storedTokens = requiresAuth ? await getStoredTokens() : null;
  const firstAttempt = await rawRequest<TResponse>(
    path,
    options,
    storedTokens?.accessToken,
  );

  if (firstAttempt.ok) {
    return firstAttempt.data as TResponse;
  }

  if (firstAttempt.status === 401 && requiresAuth && path !== REFRESH_ENDPOINT) {
    const refreshedAccessToken = await refreshAccessTokenSingleFlight();
    if (refreshedAccessToken) {
      const retryAttempt = await rawRequest<TResponse>(path, options, refreshedAccessToken);
      if (retryAttempt.ok) {
        return retryAttempt.data as TResponse;
      }
      throw parseApiErrorPayload(retryAttempt.status, retryAttempt.data);
    }
  }

  throw parseApiErrorPayload(firstAttempt.status, firstAttempt.data);
}
