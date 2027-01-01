import { useId, useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
  type CrmScope,
  type Opportunity,
  type Pipeline,
  useCrmStages,
  useTransferOpportunity,
} from '@/src/features/crm/api/crm';
import { CrmSelect } from '@/src/features/crm/components/CrmRecordForm';
import { getApiErrorMessage } from '@/src/lib/api-error';

export const OpportunityPipelineTransfer = ({
  scope,
  opportunity,
  pipelines,
  onTransferred,
}: Readonly<{
  scope: CrmScope;
  opportunity: Opportunity;
  pipelines: readonly Pipeline[];
  onTransferred: (opportunity: Opportunity) => void;
}>) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [pipelineId, setPipelineId] = useState('');
  const [stageId, setStageId] = useState('');
  const destinations = pipelines.filter(
    (pipeline) => pipeline.isActive && pipeline.id !== opportunity.pipelineId,
  );
  const destination = destinations.find((pipeline) => pipeline.id === pipelineId);
  const stages = useCrmStages(scope, open && Boolean(destination), destination?.id);
  const transfer = useTransferOpportunity(scope);
  const availableStages = (stages.data ?? []).filter(
    (stage) => stage.isActive && !stage.isWon && !stage.isLost,
  );
  const canSubmit =
    destination && availableStages.some((stage) => stage.id === stageId) && !transfer.isPending;

  if (!destinations.length) return null;
  if (!open)
    return (
      <Button type="button" variant="pill-ghost" onClick={() => setOpen(true)}>
        Move to another pipeline
      </Button>
    );

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    transfer.mutate(
      { id: opportunity.id, pipelineId, stageId },
      {
        onSuccess: (saved) => {
          toast.success('Opportunity moved');
          setPipelineId('');
          setStageId('');
          setOpen(false);
          onTransferred(saved);
        },
      },
    );
  };

  return (
    <form onSubmit={submit} className="grid w-full gap-3 rounded-lg border border-(--rule) p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <CrmSelect
          id={id + '-pipeline'}
          label="Destination pipeline"
          value={pipelineId}
          options={destinations}
          onChange={(next) => {
            setPipelineId(next);
            setStageId('');
            transfer.reset();
          }}
          disabled={transfer.isPending}
        />
        <CrmSelect
          id={id + '-stage'}
          label="Destination stage"
          value={stageId}
          options={availableStages}
          onChange={setStageId}
          disabled={!availableStages.length || transfer.isPending}
        />
      </div>
      {destination && stages.isPending && (
        <p role="status" className="text-sm">
          Loading destination stages…
        </p>
      )}
      {stages.isError && (
        <div role="alert" className="flex items-center gap-2 text-sm">
          Could not load destination stages.
          <Button type="button" variant="pill-ghost" onClick={() => void stages.refetch()}>
            Retry
          </Button>
        </div>
      )}
      {destination && stages.isSuccess && !availableStages.length && (
        <p className="text-sm">This pipeline has no active open stages.</p>
      )}
      {transfer.isError && (
        <p role="alert" className="text-sm text-(--accent-deep)">
          {getApiErrorMessage(transfer.error, 'Could not move the opportunity.')}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="pill-ghost"
          disabled={transfer.isPending}
          onClick={() => {
            transfer.reset();
            setOpen(false);
          }}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={!canSubmit}>
          {transfer.isPending && <Spinner className="size-4" aria-hidden="true" />} Move opportunity
        </Button>
      </div>
    </form>
  );
};
