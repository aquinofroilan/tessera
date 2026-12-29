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
import { type CrmScope, type PipelineStage, useCrmStages } from '@/src/features/crm/api/crm';
import {
  PipelineStageDialog,
  stageBehavior,
} from '@/src/features/crm/components/PipelineStageDialog';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { getApiErrorMessage } from '@/src/lib/api-error';

const pageHeader = {
  title: 'Pipeline stages',
  description: 'Configure the steps opportunities move through in this organization.',
};

const PipelineStages = ({ scope, canWrite }: Readonly<{ scope: CrmScope; canWrite: boolean }>) => {
  const stages = useCrmStages(scope, true);
  const [selection, setSelection] = useState<PipelineStage | 'new' | null>(null);
  const orderedStages = [...(stages.data ?? [])].sort(
    (first, second) => first.sortOrder - second.sortOrder || first.code.localeCompare(second.code),
  );

  return (
    <DashboardShell
      pageHeader={{
        ...pageHeader,
        actions: canWrite && (
          <Button type="button" onClick={() => setSelection('new')}>
            Add pipeline stage
          </Button>
        ),
      }}
    >
      <Card className="min-w-0 overflow-hidden">
        {stages.isPending ? (
          <CardContent>
            <p role="status" className="flex items-center gap-2 text-sm">
              <Spinner className="size-4" /> Loading pipeline stages…
            </p>
          </CardContent>
        ) : stages.isError ? (
          <CardContent role="alert" className="flex flex-wrap items-center gap-3 text-sm">
            {getApiErrorMessage(stages.error, 'Could not load pipeline stages.')}
            <Button type="button" variant="pill-ghost" onClick={() => void stages.refetch()}>
              Retry
            </Button>
          </CardContent>
        ) : orderedStages.length === 0 ? (
          <CardContent className="py-6">
            <p className="text-center text-sm text-(--muted)">
              No pipeline stages have been configured.
            </p>
          </CardContent>
        ) : (
          <CardContent className="p-0">
            <Table className="min-w-[680px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Stage</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Win probability</TableHead>
                  <TableHead>Behavior</TableHead>
                  <TableHead>Status</TableHead>
                  {canWrite && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {orderedStages.map((stage) => (
                  <TableRow key={stage.id}>
                    <TableCell className="whitespace-normal">
                      <p className="font-medium">{stage.name}</p>
                      {stage.description && (
                        <p className="text-xs text-(--muted)">{stage.description}</p>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{stage.code}</TableCell>
                    <TableCell>{stage.sortOrder}</TableCell>
                    <TableCell>{stage.probabilityPct}%</TableCell>
                    <TableCell>{stageBehavior(stage)}</TableCell>
                    <TableCell>{stage.isActive ? 'Active' : 'Inactive'}</TableCell>
                    {canWrite && (
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="pill-ghost"
                          size="sm"
                          onClick={() => setSelection(stage)}
                          aria-label={'Edit ' + stage.name}
                        >
                          Edit
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>
      {canWrite && selection && (
        <PipelineStageDialog
          scope={scope}
          stage={selection === 'new' ? undefined : selection}
          onClose={() => setSelection(null)}
        />
      )}
    </DashboardShell>
  );
};

export const PipelineStagesPage = () => {
  const access = usePermissions();
  const session = useAuthStore((state) => state.sessionVersion);
  const organizationId = access.data?.organizationId;
  const permissions = access.data?.permissions ?? [];

  if (organizationId && permissions.includes('crm:read')) {
    return (
      <PipelineStages
        key={session + ':' + organizationId}
        scope={{ session, organizationId }}
        canWrite={permissions.includes('crm:write')}
      />
    );
  }

  return (
    <DashboardShell pageHeader={pageHeader}>
      {access.isPending ? (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Spinner className="size-4" /> Checking CRM access…
        </p>
      ) : access.isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          Could not check CRM access.
          <Button type="button" variant="pill-ghost" onClick={() => void access.refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <p role="alert" className="text-sm">
          CRM read access is required for this workspace.
        </p>
      )}
    </DashboardShell>
  );
};
