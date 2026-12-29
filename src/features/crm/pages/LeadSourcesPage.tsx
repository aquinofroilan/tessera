import { EmptyMessage } from '@/components/ui/empty';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { type CrmScope, useLeadSources } from '@/src/features/crm/api/crm';
import {
  LeadSourceDialog,
  type LeadSourceSelection,
} from '@/src/features/crm/components/LeadSourceDialog';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { getApiErrorMessage } from '@/src/lib/api-error';

const pageHeader = {
  title: 'Lead sources',
  description: 'Manage the choices your organization uses to track where leads come from.',
};

const LeadSources = ({ scope, canWrite }: Readonly<{ scope: CrmScope; canWrite: boolean }>) => {
  const sources = useLeadSources(scope);
  const [selection, setSelection] = useState<LeadSourceSelection | null>(null);

  let content;
  if (sources.isPending) {
    content = (
      <CardContent>
        <p role="status" className="flex items-center gap-2 text-sm">
          <Spinner className="size-4" /> Loading lead sources…
        </p>
      </CardContent>
    );
  } else if (sources.isError) {
    content = (
      <CardContent role="alert" className="flex flex-wrap items-center gap-3 text-sm">
        {getApiErrorMessage(sources.error, 'Could not load lead sources.')}
        <Button type="button" variant="pill-ghost" onClick={() => void sources.refetch()}>
          Retry
        </Button>
      </CardContent>
    );
  } else if (!sources.data.length) {
    content = (
      <CardContent className="py-6">
        <EmptyMessage>No lead sources have been configured.</EmptyMessage>
      </CardContent>
    );
  } else {
    content = (
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              {canWrite && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {sources.data.map((source) => (
              <TableRow key={source.id}>
                <TableCell className="font-medium whitespace-normal">{source.name}</TableCell>
                <TableCell>{source.isActive ? 'Active' : 'Inactive'}</TableCell>
                {canWrite && (
                  <TableCell>
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="pill-ghost"
                        aria-label={'Rename ' + source.name}
                        onClick={() => setSelection({ mode: 'rename', source })}
                      >
                        Rename
                      </Button>
                      {source.isActive && (
                        <Button
                          type="button"
                          size="sm"
                          variant="pill-ghost"
                          aria-label={'Deactivate ' + source.name}
                          onClick={() => setSelection({ mode: 'deactivate', source })}
                        >
                          Deactivate
                        </Button>
                      )}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    );
  }

  return (
    <DashboardShell
      pageHeader={{
        ...pageHeader,
        actions: canWrite && (
          <Button type="button" onClick={() => setSelection({ mode: 'create' })}>
            Add lead source
          </Button>
        ),
      }}
    >
      <Card className="min-w-0 overflow-hidden">{content}</Card>
      {canWrite && selection && (
        <LeadSourceDialog scope={scope} selection={selection} onClose={() => setSelection(null)} />
      )}
    </DashboardShell>
  );
};

export const LeadSourcesPage = () => {
  const access = usePermissions();
  const session = useAuthStore((state) => state.sessionVersion);
  const organizationId = access.data?.organizationId;
  const permissions = access.data?.permissions ?? [];

  if (organizationId && permissions.includes('crm:read')) {
    return (
      <LeadSources
        key={session + ':' + organizationId}
        scope={{ session, organizationId }}
        canWrite={permissions.includes('crm:write')}
      />
    );
  }

  let content;
  if (access.isPending) {
    content = (
      <p role="status" className="flex items-center gap-2 text-sm">
        <Spinner className="size-4" /> Checking CRM access…
      </p>
    );
  } else if (access.isError) {
    content = (
      <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
        Could not check CRM access.
        <Button type="button" variant="pill-ghost" onClick={() => void access.refetch()}>
          Retry
        </Button>
      </div>
    );
  } else {
    content = (
      <p role="alert" className="text-sm">
        CRM read access is required for this workspace.
      </p>
    );
  }

  return <DashboardShell pageHeader={pageHeader}>{content}</DashboardShell>;
};
