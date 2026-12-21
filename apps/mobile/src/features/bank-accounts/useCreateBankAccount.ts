import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { createBankAccount } from './bank-account.api';
import type { BankAccount, CreateBankAccountRequest } from './bank-account.type';
import {
  BANK_ACCOUNTS_ROOT_QUERY_KEY,
  getBankAccountsQueryKey,
} from './useBankAccounts';

export function mergeCreatedBankAccount(
  existing: readonly BankAccount[] | undefined,
  created: BankAccount,
): BankAccount[] {
  const others = (existing ?? [])
    .filter((item) => item.id !== created.id)
    .map((item) =>
      created.isDefault && item.isDefault
        ? { ...item, isDefault: false }
        : item,
    );

  return created.isDefault ? [created, ...others] : [...others, created];
}

export function useCreateBankAccount() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);
  const markAccountActive = useAuthStore((state) => state.markAccountActive);

  return useMutation<BankAccount, Error, CreateBankAccountRequest>({
    mutationFn: createBankAccount,
    onSuccess: async (createdAccount) => {
      const targetUserId = createdAccount.userId || userId;
      queryClient.setQueryData<BankAccount[]>(
        getBankAccountsQueryKey(targetUserId),
        (prev) => mergeCreatedBankAccount(prev, createdAccount),
      );
      await markAccountActive();
      await queryClient.invalidateQueries({
        queryKey: BANK_ACCOUNTS_ROOT_QUERY_KEY,
      });
    },
  });
}
