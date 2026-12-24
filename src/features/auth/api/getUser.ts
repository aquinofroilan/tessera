import { useQuery } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import type { User } from '@/src/features/auth/types';
import { useAuthStore } from '@/src/features/auth/stores/authStore';

export const getUser = (): Promise<User> => {
  return axios.get('/api/v1/users/me');
};

export const useUser = () => {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: ['auth-user', session],
    queryFn: getUser,
  });
};
