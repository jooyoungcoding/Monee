import { apiFetch } from '../../api/client.ts';
import type {
  AuthResponse,
  LoginRequest,
  RefreshTokenRequest,
  RegisterRequest,
} from './auth.type.ts';

export function registerAccount(payload: RegisterRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse, RegisterRequest>('/api/auth/register', {
    method: 'POST',
    body: payload,
    auth: false,
  });
}

export function loginAccount(payload: LoginRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse, LoginRequest>('/api/auth/login', {
    method: 'POST',
    body: payload,
    auth: false,
  });
}

export function refreshSession(payload: RefreshTokenRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse, RefreshTokenRequest>('/api/auth/refresh', {
    method: 'POST',
    body: payload,
    auth: false,
  });
}

export function logoutAccount(payload: RefreshTokenRequest): Promise<void> {
  return apiFetch<void, RefreshTokenRequest>('/api/auth/logout', {
    method: 'POST',
    body: payload,
    auth: false,
  });
}
