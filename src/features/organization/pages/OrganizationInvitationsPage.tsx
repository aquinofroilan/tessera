import { useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyMessage } from '@/components/ui/empty';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import {
  OrganizationAccessPage,
  type OrganizationPageAccess,
} from '../components/OrganizationAccessPage';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  useAcceptedInvitations,
  useCreateOrganizationInvitation,
  useInvitations,
  useRevokeOrganizationInvitation,
  type Invitation,
} from '@/src/features/auth/api/invitation';
import {
  useAssignableOrganizationRoles,
  useOrganizationMembers,
} from '@/src/features/organization/api/members';
import { getApiErrorMessage, toastApiError } from '@/src/lib/api-error';

function invitationDate(value: string | null) {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function PendingInvitations({ organizationId, session, permissions }: OrganizationPageAccess) {
  const canWriteInvitations = permissions.includes('invitation:write');
  const canReadRoles = permissions.includes('user:read');
  const invitations = useInvitations(true, session, organizationId);
  const assignableRoles = useAssignableOrganizationRoles(
    canWriteInvitations && canReadRoles,
    session,
    organizationId,
  );
  const create = useCreateOrganizationInvitation(session, organizationId);
  const revoke = useRevokeOrganizationInvitation(session, organizationId);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [revokeTarget, setRevokeTarget] = useState<Invitation | null>(null);

  const availableRoles = assignableRoles.data ?? [];
  const selectedInvitationRole = availableRoles.some((option) => option.name === role)
    ? role
    : (availableRoles[0]?.name ?? '');

  function sendInvitation(event: SubmitEvent<HTMLFormElement>) {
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

  function renderPendingInvitations() {
    if (invitations.isPending) {
      return (
        <output className="flex items-center gap-2 py-8">
          <Spinner className="size-4" />
          Loading invitations…
        </output>
      );
    }

    if (invitations.isError) {
      return (
        <div role="alert" className="flex items-center gap-3 text-sm">
          {getApiErrorMessage(invitations.error, 'Pending invitations could not be loaded.', {
            403: 'You need invitation:read permission to view pending invitations.',
          })}
          <Button
            variant="pill-ghost"
            disabled={invitations.isFetching}
            onClick={() => void invitations.refetch()}
          >
            Retry
          </Button>
        </div>
      );
    }

    if (invitations.data?.length) {
      return (
        <div className="grid gap-3">
          {invitations.data.map((invitation) => (
            <Card key={invitation.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
                <div className="min-w-0">
                  <p className="font-medium break-all">{invitation.email}</p>
                  <p className="mt-1 text-sm text-(--muted)">
                    {invitation.role} · Invited {invitationDate(invitation.createdAt)} · Expires{' '}
                    {invitationDate(invitation.expiresAt)}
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
      );
    }

    return (
      <Card>
        <EmptyMessage heading="No pending invitations">
          Invitations awaiting a response will appear here.
        </EmptyMessage>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {canWriteInvitations && !canReadRoles && (
        <p className="text-sm text-(--muted)">
          You need member read access to choose a role for a new invitation.
        </p>
      )}
      {canWriteInvitations && canReadRoles && assignableRoles.isError && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <p role="alert">
            {getApiErrorMessage(assignableRoles.error, 'Assignable roles could not be loaded.')}
          </p>
          <Button
            variant="pill-ghost"
            disabled={assignableRoles.isFetching}
            onClick={() => void assignableRoles.refetch()}
          >
            Retry
          </Button>
        </div>
      )}
      {canWriteInvitations &&
        canReadRoles &&
        assignableRoles.isSuccess &&
        !availableRoles.length && (
          <p className="text-sm text-(--muted)">
            No organization roles are available for new invitations.
          </p>
        )}
      {canWriteInvitations && canReadRoles && (
        <Card>
          <CardHeader>
            <CardTitle>Invite someone</CardTitle>
            <CardDescription>
              Invitation acceptance is handled through the separate invite link. The current API
              creates an invitation but does not confirm email delivery.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={sendInvitation}
              className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px_auto]"
            >
              <div className="grid gap-1.5">
                <Label htmlFor="invitation-email">Email</Label>
                <Input
                  id="invitation-email"
                  type="email"
                  required
                  autoComplete="email"
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="person@example.com"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="invitation-role">Organization role</Label>
                <Select value={selectedInvitationRole} onValueChange={setRole}>
                  <SelectTrigger
                    id="invitation-role"
                    className="w-full"
                    disabled={!availableRoles.length}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableRoles.map((option) => (
                      <SelectItem key={option.name} value={option.name}>
                        {option.name[0] + option.name.slice(1).toLowerCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="submit"
                className="self-end"
                disabled={create.isPending || !email.trim() || !availableRoles.length}
              >
                {create.isPending ? 'Creating…' : 'Create invitation'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
      {renderPendingInvitations()}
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
  );
}

export function OrganizationInvitationsPage() {
  return (
    <OrganizationAccessPage
      title="Pending invitations"
      description="Invite people to the organization and review outstanding invitations."
      readPermission="invitation:read"
    >
      {(access) => (
        <PendingInvitations key={`${access.session}-${access.organizationId}`} {...access} />
      )}
    </OrganizationAccessPage>
  );
}

const AcceptedInvitations = ({ session, organizationId, permissions }: OrganizationPageAccess) => {
  const invitations = useAcceptedInvitations(session, organizationId);
  const members = useOrganizationMembers(
    permissions.includes('user:read'),
    session,
    organizationId,
  );
  const memberNames = new Map(
    members.data?.map((member) => [
      member.id,
      `${member.firstName} ${member.lastName}`.trim() || member.email,
    ]),
  );

  if (invitations.isPending) {
    return (
      <Card>
        <output className="flex items-center gap-2 p-5 text-sm">
          <Spinner className="size-4" /> Loading accepted invitations…
        </output>
      </Card>
    );
  }
  if (invitations.isError) {
    return (
      <Card>
        <EmptyMessage
          role="alert"
          heading="Accepted invitations could not be loaded"
          action={{
            label: 'Retry',
            onClick: () => void invitations.refetch(),
            pending: invitations.isFetching,
          }}
        >
          {getApiErrorMessage(invitations.error, 'Check your connection and try again.', {
            403: 'You need invitation:read permission to view accepted invitations.',
          })}
        </EmptyMessage>
      </Card>
    );
  }
  if (!invitations.data.length) {
    return (
      <Card>
        <EmptyMessage heading="No accepted invitations">
          Accepted invitations will appear here.
        </EmptyMessage>
      </Card>
    );
  }
  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Invited role</TableHead>
            <TableHead>Invited by</TableHead>
            <TableHead>Invited</TableHead>
            <TableHead>Accepted</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invitations.data.map((invitation) => (
            <TableRow key={invitation.id}>
              <TableCell className="font-medium">{invitation.email}</TableCell>
              <TableCell>{invitation.role}</TableCell>
              <TableCell>{memberNames.get(invitation.invitedBy) ?? invitation.invitedBy}</TableCell>
              <TableCell>{invitationDate(invitation.createdAt)}</TableCell>
              <TableCell>{invitationDate(invitation.acceptedAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
};

export const OrganizationAcceptedInvitationsPage = () => (
  <OrganizationAccessPage
    title="Accepted invitations"
    description="Review who accepted an invitation to this organization and when."
    readPermission="invitation:read"
  >
    {(access) => (
      <AcceptedInvitations key={`${access.session}-${access.organizationId}`} {...access} />
    )}
  </OrganizationAccessPage>
);
