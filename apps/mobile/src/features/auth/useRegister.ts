import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { registerAccount } from './auth.api';
import type { AuthResponse, RegisterRequest } from './auth.type';

export function useRegister() {
  const setSession = useAuthStore((state) => state.setSession);

  return useMutation<AuthResponse, Error, RegisterRequest>({
    mutationFn: registerAccount,
    onSuccess: async (auth) => {
      await setSession(auth);
    },
  });
}
