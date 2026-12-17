import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getStoredSession } from '../../api/token-storage';
import { useAuthStore } from '../../store/auth.store';
import { logoutAccount } from './auth.api';

export function useLogout() {
  const clearSession = useAuthStore((state) => state.clearSession);
  const queryClient = useQueryClient();

  return useMutation<void, Error, void>({
    mutationFn: async () => {
      const stored = await getStoredSession();
      try {
        if (stored?.refreshToken) {
          await logoutAccount({ refreshToken: stored.refreshToken });
        }
      } catch {
        // Always clear local credentials even if the backend is temporarily unreachable.
      } finally {
        await clearSession();
        queryClient.clear();
      }
    },
  });
}
