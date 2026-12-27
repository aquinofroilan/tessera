import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { getApiErrorMessage } from '@/src/lib/api-error';

export function BillLoadError({
  error,
  fallback,
  onRetry,
}: Readonly<{ error: unknown; fallback: string; onRetry: () => void }>) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-5 py-4">
      <p role="alert" className="text-sm">
        {getApiErrorMessage(error, fallback, {
          403: 'You do not have permission to view vendor bills.',
          404: 'This bill could not be found in the current workspace.',
        })}
      </p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}

export function VendorBillsAccess({ children }: Readonly<{ children: ReactNode }>) {
  const permissions = usePermissions();
  let content = children;

  if (permissions.isPending) {
    content = (
      <p role="status" className="flex items-center gap-2 text-sm">
        <Spinner className="size-4" /> Checking Accounts Payable access…
      </p>
    );
  } else if (permissions.isError) {
    content = (
      <BillLoadError
        error={permissions.error}
        fallback="Could not check Accounts Payable access."
        onRetry={() => void permissions.refetch()}
      />
    );
  } else if (!permissions.data.permissions.includes('ap:read')) {
    content = (
      <div className="space-y-3">
        <p role="alert">You do not have permission to view vendor bills.</p>
        <Link to="/finance" className="underline">
          Back to Finance
        </Link>
      </div>
    );
  }

  return <DashboardShell>{content}</DashboardShell>;
}
