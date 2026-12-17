import { apiFetch } from '../../api/client.ts';
import type {
  AuthResponse,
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

export function refreshSession(payload: RefreshTokenRequest): Promise<AuthResponse> {
  return apiFetch<AuthResponse, RefreshTokenRequest>('/api/auth/refresh', {
    method: 'POST',
    body: payload,
    auth: false,
  });
}
