import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';

type AttendanceAccessProps = Readonly<{
  title: string;
  description: string;
  actions?: (canWrite: boolean, organizationId: string) => ReactNode;
  children: (access: { organizationId: string; canWrite: boolean }) => ReactNode;
}>;

export const AttendanceAccess = ({
  title,
  description,
  actions,
  children,
}: AttendanceAccessProps) => {
  const access = usePermissions();
  const organizationId = access.data?.organizationId;
  const canRead = access.data?.permissions.includes('hr:read') ?? false;
  const canWrite = access.data?.permissions.includes('hr:write') ?? false;
  const allowed = organizationId && canRead;

  return (
    <DashboardShell
      pageHeader={{
        title,
        description,
        actions: allowed ? actions?.(canWrite, organizationId) : undefined,
      }}
    >
      {access.isPending ? (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Spinner className="size-4" /> Checking attendance access…
        </p>
      ) : access.isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          <span>Could not check attendance access.</span>
          <Button type="button" variant="pill-ghost" onClick={() => void access.refetch()}>
            Retry
          </Button>
        </div>
      ) : allowed && organizationId ? (
        children({ organizationId, canWrite })
      ) : (
        <p role="alert" className="text-sm">
          You do not have access to this attendance page.{' '}
          <Link to="/hr" className="underline underline-offset-4">
            Back to Human Resources
          </Link>
        </p>
      )}
    </DashboardShell>
  );
};
