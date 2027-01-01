import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  NotificationPreferenceEntry,
  NotificationPreferenceResponse,
} from '@/lib/api/notification-preferences';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { axios } from '@/src/lib/axios';

const endpoint = '/api/v1/notifications/preferences';
const preferencesKey = (session: number, organizationId: string) =>
  ['notifications', session, organizationId, 'preferences'] as const;

export const useNotificationPreferences = (session: number, organizationId: string) =>
  useQuery({
    queryKey: preferencesKey(session, organizationId),
    queryFn: ({ signal }) =>
      axios.get<NotificationPreferenceResponse[], NotificationPreferenceResponse[]>(endpoint, {
        signal,
      }),
  });

export const useSaveNotificationPreferences = (session: number, organizationId: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (
      preferences: NotificationPreferenceEntry[],
    ): Promise<NotificationPreferenceResponse[]> => {
      if (useAuthStore.getState().sessionVersion !== session) throw new Error('Workspace changed.');
      return axios.put(endpoint, { preferences });
    },
    onSuccess: async (preferences) => {
      if (useAuthStore.getState().sessionVersion !== session) return;
      const queryKey = preferencesKey(session, organizationId);
      await client.cancelQueries({ queryKey });
      if (useAuthStore.getState().sessionVersion === session)
        client.setQueryData(queryKey, preferences);
    },
  });
};
