import { useQuery } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import { useAuthStore } from '@/src/features/auth/stores/authStore';

type CallerPermissions = {
  userId: string;
  organizationId: string | null;
  roles: string[];
  permissions: string[];
};

export const getPermissions = (): Promise<CallerPermissions> =>
  axios.get('/api/v1/auth/me/permissions');

export const usePermissions = () => {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: ['auth', 'permissions', session],
    queryFn: getPermissions,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: true,
  });
};
