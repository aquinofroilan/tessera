import { EmptyMessage } from '@/components/ui/empty';
import { useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useCreateOrganizationInvitation,
  useInvitations,
} from '@/src/features/auth/api/invitation';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { type CrmScope } from '@/src/features/crm/api/crm';
import { CrmSelect } from '@/src/features/crm/components/CrmRecordForm';
import { isSalesRepRole, memberDisplayName } from '@/src/features/crm/salesReps';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import {
  type AssignableOrganizationRole,
  useAssignableOrganizationRoles,
  useOrganizationMembers,
} from '@/src/features/organization/api/members';
import { getApiErrorMessage } from '@/src/lib/api-error';

const pageHeader = {
  title: 'Sales reps',
  description: 'See which workspace members can own leads and opportunities.',
};

const roleLabel = (name: string) => name.charAt(0) + name.slice(1).toLowerCase();

const Loading = ({ message }: Readonly<{ message: string }>) => (
  <p role="status" className="flex items-center gap-2 text-sm">
    <Spinner className="size-4" /> {message}
  </p>
);

const LoadError = ({ message, retry }: Readonly<{ message: string; retry: () => void }>) => (
  <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
    {message}
    <Button type="button" variant="pill-ghost" onClick={retry}>
      Retry
    </Button>
  </div>
);

const InviteSalesRep = ({
  scope,
  roles,
  onClose,
}: Readonly<{
  scope: CrmScope;
  roles: readonly AssignableOrganizationRole[];
  onClose: () => void;
}>) => {
  const [roleName, setRoleName] = useState(roles.find(({ name }) => name === 'MEMBER')?.name ?? '');
  const selectedRole = roles.find(({ name }) => name === roleName);
  const invite = useCreateOrganizationInvitation(scope.session, scope.organizationId);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      invite.isPending ||
      !selectedRole ||
      scope.session !== useAuthStore.getState().sessionVersion
    )
      return;
    const email = new FormData(event.currentTarget).get('email');
    if (typeof email !== 'string' || !email.trim()) return;
    invite.mutate(
      { email: email.trim().toLowerCase(), role: selectedRole.name },
      {
        onSuccess: () => {
          toast.success('Invitation created');
          onClose();
        },
      },
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !invite.isPending && onClose()}>
      <DialogContent showCloseButton={!invite.isPending}>
        <div className="grid gap-1.5 pr-6">
          <DialogTitle>Invite sales rep</DialogTitle>
          <DialogDescription>Choose a workspace role that can edit CRM records.</DialogDescription>
        </div>
        <form className="grid gap-4" onSubmit={submit}>
          <div className="grid gap-1.5">
            <Label htmlFor="sales-rep-email">Email</Label>
            <Input
              id="sales-rep-email"
              name="email"
              type="email"
              required
              disabled={invite.isPending}
            />
          </div>
          <div className="grid gap-1.5">
            <CrmSelect
              id="sales-rep-role"
              label="Role"
              options={roles.map(({ name }) => ({ id: name, name: roleLabel(name) }))}
              value={roleName}
              onChange={setRoleName}
              disabled={invite.isPending}
            />
            {selectedRole?.description && (
              <p className="text-sm text-(--muted)">{selectedRole.description}</p>
            )}
          </div>
          {invite.isError && (
            <p role="alert" className="text-sm text-(--accent-deep)">
              {getApiErrorMessage(invite.error, 'Could not create the invitation.')}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="pill-ghost"
              disabled={invite.isPending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!selectedRole || invite.isPending}>
              {invite.isPending && <Spinner className="size-4" />}
              Create invitation
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const SalesReps = ({
  scope,
  permissions,
}: Readonly<{ scope: CrmScope; permissions: readonly string[] }>) => {
  const canInvite = permissions.includes('invitation:write');
  const canReadInvitations = permissions.includes('invitation:read');
  const [inviting, setInviting] = useState(false);
  const members = useOrganizationMembers(true, scope.session, scope.organizationId);
  const roles = useAssignableOrganizationRoles(true, scope.session, scope.organizationId);
  const invitations = useInvitations(canReadInvitations, scope.session, scope.organizationId);
  const assignableRoles = roles.data ?? [];
  const invitationRoles = assignableRoles.filter(({ permissions }) =>
    permissions.includes('crm:write'),
  );
  const reps = (members.data ?? []).filter((member) =>
    member.roles.some((role) => isSalesRepRole(role, assignableRoles)),
  );
  const pending = (invitations.data ?? []).filter(
    (invitation) =>
      invitation.status === 'PENDING' && isSalesRepRole(invitation.role, assignableRoles),
  );

  let directory;
  if (members.isPending) {
    directory = (
      <CardContent>
        <Loading message="Loading sales reps…" />
      </CardContent>
    );
  } else if (members.isError) {
    directory = (
      <CardContent>
        <LoadError
          message={getApiErrorMessage(members.error, 'Could not load sales reps.')}
          retry={() => void members.refetch()}
        />
      </CardContent>
    );
  } else if (!reps.length) {
    directory = (
      <CardContent>
        <EmptyMessage>No workspace members have CRM write access.</EmptyMessage>
      </CardContent>
    );
  } else {
    directory = (
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Workspace roles</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reps.map((rep) => (
              <TableRow key={rep.id}>
                <TableCell className="font-medium">{memberDisplayName(rep)}</TableCell>
                <TableCell>{rep.email}</TableCell>
                <TableCell>{rep.roles.map(roleLabel).join(', ')}</TableCell>
                <TableCell>{rep.status === 'ACTIVE' ? 'Active' : 'Inactive'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    );
  }

  let pendingContent;
  if (invitations.isPending) {
    pendingContent = <Loading message="Loading pending invitations…" />;
  } else if (invitations.isError) {
    pendingContent = (
      <LoadError
        message={getApiErrorMessage(invitations.error, 'Could not load pending invitations.')}
        retry={() => void invitations.refetch()}
      />
    );
  } else if (!pending.length) {
    pendingContent = <EmptyMessage>No pending invitations for CRM roles.</EmptyMessage>;
  } else {
    pendingContent = (
      <ul className="grid gap-2 text-sm">
        {pending.map((invitation) => (
          <li key={invitation.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-medium break-all">{invitation.email}</span>
            <span className="text-(--muted)">{roleLabel(invitation.role)} · Pending</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <DashboardShell
      pageHeader={{
        ...pageHeader,
        actions: canInvite && (
          <Button
            type="button"
            disabled={!invitationRoles.length}
            onClick={() => setInviting(true)}
          >
            Invite sales rep
          </Button>
        ),
      }}
    >
      <div className="grid gap-5">
        {canInvite && roles.isPending && <Loading message="Loading invitation roles…" />}
        {canInvite && roles.isError && (
          <LoadError
            message={getApiErrorMessage(roles.error, 'Could not load invitation roles.')}
            retry={() => void roles.refetch()}
          />
        )}
        {canInvite && roles.isSuccess && !invitationRoles.length && (
          <p className="text-sm text-(--muted)">
            You have no assignable workspace roles with CRM write access.
          </p>
        )}
        <Card className="min-w-0 overflow-hidden">{directory}</Card>
        {canReadInvitations && (
          <Card>
            <CardHeader>
              <CardTitle>Pending invitations</CardTitle>
            </CardHeader>
            <CardContent>{pendingContent}</CardContent>
          </Card>
        )}
      </div>
      {canInvite && inviting && (
        <InviteSalesRep scope={scope} roles={invitationRoles} onClose={() => setInviting(false)} />
      )}
    </DashboardShell>
  );
};

export const SalesRepsPage = () => {
  const access = usePermissions();
  const session = useAuthStore((state) => state.sessionVersion);
  const organizationId = access.data?.organizationId;
  const permissions = access.data?.permissions ?? [];

  if (organizationId && permissions.includes('crm:read') && permissions.includes('user:read')) {
    return (
      <SalesReps
        key={session + ':' + organizationId}
        scope={{ session, organizationId }}
        permissions={permissions}
      />
    );
  }

  let content;
  if (access.isPending) {
    content = <Loading message="Checking sales reps access…" />;
  } else if (access.isError) {
    content = (
      <LoadError message="Could not check sales reps access." retry={() => void access.refetch()} />
    );
  } else {
    content = (
      <p role="alert" className="text-sm">
        CRM and member read access are required to view sales reps.
      </p>
    );
  }
  return <DashboardShell pageHeader={pageHeader}>{content}</DashboardShell>;
};
