import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import type { Employee } from '@/src/features/hr/types/employees';
import { getApiErrorStatus } from '@/src/lib/api-error';
import { axios } from '@/src/lib/axios';

export type SelfServiceScope = Readonly<{ session: number; organizationId: string }>;
type Profile = Employee & { organizationId: string };
type LeaveType = {
  id: string;
  name: string;
  organizationId: string;
  isActive?: boolean;
  active?: boolean;
};
type LeaveInput = { leaveTypeId: string; startDate: string; endDate: string; reason?: string };
export type LeaveRequest = Omit<LeaveInput, 'reason'> & {
  id: string;
  days: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  createdAt: string | null;
};
export type Compensation = {
  id: string;
  payRate: number;
  currency: string;
  payPeriod: string;
  effectiveDate: string;
};
type LeaveBalance = { year: number; remainingDays: number };

const endpoint = '/api/v1/hr/me';
const scopeKey = ({ session, organizationId }: SelfServiceScope) =>
  ['hr', 'me', session, organizationId] as const;

const useSelfServiceQuery = <T>(scope: SelfServiceScope, path: string, enabled = true) =>
  useQuery({
    queryKey: [...scopeKey(scope), path],
    queryFn: ({ signal }) => axios.get<T, T>(endpoint + path, { signal }),
    enabled,
    retry: false,
    gcTime: 0,
  });

export const useMyProfile = (scope: SelfServiceScope) =>
  useQuery({
    queryKey: [...scopeKey(scope), 'profile'],
    queryFn: async ({ signal }) => {
      const profile = await axios.get<Profile, Profile>(endpoint, { signal });
      if (profile.organizationId !== scope.organizationId) throw new Error('Organization changed.');
      return profile;
    },
    retry: false,
    gcTime: 0,
  });

export const useMyLeaveRequests = (scope: SelfServiceScope) =>
  useSelfServiceQuery<LeaveRequest[]>(scope, '/leave-requests');

export const useMyCompensation = (scope: SelfServiceScope) =>
  useSelfServiceQuery<Compensation[]>(scope, '/compensation');

export const useMyCurrentCompensation = (scope: SelfServiceScope) =>
  useQuery({
    queryKey: [...scopeKey(scope), '/compensation/current'],
    queryFn: async ({ signal }) => {
      try {
        return await axios.get<Compensation, Compensation>(endpoint + '/compensation/current', {
          signal,
        });
      } catch (error) {
        if (getApiErrorStatus(error) === 404) return null;
        throw error;
      }
    },
    retry: false,
    gcTime: 0,
  });

export const useLeaveTypes = (scope: SelfServiceScope, enabled: boolean) =>
  useQuery({
    queryKey: [...scopeKey(scope), 'leave-types'],
    queryFn: async ({ signal }) => {
      const types = await axios.get<LeaveType[], LeaveType[]>('/api/v1/hr/leave-types', { signal });
      return types.filter((type) => type.organizationId === scope.organizationId);
    },
    enabled,
    retry: false,
    gcTime: 0,
  });

export const useMyLeaveBalance = (scope: SelfServiceScope, leaveTypeId: string, year: string) =>
  useSelfServiceQuery<LeaveBalance>(
    scope,
    '/leave-balance?' + new URLSearchParams({ leaveTypeId, year }).toString(),
    !!leaveTypeId,
  );

export const useSubmitMyLeave = (scope: SelfServiceScope) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (request: LeaveInput) => {
      if (useAuthStore.getState().sessionVersion !== scope.session)
        throw new Error('Session changed.');
      return axios.post<LeaveRequest, LeaveRequest>(endpoint + '/leave-requests', request);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: scopeKey(scope) }),
  });
};
