import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { useActiveSessions, useRevokeSessions } from '@/src/features/auth/api/sessions';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { getApiErrorMessage } from '@/src/lib/api-error';

type Revocation = { sessionId: string | null };

function formatSessionTime(value: string) {
  // The API returns UTC timestamps without a time zone suffix.
  return new Date(`${value}Z`).toLocaleString();
}

function ActiveSessions() {
  const permissions = usePermissions();
  const superAdmin = permissions.data?.roles.includes('SUPER_ADMIN') ?? false;
  const canRead = superAdmin || Boolean(permissions.data?.permissions.includes('session:read'));
  const canRevoke = superAdmin || Boolean(permissions.data?.permissions.includes('session:delete'));
  const sessions = useActiveSessions(canRead);
  const revoke = useRevokeSessions();
  const [confirmation, setConfirmation] = useState<Revocation | null>(null);

  if (permissions.isPending || (canRead && sessions.isPending)) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm">
        <Spinner className="size-4" /> Loading active sessions…
      </p>
    );
  }

  const failed = permissions.isError ? permissions : canRead && sessions.isError ? sessions : null;
  if (failed) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
        {getApiErrorMessage(failed.error, 'Could not load active sessions.')}
        <Button
          type="button"
          variant="outline"
          disabled={failed.isFetching}
          onClick={() => void failed.refetch()}
        >
          Retry
        </Button>
      </div>
    );
  }

  if (!canRead) return <p className="text-sm">You don’t have access to view active sessions.</p>;
  if (!sessions.data?.length) return <p className="text-sm">No active sessions found.</p>;

  const rows = [...sessions.data].sort(
    (a, b) => Number(b.current) - Number(a.current) || b.createdAt.localeCompare(a.createdAt),
  );
  const otherSessions = rows.filter((session) => !session.current);
  const openConfirmation = (sessionId: string | null) => {
    revoke.reset();
    setConfirmation({ sessionId });
  };

  return (
    <div className="space-y-4">
      {canRevoke && otherSessions.length > 0 && (
        <Button type="button" variant="outline" onClick={() => openConfirmation(null)}>
          Sign out all other sessions
        </Button>
      )}
      <ul className="divide-y divide-(--rule) border-y border-(--rule)">
        {rows.map((session) => (
          <li key={session.id} className="flex flex-wrap justify-between gap-3 py-4">
            <div className="min-w-0 flex-1 space-y-2 text-sm">
              <h3 className="font-medium">
                {session.current ? 'Current session' : 'Other session'}
              </h3>
              <p className="break-words text-(--ink-soft)">
                {session.userAgent || 'Browser information unavailable'}
              </p>
              <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-(--muted)">
                <div>
                  <dt>IP address</dt>
                  <dd>{session.ipAddress || '—'}</dd>
                </div>
                <div>
                  <dt>Started</dt>
                  <dd>{formatSessionTime(session.createdAt)}</dd>
                </div>
                <div>
                  <dt>Expires</dt>
                  <dd>{formatSessionTime(session.expiresAt)}</dd>
                </div>
              </dl>
            </div>
            {canRevoke && !session.current && (
              <Button type="button" variant="outline" onClick={() => openConfirmation(session.id)}>
                Sign out
              </Button>
            )}
          </li>
        ))}
      </ul>
      {confirmation && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !revoke.isPending) setConfirmation(null);
          }}
        >
          <DialogContent showCloseButton={!revoke.isPending}>
            <DialogTitle>
              {confirmation.sessionId ? 'Sign out this session?' : 'Sign out all other sessions?'}
            </DialogTitle>
            <DialogDescription>You’ll stay signed in on your current session.</DialogDescription>
            {revoke.isError && (
              <p role="alert" className="text-destructive text-sm">
                {getApiErrorMessage(revoke.error, 'Could not sign out the selected sessions.')}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={revoke.isPending}
                onClick={() => setConfirmation(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={revoke.isPending || !canRevoke}
                onClick={() =>
                  revoke.mutate(confirmation.sessionId, {
                    onSuccess: () => {
                      setConfirmation(null);
                      toast.success(
                        confirmation.sessionId ? 'Session signed out' : 'Other sessions signed out',
                      );
                    },
                  })
                }
              >
                {revoke.isPending ? 'Signing out…' : 'Sign out'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

export function ActiveSessionsPage() {
  const session = useAuthStore((state) => state.sessionVersion);
  return (
    <DashboardShell>
      <div className="mx-auto w-full max-w-3xl space-y-5 pb-10">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-(--rule) pb-6">
          <h1 className="font-display text-4xl font-light tracking-tight">Account settings</h1>
          <Button asChild variant="outline">
            <Link to="/account/settings">Profile and password</Link>
          </Button>
        </header>
        <Card>
          <CardHeader>
            <CardTitle>Active sessions</CardTitle>
          </CardHeader>
          <CardContent>
            <ActiveSessions key={session} />
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
