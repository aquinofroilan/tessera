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
import {
  type CrmScope,
  type Pipeline,
  type PipelineStage,
  useCrmStages,
} from '@/src/features/crm/api/crm';
import { PipelinePicker } from '@/src/features/crm/components/PipelinePicker';
import {
  PipelineStageDialog,
  stageBehavior,
} from '@/src/features/crm/components/PipelineStageDialog';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { getApiErrorMessage } from '@/src/lib/api-error';

const pageHeader = {
  title: 'Pipeline stages',
  description: 'Manage named sales pipelines and configure the steps opportunities move through.',
};

const PipelineStages = ({
  scope,
  canWrite,
  pipeline,
}: Readonly<{ scope: CrmScope; canWrite: boolean; pipeline: Pipeline }>) => {
  const stages = useCrmStages(scope, true, pipeline.id);
  const [selection, setSelection] = useState<PipelineStage | 'new' | null>(null);
  const orderedStages = [...(stages.data ?? [])].sort(
    (first, second) => first.sortOrder - second.sortOrder || first.code.localeCompare(second.code),
  );

  let content;
  if (stages.isPending) {
    content = (
      <CardContent>
        <p role="status" className="flex items-center gap-2 text-sm">
          <Spinner className="size-4" /> Loading pipeline stages…
        </p>
      </CardContent>
    );
  } else if (stages.isError) {
    content = (
      <CardContent role="alert" className="flex flex-wrap items-center gap-3 text-sm">
        {getApiErrorMessage(stages.error, 'Could not load pipeline stages.')}
        <Button type="button" variant="pill-ghost" onClick={() => void stages.refetch()}>
          Retry
        </Button>
      </CardContent>
    );
  } else if (orderedStages.length === 0) {
    content = (
      <CardContent className="py-6">
        <EmptyMessage>No pipeline stages have been configured.</EmptyMessage>
      </CardContent>
    );
  } else {
    content = (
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
    );
  }

  return (
    <>
      {canWrite && pipeline.isActive && (
        <Button type="button" className="justify-self-start" onClick={() => setSelection('new')}>
          Add pipeline stage
        </Button>
      )}
      <Card className="min-w-0 overflow-hidden">{content}</Card>
      {canWrite && selection && (
        <PipelineStageDialog
          scope={scope}
          pipelineId={pipeline.id}
          stage={selection === 'new' ? undefined : selection}
          onClose={() => setSelection(null)}
        />
      )}
    </>
  );
};

export const PipelineStagesPage = ({
  initialPipelineId,
}: Readonly<{ initialPipelineId?: string }>) => {
  const access = usePermissions();
  const session = useAuthStore((state) => state.sessionVersion);
  const organizationId = access.data?.organizationId;
  const permissions = access.data?.permissions ?? [];

  if (organizationId && permissions.includes('crm:read')) {
    return (
      <DashboardShell pageHeader={pageHeader}>
        <PipelinePicker
          key={session + ':' + organizationId}
          scope={{ session, organizationId }}
          initialPipelineId={initialPipelineId}
          canManage={permissions.includes('crm:write')}
        >
          {(pipeline) => (
            <PipelineStages
              key={pipeline.id}
              scope={{ session, organizationId }}
              canWrite={permissions.includes('crm:write')}
              pipeline={pipeline}
            />
          )}
        </PipelinePicker>
      </DashboardShell>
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
