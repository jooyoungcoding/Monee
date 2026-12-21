import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { listBankAccounts } from './bank-account.api';
import type { BankAccount } from './bank-account.type';

export const BANK_ACCOUNTS_ROOT_QUERY_KEY = ['bank-accounts'] as const;

export function getBankAccountsQueryKey(userId?: string | null) {
  return ['bank-accounts', userId ?? 'anonymous'] as const;
}

export function useBankAccounts() {
  const userId = useAuthStore((state) => state.user?.id);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery<BankAccount[], Error>({
    queryKey: getBankAccountsQueryKey(userId),
    queryFn: listBankAccounts,
    enabled: isAuthenticated && Boolean(userId),
  });
}
