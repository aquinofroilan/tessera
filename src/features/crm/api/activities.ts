import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import type { CrmScope } from '@/src/features/crm/api/crm';
import { axios } from '@/src/lib/axios';

export const activityTypeLabels = {
  CALL: 'Call',
  EMAIL: 'Email',
  MEETING: 'Meeting',
  NOTE: 'Note',
  TASK: 'Follow-up task',
} as const;

type ActivityType = keyof typeof activityTypeLabels;
export type ActivityTarget = Readonly<{ kind: 'contact' | 'opportunity'; id: string }>;

export type ActivityInput = {
  type: ActivityType;
  subject: string;
  body?: string;
  occurredAt: string;
  dueAt?: string;
};

type Activity = Omit<ActivityInput, 'body' | 'dueAt'> & {
  id: string;
  body: string | null;
  dueAt: string | null;
  ownerUserId: string | null;
  completed: boolean;
  completedAt: string | null;
};

const endpoint = '/api/v1/crm/activities';
const activityKey = (scope: CrmScope, target: ActivityTarget) =>
  ['crm', scope.session, scope.organizationId, 'activities', target.kind, target.id] as const;

export const useSalesActivities = (scope: CrmScope, target: ActivityTarget) =>
  useQuery({
    queryKey: activityKey(scope, target),
    queryFn: ({ signal }) =>
      axios.get<Activity[], Activity[]>(endpoint, {
        signal,
        params: { [target.kind + 'Id']: target.id },
      }),
  });

export const useRecordSalesActivity = (scope: CrmScope, target: ActivityTarget) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ActivityInput): Promise<Activity> => {
      if (scope.session !== useAuthStore.getState().sessionVersion)
        throw new Error('Workspace changed.');
      const association =
        target.kind === 'contact'
          ? { relatedContactId: target.id }
          : { relatedOpportunityId: target.id };
      return axios.post(endpoint, { ...input, ...association });
    },
    onSuccess: () => client.invalidateQueries({ queryKey: activityKey(scope, target) }),
  });
};
