import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../../store/auth.store';
import { loginAccount } from './auth.api';
import type { AuthResponse, LoginRequest } from './auth.type';

export function useLogin() {
  const setSession = useAuthStore((state) => state.setSession);

  return useMutation<AuthResponse, Error, LoginRequest>({
    mutationFn: loginAccount,
    onSuccess: async (auth) => {
      await setSession(auth);
    },
  });
}
