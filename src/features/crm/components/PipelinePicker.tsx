import { useId, useState, type ReactNode, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import {
  type CrmScope,
  type Pipeline,
  useCrmPipelines,
  useSavePipeline,
} from '@/src/features/crm/api/crm';
import { CrmSelect } from '@/src/features/crm/components/CrmRecordForm';
import { getApiErrorMessage } from '@/src/lib/api-error';

const PipelineDialog = ({
  scope,
  pipeline,
  onClose,
  onSaved,
}: Readonly<{
  scope: CrmScope;
  pipeline?: Pipeline;
  onClose: () => void;
  onSaved: (pipeline: Pipeline) => void;
}>) => {
  const nameId = useId();
  const activeId = useId();
  const [name, setName] = useState(pipeline?.name ?? '');
  const [active, setActive] = useState(pipeline?.isActive ?? true);
  const save = useSavePipeline(scope);
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || save.isPending) return;
    save.mutate(
      { id: pipeline?.id, name: name.trim(), isActive: pipeline ? active : undefined },
      {
        onSuccess: (saved) => {
          toast.success('Pipeline saved');
          onSaved(saved);
        },
      },
    );
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) onClose();
      }}
    >
      <DialogContent showCloseButton={!save.isPending}>
        <div>
          <DialogTitle>{pipeline ? 'Edit pipeline' : 'Add pipeline'}</DialogTitle>
          <DialogDescription>Use a name that identifies this sales workflow.</DialogDescription>
        </div>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor={nameId}>Pipeline name</Label>
            <Input
              id={nameId}
              value={name}
              maxLength={120}
              required
              disabled={save.isPending}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          {pipeline && (
            <div className="flex items-center gap-3">
              <Label htmlFor={activeId}>Active</Label>
              <Switch
                id={activeId}
                checked={active}
                onCheckedChange={setActive}
                disabled={pipeline.isDefault || save.isPending}
              />
              {pipeline.isDefault && (
                <span className="text-xs text-(--muted)">The default pipeline stays active.</span>
              )}
            </div>
          )}
          {save.isError && (
            <p role="alert" className="text-sm text-(--accent-deep)">
              {getApiErrorMessage(save.error, 'Could not save the pipeline.')}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="pill-ghost" onClick={onClose} disabled={save.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending || !name.trim()}>
              {save.isPending && <Spinner className="size-4" aria-hidden="true" />} Save pipeline
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export const PipelinePicker = ({
  scope,
  canManage,
  initialPipelineId,
  children,
}: Readonly<{
  scope: CrmScope;
  canManage?: boolean;
  initialPipelineId?: string;
  children: (pipeline: Pipeline) => ReactNode;
}>) => {
  const selectId = useId();
  const pipelines = useCrmPipelines(scope);
  const [selectedId, setSelectedId] = useState(initialPipelineId);
  const [editing, setEditing] = useState<Pipeline | 'new'>();
  const options = pipelines.data ?? [];
  const selected =
    options.find(({ id }) => id === selectedId) ??
    options.find(({ isDefault }) => isDefault) ??
    options[0];

  if (pipelines.isPending)
    return (
      <p role="status" className="flex items-center gap-2 text-sm">
        <Spinner className="size-4" /> Loading pipelines…
      </p>
    );
  if (pipelines.isError)
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
        {getApiErrorMessage(pipelines.error, 'Could not load pipelines.')}
        <Button type="button" variant="pill-ghost" onClick={() => void pipelines.refetch()}>
          Retry
        </Button>
      </div>
    );

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <CrmSelect
          id={selectId}
          label="Sales pipeline"
          value={selected?.id ?? ''}
          onChange={setSelectedId}
          options={options.map(({ id, name, isActive }) => ({
            id,
            name: isActive ? name : name + ' (inactive)',
          }))}
        />
        {canManage && selected && (
          <Button type="button" variant="pill-ghost" onClick={() => setEditing(selected)}>
            Edit pipeline
          </Button>
        )}
        {canManage && (
          <Button type="button" variant="pill-ghost" onClick={() => setEditing('new')}>
            Add pipeline
          </Button>
        )}
      </div>
      {selected && children(selected)}
      {canManage && editing && (
        <PipelineDialog
          scope={scope}
          pipeline={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={(pipeline) => {
            setSelectedId(pipeline.id);
            setEditing(undefined);
          }}
        />
      )}
    </div>
  );
};
