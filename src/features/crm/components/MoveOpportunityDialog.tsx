import { useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import {
  type CrmScope,
  type Opportunity,
  type PipelineStage,
  useMoveOpportunity,
} from '@/src/features/crm/api/crm';
import { CrmSelect } from '@/src/features/crm/components/CrmRecordForm';
import { stageBehavior } from '@/src/features/crm/components/PipelineStageDialog';
import { getApiErrorMessage } from '@/src/lib/api-error';

export const MoveOpportunityDialog = ({
  scope,
  opportunity,
  stages,
  initialStageId,
  onClose,
}: Readonly<{
  scope: CrmScope;
  opportunity: Opportunity;
  stages: readonly PipelineStage[];
  initialStageId?: string;
  onClose: () => void;
}>) => {
  const [stageId, setStageId] = useState(initialStageId ?? '');
  const move = useMoveOpportunity(scope);
  const available = stages.filter((stage) => stage.isActive && stage.id !== opportunity.stageId);
  const selected = available.find((stage) => stage.id === stageId);
  const closesDeal = selected?.isWon || selected?.isLost;

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || move.isPending || opportunity.status !== 'OPEN') return;
    move.mutate(
      { opportunityId: opportunity.id, stage: selected },
      {
        onSuccess: () => {
          toast.success(closesDeal ? 'Opportunity closed' : 'Opportunity moved');
          onClose();
        },
      },
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !move.isPending && onClose()}>
      <DialogContent showCloseButton={!move.isPending}>
        <div className="grid gap-1.5 pr-6">
          <DialogTitle>Move opportunity</DialogTitle>
          <DialogDescription>{opportunity.name}</DialogDescription>
        </div>
        <form className="grid gap-4" onSubmit={submit}>
          <CrmSelect
            id="opportunity-destination"
            label="Destination stage"
            options={available.map((stage) => ({
              id: stage.id,
              name:
                stage.isWon || stage.isLost
                  ? `${stage.name} · ${stageBehavior(stage)}`
                  : stage.name,
            }))}
            value={stageId}
            onChange={setStageId}
            disabled={move.isPending}
          />
          {closesDeal && (
            <p className="text-sm text-(--ink-soft)">
              This will close the opportunity as {selected.isWon ? 'won' : 'lost'}.
            </p>
          )}
          {move.isError && (
            <p role="alert" className="text-sm text-(--accent-deep)">
              {getApiErrorMessage(move.error, 'Could not move the opportunity.')}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="pill-ghost" disabled={move.isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!selected || move.isPending}>
              {move.isPending && <Spinner className="size-4" />}
              {closesDeal ? 'Close opportunity' : 'Move opportunity'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
