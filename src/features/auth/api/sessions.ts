import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { axios } from '@/src/lib/axios';

type ActiveSession = {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
  current: boolean;
};

const endpoint = '/api/v1/auth/sessions';
const sessionsKey = (session: number) => ['auth', 'sessions', session] as const;

export function useActiveSessions(enabled: boolean) {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: sessionsKey(session),
    queryFn: ({ signal }): Promise<ActiveSession[]> => axios.get(endpoint, { signal }),
    enabled,
    gcTime: 0,
    retry: false,
  });
}

export function useRevokeSessions() {
  const session = useAuthStore((state) => state.sessionVersion);
  const client = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string | null): Promise<{ message: string }> => {
      if (session !== useAuthStore.getState().sessionVersion) throw new Error('Session changed');
      return axios.delete(sessionId ? `${endpoint}/${encodeURIComponent(sessionId)}` : endpoint);
    },
    retry: false,
    onSuccess: () => client.invalidateQueries({ queryKey: sessionsKey(session) }),
  });
}
