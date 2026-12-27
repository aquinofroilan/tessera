import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { axios } from '@/src/lib/axios';

export type OrganizationMember = Readonly<{
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: readonly string[];
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string | null;
}>;

export type AssignableOrganizationRole = Readonly<{
  name: string;
  description: string;
  permissions: readonly string[];
}>;

const membersKey = (session: number, organizationId: string | null) =>
  ['organization', 'members', session, organizationId] as const;
const assignableRolesKey = (session: number, organizationId: string | null) =>
  ['organization', 'assignable-roles', session, organizationId] as const;

export const getOrganizationMembers = (): Promise<OrganizationMember[]> =>
  axios.get('/api/v1/organization/members');

export const getAssignableOrganizationRoles = (): Promise<AssignableOrganizationRole[]> =>
  axios.get('/api/v1/organization/roles/assignable');

export const useOrganizationMembers = (
  enabled: boolean,
  session: number,
  organizationId: string | null,
) =>
  useQuery({
    queryKey: membersKey(session, organizationId),
    queryFn: getOrganizationMembers,
    enabled: enabled && organizationId !== null,
    retry: false,
    gcTime: 0,
  });

export const useAssignableOrganizationRoles = (
  enabled: boolean,
  session: number,
  organizationId: string | null,
) =>
  useQuery({
    queryKey: assignableRolesKey(session, organizationId),
    queryFn: getAssignableOrganizationRoles,
    enabled: enabled && organizationId !== null,
    retry: false,
    gcTime: 0,
  });

function useInvalidateOrganizationUsers(session: number, organizationId: string | null) {
  const client = useQueryClient();
  return async () => {
    await client.invalidateQueries({ queryKey: membersKey(session, organizationId) });
    await client.invalidateQueries({ queryKey: assignableRolesKey(session, organizationId) });
    await client.invalidateQueries({ queryKey: ['auth', 'permissions', session] });
  };
}

function assertCurrentSession(session: number) {
  if (session !== useAuthStore.getState().sessionVersion) throw new Error('Session changed');
}

export const useUpdateOrganizationMemberRole = (session: number, organizationId: string | null) => {
  const invalidate = useInvalidateOrganizationUsers(session, organizationId);
  return useMutation({
    mutationFn: ({ memberId, role }: { memberId: string; role: string }) => {
      assertCurrentSession(session);
      return axios.put(`/api/v1/organization/members/${encodeURIComponent(memberId)}/role`, {
        role,
      });
    },
    retry: false,
    onSuccess: invalidate,
  });
};

export const useUpdateOrganizationMemberStatus = (
  session: number,
  organizationId: string | null,
) => {
  const invalidate = useInvalidateOrganizationUsers(session, organizationId);
  return useMutation({
    mutationFn: ({ memberId, active }: { memberId: string; active: boolean }) => {
      assertCurrentSession(session);
      return axios.patch(`/api/v1/organization/members/${encodeURIComponent(memberId)}/status`, {
        active,
      });
    },
    retry: false,
    onSuccess: invalidate,
  });
};
