import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { getApiErrorMessage } from '@/src/lib/api-error';

export type OrganizationPageAccess = Readonly<{
  organizationId: string;
  session: number;
  permissions: readonly string[];
}>;

type Props = Readonly<{
  title: string;
  description: string;
  readPermission: 'user:read' | 'invitation:read';
  children: (access: OrganizationPageAccess) => ReactNode;
}>;

export function OrganizationAccessPage({ title, description, readPermission, children }: Props) {
  const access = usePermissions();
  const session = useAuthStore((state) => state.sessionVersion);
  let content: ReactNode;

  if (access.isError) {
    content = (
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <p role="alert">{getApiErrorMessage(access.error, 'Access could not be checked.')}</p>
        <Button
          variant="pill-ghost"
          disabled={access.isFetching}
          onClick={() => void access.refetch()}
        >
          Retry
        </Button>
      </div>
    );
  } else if (access.isPending) {
    content = (
      <output className="flex items-center gap-2 text-sm">
        <Spinner className="size-4" /> Checking organization access…
      </output>
    );
  } else if (!access.data.organizationId || !access.data.permissions.includes(readPermission)) {
    content = <p role="alert">You do not have access to this page for the active organization.</p>;
  } else {
    content = children({
      organizationId: access.data.organizationId,
      permissions: access.data.permissions,
      session,
    });
  }

  return (
    <DashboardShell>
      <div className="mx-auto w-full max-w-6xl space-y-6 pb-10">
        <header className="border-b border-(--rule) pb-6">
          <h1 className="font-display text-[clamp(34px,4vw,48px)] leading-tight font-light tracking-[-0.03em]">
            {title}
          </h1>
          <p className="mt-2 text-sm text-(--muted)">{description}</p>
        </header>
        {content}
      </div>
    </DashboardShell>
  );
}
