export interface RegisterRequest {
  fullName: string;
  email: string;
  mobileNumber: string;
  dateOfBirth: string; // ISO YYYY-MM-DD
  password: string;
  confirmPassword: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export type AccountStatus = 'balance_setup' | 'active';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  dateOfBirth: string;
  accountStatus?: AccountStatus;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  sessionExpiresAt: string;
}

export interface AuthResponse extends AuthTokens {
  tokenType: 'Bearer';
  expiresIn: number;
  user: AuthUser;
}

export interface StoredAuthSession extends AuthTokens {
  user: AuthUser;
}

export type SessionRestoreStatus = 'authenticated' | 'expired' | 'unauthenticated';
