import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import {
  OrganizationAccessPage,
  type OrganizationPageAccess,
} from '../components/OrganizationAccessPage';
import { Switch } from '@/components/ui/switch';
import {
  useAssignableOrganizationRoles,
  useOrganizationMembers,
  useUpdateOrganizationMemberRole,
  useUpdateOrganizationMemberStatus,
} from '@/src/features/organization/api/members';
import { getApiErrorMessage, toastApiError } from '@/src/lib/api-error';

function MemberDirectory({ organizationId, session, permissions }: OrganizationPageAccess) {
  const canWriteMembers = permissions.includes('user:write');
  const members = useOrganizationMembers(true, session, organizationId);
  const assignableRoles = useAssignableOrganizationRoles(canWriteMembers, session, organizationId);
  const updateRole = useUpdateOrganizationMemberRole(session, organizationId);
  const updateStatus = useUpdateOrganizationMemberStatus(session, organizationId);

  function changeMemberRole(memberId: string, nextRole: string) {
    if (!canWriteMembers || updateRole.isPending) return;
    updateRole.mutate(
      { memberId, role: nextRole },
      {
        onSuccess: () => toast.success('Organization role updated'),
        onError: (error) =>
          toastApiError(error, 'Could not update this member’s role.', {
            403: 'You need user:write permission to change organization roles.',
          }),
      },
    );
  }

  function changeMemberStatus(memberId: string, active: boolean) {
    if (!canWriteMembers || updateStatus.isPending) return;
    updateStatus.mutate(
      { memberId, active },
      {
        onSuccess: () => toast.success(active ? 'Membership reactivated' : 'Membership suspended'),
        onError: (error) =>
          toastApiError(error, 'Could not update this member’s status.', {
            403: 'You need user:write permission to change membership status.',
          }),
      },
    );
  }

  function renderMemberDirectory() {
    if (members.isPending) {
      return (
        <output className="flex items-center gap-2 py-8">
          <Spinner className="size-4" />
          Loading organization members…
        </output>
      );
    }

    if (members.isError) {
      return (
        <div role="alert" className="flex items-center gap-3 text-sm">
          {getApiErrorMessage(members.error, 'Organization members could not be loaded.', {
            403: 'You need user:read permission to view organization members.',
          })}
          <Button
            variant="pill-ghost"
            disabled={members.isFetching}
            onClick={() => void members.refetch()}
          >
            Retry
          </Button>
        </div>
      );
    }

    if (!members.data?.length) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>No organization members</CardTitle>
            <CardDescription>
              Members will appear here after they accept an organization invitation.
            </CardDescription>
          </CardHeader>
        </Card>
      );
    }

    return (
      <div className="grid gap-3">
        {members.data.map((member) => {
          let currentRoles = member.roles;
          if (currentRoles.length === 0) currentRoles = ['No role'];
          const isUpdating = updateRole.isPending || updateStatus.isPending;
          const isActive = member.status === 'ACTIVE';
          let statusClass = 'bg-(--paper-2) text-(--muted)';
          let statusLabel = 'Inactive';
          let statusAction = 'Reactivate';
          if (isActive) {
            statusClass = 'bg-(--moss-soft) text-(--moss)';
            statusLabel = 'Active';
            statusAction = 'Suspend';
          }

          return (
            <Card key={member.id}>
              <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium">
                    {[member.firstName, member.lastName].filter(Boolean).join(' ') ||
                      member.username}
                  </p>
                  <p className="text-sm break-all text-(--muted)">{member.email}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {currentRoles.map((currentRole) => (
                      <span
                        key={currentRole}
                        className="rounded-full bg-(--paper-2) px-2.5 py-1 text-xs"
                      >
                        {currentRole}
                      </span>
                    ))}
                    <span className={`rounded-full px-2.5 py-1 text-xs ${statusClass}`}>
                      {statusLabel}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  {canWriteMembers && (
                    <Select
                      value=""
                      onValueChange={(nextRole) => changeMemberRole(member.id, nextRole)}
                      disabled={isUpdating || !assignableRoles.data?.length}
                    >
                      <SelectTrigger className="w-[160px]">
                        <SelectValue placeholder="Change role" />
                      </SelectTrigger>
                      <SelectContent>
                        {(assignableRoles.data ?? []).map((option) => (
                          <SelectItem key={option.name} value={option.name}>
                            {option.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {canWriteMembers && (
                    <div className="flex items-center gap-2 text-sm">
                      <Switch
                        checked={isActive}
                        disabled={isUpdating}
                        aria-label={`${statusAction} ${member.email}`}
                        onCheckedChange={(active) => changeMemberStatus(member.id, active)}
                      />
                      <span>{statusLabel}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  }

  return (
    <>
      {canWriteMembers && assignableRoles.isError && (
        <div role="alert" className="mb-4 flex items-center gap-3 text-sm">
          {getApiErrorMessage(
            assignableRoles.error,
            'Assignable organization roles could not be loaded.',
            { 403: 'You need user:read permission to view assignable organization roles.' },
          )}
          <Button
            variant="pill-ghost"
            disabled={assignableRoles.isFetching}
            onClick={() => void assignableRoles.refetch()}
          >
            Retry
          </Button>
        </div>
      )}
      {canWriteMembers && assignableRoles.isSuccess && assignableRoles.data.length === 0 && (
        <output className="mb-4 block text-sm text-(--muted)">
          No organization roles are available for your current permissions.
        </output>
      )}
      {renderMemberDirectory()}
    </>
  );
}

export function OrganizationMembersPage() {
  return (
    <OrganizationAccessPage
      title="Members"
      description="Review organization membership and manage member access."
      readPermission="user:read"
    >
      {(access) => (
        <MemberDirectory key={`${access.session}-${access.organizationId}`} {...access} />
      )}
    </OrganizationAccessPage>
  );
}
