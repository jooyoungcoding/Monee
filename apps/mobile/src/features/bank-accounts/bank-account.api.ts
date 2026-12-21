import { apiFetch } from '../../api/client.ts';
import type {
  BankAccount,
  CreateBankAccountRequest,
} from './bank-account.type.ts';

export function createBankAccount(
  payload: CreateBankAccountRequest,
): Promise<BankAccount> {
  return apiFetch<BankAccount, CreateBankAccountRequest>('/api/bank-accounts', {
    method: 'POST',
    body: payload,
  });
}

export function listBankAccounts(): Promise<BankAccount[]> {
  return apiFetch<BankAccount[]>('/api/bank-accounts', {
    method: 'GET',
  });
}

export function getBankAccount(accountId: string): Promise<BankAccount> {
  return apiFetch<BankAccount>(
    `/api/bank-accounts/${encodeURIComponent(accountId)}`,
    {
      method: 'GET',
    },
  );
}
