import { useIsMutating, useMutation, useQuery } from '@tanstack/react-query';
import { getSessionToken, useAuthStore } from '@/src/features/auth/stores/authStore';
import { axios } from '@/src/lib/axios';

type UserOrganization = {
  organizationId: string;
  name: string;
  orgSlug: string;
  current: boolean;
  active: boolean;
};

const sessionChangeKey = ['auth', 'session-change'] as const;

export function useSessionChangePending() {
  return useIsMutating({ mutationKey: sessionChangeKey }) > 0;
}

export function useUserOrganizations() {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: ['auth', 'organizations', session],
    queryFn: ({ signal }): Promise<UserOrganization[]> =>
      axios.get('/api/v1/auth/organizations', { signal }),
    staleTime: 30_000,
    gcTime: 0,
  });
}

export function useSwitchOrganization() {
  return useMutation({
    mutationKey: sessionChangeKey,
    mutationFn: (
      organizationId: string,
    ): Promise<{ accessToken: string; organizationId: string }> =>
      axios.post('/api/v1/auth/organizations/switch', { organizationId }),
    retry: false,
    gcTime: 0,
  });
}

export function useSignOut() {
  return useMutation({
    mutationKey: sessionChangeKey,
    mutationFn: async () => {
      if (getSessionToken()) await axios.post('/api/v1/auth/logout');
    },
    retry: false,
  });
}
