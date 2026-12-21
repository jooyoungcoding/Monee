import type { CurrencyCode } from './balance-format.ts';

export type BankAccountSetupMethod =
  | 'scan_balance'
  | 'import_statement'
  | 'manual';

export interface CreateBankAccountRequest {
  initialBalance: number;
  currency?: CurrencyCode | string;
  name?: string;
  isDefault?: boolean;
}

export interface BankAccount {
  id: string;
  userId: string;
  name: string;
  currency: string;
  initialBalance: number;
  currentBalance: number;
  setupMethod: BankAccountSetupMethod;
  isDefault: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}
