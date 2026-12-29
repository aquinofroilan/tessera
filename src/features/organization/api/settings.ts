import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { axios } from '@/src/lib/axios';
import type { OrganizationSettings, SettingsChanges } from '../types/settings';

const endpoint = '/api/v1/organization/settings';
const settingsKey = (id: string | null, session: number) =>
  ['organization', 'settings', id, session] as const;

export const getSettings = (): Promise<OrganizationSettings> => axios.get(endpoint);
export const updateSettings = (changes: SettingsChanges): Promise<OrganizationSettings> =>
  axios.patch(endpoint, changes);

export function useOrganizationSettings(enabled = true) {
  const session = useAuthStore((state) => state.sessionVersion);
  const access = usePermissions();
  const id = access.data?.organizationId ?? null;
  const permissions = access.data?.permissions ?? [];
  const canRead = access.isSuccess && !!id && permissions.includes('organization:read');
  const settings = useQuery({
    queryKey: settingsKey(id, session),
    enabled: enabled && canRead,
    queryFn: async () => {
      const result = await getSettings();
      if (result.id !== id) throw new Error('Organization changed');
      return result;
    },
    retry: false,
    gcTime: 0,
    staleTime: 60_000,
  });
  return {
    access,
    settings,
    canRead,
    session,
    organization: canRead && settings.isSuccess ? settings.data : undefined,
    canWrite: canRead && permissions.includes('organization:write'),
    canReadCurrencies: permissions.includes('fx:read'),
  };
}

export function useUpdateSettings(id: string, session: number) {
  const client = useQueryClient();
  const key = settingsKey(id, session);
  return useMutation({
    mutationFn: async (changes: SettingsChanges) => {
      if (session !== useAuthStore.getState().sessionVersion) throw new Error('Session changed');
      const saved = await updateSettings(changes);
      if (saved.id !== id) throw new Error('Organization changed');
      return saved;
    },
    retry: false,
    onSuccess: async (saved) => {
      await client.cancelQueries({ queryKey: key });
      if (session === useAuthStore.getState().sessionVersion) client.setQueryData(key, saved);
    },
  });
}
