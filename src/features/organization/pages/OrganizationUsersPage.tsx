import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { usePermissions } from '@/src/features/auth/api/permissions';
import {
  useAssignableOrganizationRoles,
  useOrganizationMembers,
  useUpdateOrganizationMemberRole,
  useUpdateOrganizationMemberStatus,
} from '@/src/features/organization/api/members';
import {
  useCreateOrganizationInvitation,
  useInvitations,
  useRevokeOrganizationInvitation,
  type Invitation,
} from '@/src/features/auth/api/invitation';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { getApiErrorMessage, toastApiError } from '@/src/lib/api-error';

function invitationDate(value: string | null) {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

export function OrganizationUsersPage() {
  const session = useAuthStore((state) => state.sessionVersion);
  const permissions = usePermissions();
  const organizationId = permissions.data?.organizationId ?? null;
  const granted = permissions.data?.permissions ?? [];
  const canReadInvitations = permissions.isSuccess && granted.includes('invitation:read');
  const canWriteInvitations = permissions.isSuccess && granted.includes('invitation:write');
  const canReadMembers = permissions.isSuccess && granted.includes('user:read');
  const canWriteMembers = permissions.isSuccess && granted.includes('user:write');
  const members = useOrganizationMembers(canReadMembers, session, organizationId);
  const assignableRoles = useAssignableOrganizationRoles(canReadMembers, session, organizationId);
  const invitations = useInvitations(canReadInvitations, session, organizationId);
  const create = useCreateOrganizationInvitation(session, organizationId);
  const revoke = useRevokeOrganizationInvitation(session, organizationId);
  const updateRole = useUpdateOrganizationMemberRole(session, organizationId);
  const updateStatus = useUpdateOrganizationMemberStatus(session, organizationId);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [revokeTarget, setRevokeTarget] = useState<Invitation | null>(null);
  const [tab, setTab] = useState('invitations');
  const activeTab = canReadInvitations ? tab : 'members';

  const availableRoles = assignableRoles.data ?? [];
  const selectedInvitationRole = availableRoles.some((option) => option.name === role)
    ? role
    : (availableRoles[0]?.name ?? '');

  function sendInvitation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !canWriteInvitations ||
      create.isPending ||
      !selectedInvitationRole ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    )
      return;
    create.mutate(
      { email: email.trim().toLowerCase(), role: selectedInvitationRole },
      {
        onSuccess: () => {
          setEmail('');
          toast.success('Invitation created', {
            description:
              'The pending invitation is now listed. No email delivery is reported by the API.',
          });
        },
        onError: (error) =>
          toastApiError(
            error,
            'Could not create the invitation. Check for an existing pending invite and try again.',
            {
              403: 'You need invitation:write permission to invite organization members.',
            },
          ),
      },
    );
  }

  function confirmRevoke() {
    if (!revokeTarget || !canWriteInvitations || revoke.isPending) return;
    revoke.mutate(revokeTarget.id, {
      onSuccess: () => {
        toast.success('Invitation revoked');
        setRevokeTarget(null);
      },
      onError: (error) =>
        toastApiError(error, 'Could not revoke this invitation. It may no longer be pending.', {
          403: 'You need invitation:write permission to revoke invitations.',
        }),
    });
  }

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

  return (
    <DashboardShell>
      <div className="mx-auto w-full max-w-6xl space-y-6 pb-10">
        <header className="border-b border-(--rule) pb-6">
          <h1 className="font-display text-[clamp(34px,4vw,48px)] leading-tight font-light tracking-[-0.03em]">
            Organization users
          </h1>
          <p className="mt-2 text-sm text-(--muted)">
            Manage pending invitations and review organization membership.
          </p>
        </header>
        {!permissions.isSuccess ? (
          permissions.isError ? (
            <div role="alert" className="flex items-center gap-3 text-sm">
              {getApiErrorMessage(permissions.error, 'Access could not be checked.')}
              <Button
                variant="pill-ghost"
                disabled={permissions.isFetching}
                onClick={() => void permissions.refetch()}
              >
                Retry
              </Button>
            </div>
          ) : (
            <p role="status" className="flex items-center gap-2">
              <Spinner className="size-4" />
              Checking organization access…
            </p>
          )
        ) : !canReadMembers && !canReadInvitations ? (
          <p role="alert">
            You need organization user or invitation read access to view this page.
          </p>
        ) : (
          <div>
            <div
              role="tablist"
              aria-label="Organization user management"
              className="mb-4 flex gap-2"
            >
              {canReadMembers && (
                <Button
                  id="organization-members-tab"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'members'}
                  aria-controls="organization-members-panel"
                  variant="pill-ghost"
                  className={
                    activeTab === 'members'
                      ? 'bg-(--ink) text-(--paper) hover:bg-(--ink)'
                      : 'border border-(--rule)'
                  }
                  onClick={() => setTab('members')}
                >
                  Members
                </Button>
              )}
              {canReadInvitations && (
                <Button
                  id="organization-invitations-tab"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'invitations'}
                  aria-controls="organization-invitations-panel"
                  variant="pill-ghost"
                  className={
                    activeTab === 'invitations'
                      ? 'bg-(--ink) text-(--paper) hover:bg-(--ink)'
                      : 'border border-(--rule)'
                  }
                  onClick={() => setTab('invitations')}
                >
                  Pending invitations
                </Button>
              )}
            </div>
            {canReadMembers && assignableRoles.isError && (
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
            {canWriteMembers && assignableRoles.isSuccess && availableRoles.length === 0 && (
              <p role="status" className="mb-4 text-sm text-(--muted)">
                No organization roles are available for your current permissions.
              </p>
            )}
            {canReadMembers && (
              <section
                role="tabpanel"
                id="organization-members-panel"
                aria-labelledby="organization-members-tab"
                hidden={activeTab !== 'members'}
              >
                {members.isPending ? (
                  <p role="status" className="flex items-center gap-2 py-8">
                    <Spinner className="size-4" />
                    Loading organization members…
                  </p>
                ) : members.isError ? (
                  <div role="alert" className="flex items-center gap-3 text-sm">
                    {getApiErrorMessage(
                      members.error,
                      'Organization members could not be loaded.',
                      {
                        403: 'You need user:read permission to view organization members.',
                      },
                    )}
                    <Button
                      variant="pill-ghost"
                      disabled={members.isFetching}
                      onClick={() => void members.refetch()}
                    >
                      Retry
                    </Button>
                  </div>
                ) : members.data?.length ? (
                  <div className="grid gap-3">
                    {members.data.map((member) => {
                      const currentRoles = member.roles.length ? member.roles : ['No role'];
                      const isUpdating = updateRole.isPending || updateStatus.isPending;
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
                                <span
                                  className={`rounded-full px-2.5 py-1 text-xs ${member.status === 'ACTIVE' ? 'bg-(--moss-soft) text-(--moss)' : 'bg-(--paper-2) text-(--muted)'}`}
                                >
                                  {member.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                              {canWriteMembers && (
                                <Select
                                  value=""
                                  onValueChange={(nextRole) =>
                                    changeMemberRole(member.id, nextRole)
                                  }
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
                                <label className="flex items-center gap-2 text-sm">
                                  <Switch
                                    checked={member.status === 'ACTIVE'}
                                    disabled={isUpdating}
                                    aria-label={`${member.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'} ${member.email}`}
                                    onCheckedChange={(active) =>
                                      changeMemberStatus(member.id, active)
                                    }
                                  />
                                  <span>{member.status === 'ACTIVE' ? 'Active' : 'Inactive'}</span>
                                </label>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle>No organization members</CardTitle>
                      <CardDescription>
                        Members will appear here after they accept an organization invitation.
                      </CardDescription>
                    </CardHeader>
                  </Card>
                )}
              </section>
            )}
            {canReadInvitations && (
              <section
                role="tabpanel"
                id="organization-invitations-panel"
                aria-labelledby="organization-invitations-tab"
                hidden={activeTab !== 'invitations'}
                className="space-y-5"
              >
                {canWriteInvitations && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Invite someone</CardTitle>
                      <CardDescription>
                        Invitation acceptance is handled through the separate invite link. The
                        current API creates an invitation but does not confirm email delivery.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form
                        onSubmit={sendInvitation}
                        className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px_auto]"
                      >
                        <label className="grid gap-1.5 text-sm font-medium">
                          Email
                          <Input
                            type="email"
                            required
                            autoComplete="email"
                            maxLength={254}
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="person@example.com"
                          />
                        </label>
                        <label className="grid gap-1.5 text-sm font-medium">
                          Organization role
                          <Select value={selectedInvitationRole} onValueChange={setRole}>
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {(assignableRoles.data ?? []).map((option) => (
                                <SelectItem key={option.name} value={option.name}>
                                  {option.name[0] + option.name.slice(1).toLowerCase()}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </label>
                        <Button
                          type="submit"
                          className="self-end"
                          disabled={
                            create.isPending || !email.trim() || !assignableRoles.data?.length
                          }
                        >
                          {create.isPending ? 'Creating…' : 'Create invitation'}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                )}
                {invitations.isPending ? (
                  <p role="status" className="flex items-center gap-2 py-8">
                    <Spinner className="size-4" />
                    Loading invitations…
                  </p>
                ) : invitations.isError ? (
                  <div role="alert" className="flex items-center gap-3 text-sm">
                    {getApiErrorMessage(
                      invitations.error,
                      'Pending invitations could not be loaded.',
                      { 403: 'You need invitation:read permission to view pending invitations.' },
                    )}
                    <Button
                      variant="pill-ghost"
                      disabled={invitations.isFetching}
                      onClick={() => void invitations.refetch()}
                    >
                      Retry
                    </Button>
                  </div>
                ) : invitations.data?.length ? (
                  <div className="grid gap-3">
                    {invitations.data.map((invitation) => (
                      <Card key={invitation.id}>
                        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
                          <div className="min-w-0">
                            <p className="font-medium break-all">{invitation.email}</p>
                            <p className="mt-1 text-sm text-(--muted)">
                              {invitation.role} · Invited {invitationDate(invitation.createdAt)} ·
                              Expires {invitationDate(invitation.expiresAt)}
                            </p>
                          </div>
                          {canWriteInvitations && (
                            <Button
                              type="button"
                              variant="pill-ghost"
                              className="border border-(--rule)"
                              disabled={revoke.isPending}
                              onClick={() => setRevokeTarget(invitation)}
                            >
                              Revoke
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle>No pending invitations</CardTitle>
                      <CardDescription>
                        Invitations that are accepted, revoked or expired are not returned by this
                        API.
                      </CardDescription>
                    </CardHeader>
                  </Card>
                )}
                {canReadMembers && (
                  <p className="text-xs text-(--muted)">
                    Members and pending invitations are separate. Accepted invitees are not returned
                    by the pending invitation endpoint.
                  </p>
                )}
              </section>
            )}
          </div>
        )}
        <Dialog
          open={!!revokeTarget}
          onOpenChange={(open) => {
            if (!open && !revoke.isPending) setRevokeTarget(null);
          }}
        >
          <DialogContent showCloseButton={!revoke.isPending}>
            <DialogTitle>Revoke invitation?</DialogTitle>
            <DialogDescription>
              {revokeTarget?.email} will no longer be able to accept this pending invitation. This
              does not remove an existing user.
            </DialogDescription>
            <div className="flex justify-end gap-2">
              <Button
                variant="pill-ghost"
                disabled={revoke.isPending}
                onClick={() => setRevokeTarget(null)}
              >
                Keep invitation
              </Button>
              <Button
                variant="pill-ghost"
                className="bg-(--accent) text-(--paper)"
                disabled={revoke.isPending}
                onClick={confirmRevoke}
              >
                {revoke.isPending ? 'Revoking…' : 'Revoke invitation'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardShell>
  );
}
