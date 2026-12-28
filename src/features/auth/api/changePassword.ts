import { useMutation } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import type { ChangePasswordCredentials } from '@/src/features/auth/types';

export function useChangePassword() {
  return useMutation({
    mutationFn: (credentials: ChangePasswordCredentials): Promise<{ message: string }> =>
      axios.post('/api/v1/auth/change-password', credentials),
    retry: false,
    gcTime: 0,
  });
}
