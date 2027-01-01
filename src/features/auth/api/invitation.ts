import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import type {
  ValidateInvitationCredentials,
  ValidateInvitationResponse,
  AcceptInvitationCredentials,
} from '@/src/features/auth/types';

export const validateInvitation = (
  data: ValidateInvitationCredentials,
): Promise<ValidateInvitationResponse> => {
  return axios.post('/api/v1/auth/invitations/validate', data);
};

export const acceptInvitation = (
  data: AcceptInvitationCredentials,
): Promise<{ message: string }> => {
  return axios.post('/api/v1/auth/invitations/accept', data);
};

export type Invitation = Readonly<{
  id: string;
  email: string;
  role: string;
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';
  invitedBy: string;
  expiresAt: string;
  createdAt: string | null;
}>;

const invitationsKey = (session: number, organizationId: string | null) =>
  ['organization', 'invitations', session, organizationId] as const;

export const getInvitations = (): Promise<Invitation[]> => axios.get('/api/v1/auth/invitations');

export const useInvitations = (enabled: boolean, session: number, organizationId: string | null) =>
  useQuery({
    queryKey: invitationsKey(session, organizationId),
    queryFn: getInvitations,
    enabled: enabled && organizationId !== null,
    retry: false,
    gcTime: 0,
  });

type AcceptedInvitation = Invitation & Readonly<{ status: 'ACCEPTED'; acceptedAt: string | null }>;

export const useAcceptedInvitations = (session: number, organizationId: string) =>
  useQuery({
    queryKey: [...invitationsKey(session, organizationId), 'accepted'],
    queryFn: ({ signal }): Promise<AcceptedInvitation[]> =>
      axios.get('/api/v1/auth/invitations/accepted', { signal }),
    retry: false,
    gcTime: 0,
  });

export const useCreateOrganizationInvitation = (session: number, organizationId: string | null) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (request: { email: string; role: string }) =>
      axios.post('/api/v1/auth/invitations', request),
    retry: false,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: invitationsKey(session, organizationId) }),
  });
};

export const useRevokeOrganizationInvitation = (session: number, organizationId: string | null) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => axios.delete(`/api/v1/auth/invitations/${encodeURIComponent(id)}`),
    retry: false,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: invitationsKey(session, organizationId) }),
  });
};

export const useValidateInvitation = (token: string | undefined) => {
  return useQuery({
    queryKey: ['validate-invitation', token],
    queryFn: () => {
      if (!token) throw new Error('No token provided');
      return validateInvitation({ token });
    },
    enabled: !!token,
    retry: false,
  });
};

export const useAcceptInvitation = () => {
  return useMutation({
    mutationFn: acceptInvitation,
  });
};
