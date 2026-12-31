import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyMessage } from '@/components/ui/empty';
import { Spinner } from '@/components/ui/spinner';
import { useUser } from '@/src/features/auth/api/getUser';
import {
  activityTypeLabels,
  type ActivityTarget,
  useRecordSalesActivity,
  useSalesActivities,
} from '@/src/features/crm/api/activities';
import type { CrmScope } from '@/src/features/crm/api/crm';
import { SalesActivityForm } from '@/src/features/crm/components/SalesActivityForm';
import { memberDisplayName } from '@/src/features/crm/salesReps';
import { useOrganizationMembers } from '@/src/features/organization/api/members';
import { getApiErrorMessage } from '@/src/lib/api-error';

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const ActivityTime = ({ value }: Readonly<{ value: string }>) => (
  <time dateTime={value}>{dateTime.format(new Date(value))}</time>
);

export const SalesActivities = ({
  scope,
  target,
  canWrite,
  canReadMembers,
}: Readonly<{
  scope: CrmScope;
  target: ActivityTarget;
  canWrite: boolean;
  canReadMembers: boolean;
}>) => {
  const heading = useId();
  const [adding, setAdding] = useState(false);
  const activities = useSalesActivities(scope, target);
  const save = useRecordSalesActivity(scope, target);
  const members = useOrganizationMembers(canReadMembers, scope.session, scope.organizationId);
  const { data: user } = useUser();
  const owners = new Map(members.data?.map((member) => [member.id, memberDisplayName(member)]));
  if (user)
    owners.set(user.id, [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email);

  return (
    <section aria-labelledby={heading} className="grid gap-3 border-t border-(--rule) pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={heading} className="font-display text-lg">
          Sales activities
        </h2>
        {canWrite && !adding && (
          <Button type="button" variant="pill-ghost" size="sm" onClick={() => setAdding(true)}>
            Add activity
          </Button>
        )}
      </div>
      {canWrite && adding && <SalesActivityForm save={save} onClose={() => setAdding(false)} />}
      {activities.isPending && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Spinner className="size-4" aria-hidden="true" /> Loading sales activities…
        </p>
      )}
      {activities.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
          {getApiErrorMessage(activities.error, 'Could not load sales activities.')}
          <Button type="button" variant="pill-ghost" onClick={() => void activities.refetch()}>
            Retry
          </Button>
        </div>
      )}
      {activities.data?.length === 0 && (
        <EmptyMessage className="py-4">No sales activities yet.</EmptyMessage>
      )}
      {activities.data && activities.data.length > 0 && (
        <ol className="divide-y divide-(--rule)">
          {activities.data.map((activity) => (
            <li key={activity.id} className="grid gap-1 py-2 text-sm">
              <p className="font-medium wrap-break-word">{activity.subject}</p>
              <p className="text-xs text-(--muted)">
                {activityTypeLabels[activity.type]} · <ActivityTime value={activity.occurredAt} /> ·{' '}
                {activity.ownerUserId
                  ? (owners.get(activity.ownerUserId) ?? 'Owner unavailable')
                  : 'Unassigned'}
              </p>
              {activity.body && (
                <p className="wrap-break-word whitespace-pre-wrap">{activity.body}</p>
              )}
              {activity.dueAt && (
                <p className="text-xs text-(--muted)">
                  Due <ActivityTime value={activity.dueAt} />
                </p>
              )}
              {activity.type === 'TASK' && (
                <p className="text-xs text-(--muted)">
                  {activity.completed ? 'Completed' : 'Open'}
                  {activity.completedAt && (
                    <>
                      {' '}
                      · <ActivityTime value={activity.completedAt} />
                    </>
                  )}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};
