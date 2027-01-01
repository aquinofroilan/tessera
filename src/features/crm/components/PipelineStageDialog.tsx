import { useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  type CrmScope,
  type PipelineStage,
  useSavePipelineStage,
} from '@/src/features/crm/api/crm';
import { CrmSelect } from '@/src/features/crm/components/CrmRecordForm';
import { getApiErrorMessage } from '@/src/lib/api-error';

const behaviors = [
  { id: 'open', name: 'Open' },
  { id: 'won', name: 'Won' },
  { id: 'lost', name: 'Lost' },
];

export const stageBehavior = (stage: PipelineStage) => {
  if (stage.isWon) return 'Won';
  if (stage.isLost) return 'Lost';
  return 'Open';
};

export const PipelineStageDialog = ({
  scope,
  pipelineId,
  stage,
  onClose,
}: Readonly<{
  scope: CrmScope;
  pipelineId: string;
  stage?: PipelineStage;
  onClose: () => void;
}>) => {
  const [behavior, setBehavior] = useState(stage ? stageBehavior(stage).toLowerCase() : 'open');
  const [active, setActive] = useState(stage?.isActive ?? true);
  const [order, setOrder] = useState(stage ? String(stage.sortOrder) : '');
  const [probability, setProbability] = useState(String(stage?.probabilityPct ?? 0));
  const [error, setError] = useState('');
  const save = useSavePipelineStage(scope, pipelineId);
  const pending = save.isPending;

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const field = (name: string) => {
      const value = form.get(name);
      return typeof value === 'string' ? value.trim() : '';
    };
    const code = field('code');
    const name = field('name');
    const sortOrder = order === '' ? undefined : Number(order);
    const probabilityPct = probability === '' ? undefined : Number(probability);
    if (!name || (!stage && !code)) {
      setError('Enter a code and name.');
      return;
    }
    if (
      sortOrder !== undefined &&
      (!Number.isInteger(sortOrder) || sortOrder < -2147483648 || sortOrder > 2147483647)
    ) {
      setError(
        'Enter a whole number for the display order between −2,147,483,648 and 2,147,483,647.',
      );
      return;
    }
    if (
      probabilityPct !== undefined &&
      (!Number.isFinite(probabilityPct) || probabilityPct < 0 || probabilityPct > 100)
    ) {
      setError('Enter a win probability between 0 and 100.');
      return;
    }
    setError('');
    save.mutate(
      {
        id: stage?.id,
        body: {
          code: stage ? undefined : code,
          name,
          description: field('description'),
          sortOrder,
          probabilityPct,
          isWon: behavior === 'won',
          isLost: behavior === 'lost',
          isActive: stage ? active : undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success(stage ? 'Pipeline stage updated' : 'Pipeline stage created');
          onClose();
        },
        onError: (cause) =>
          setError(getApiErrorMessage(cause, 'Could not save the pipeline stage.')),
      },
    );
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl"
        showCloseButton={!pending}
      >
        <div className="grid gap-1.5">
          <DialogTitle>{stage ? 'Edit pipeline stage' : 'Add pipeline stage'}</DialogTitle>
          <DialogDescription>
            Set where this stage appears and how it affects opportunities.
          </DialogDescription>
        </div>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="stage-code">Code</Label>
              <Input
                id="stage-code"
                name="code"
                defaultValue={stage?.code}
                readOnly={Boolean(stage)}
                maxLength={64}
                required
                disabled={pending}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="stage-name">Name</Label>
              <Input
                id="stage-name"
                name="name"
                defaultValue={stage?.name}
                required
                disabled={pending}
              />
            </div>
            <CrmSelect
              id="stage-behavior"
              label="Behavior"
              options={behaviors}
              value={behavior}
              onChange={setBehavior}
              disabled={pending}
            />
            <div className="grid gap-1.5">
              <Label htmlFor="stage-order">Display order</Label>
              <Input
                id="stage-order"
                name="sortOrder"
                type="text"
                inputMode="numeric"
                value={order}
                onChange={(event) => {
                  const value = event.target.value;
                  if (/^-?\d*$/.test(value)) setOrder(value);
                }}
                placeholder="After existing stages"
                disabled={pending}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="stage-probability">Win probability</Label>
              <InputGroup className="h-auto rounded-[10px] border-(--rule) bg-(--card) has-[[data-slot=input-group-control]:focus-visible]:border-(--ink) has-[[data-slot=input-group-control]:focus-visible]:shadow-[0_0_0_3px_rgb(23_22_15/6%)] has-[[data-slot=input-group-control]:focus-visible]:ring-0">
                <InputGroupInput
                  id="stage-probability"
                  name="probabilityPct"
                  type="text"
                  inputMode="decimal"
                  value={probability}
                  onChange={(event) => {
                    const value = event.target.value.replace(',', '.');
                    if (/^\d*(\.\d{0,2})?$/.test(value)) setProbability(value);
                  }}
                  disabled={pending}
                  aria-describedby="stage-probability-unit"
                  className="border-0 focus-visible:shadow-none"
                />
                <InputGroupAddon align="inline-end" className="pr-3.5">
                  <InputGroupText aria-hidden="true">%</InputGroupText>
                  <span id="stage-probability-unit" className="sr-only">
                    Percent
                  </span>
                </InputGroupAddon>
              </InputGroup>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="stage-description">Description</Label>
            <Textarea
              id="stage-description"
              name="description"
              defaultValue={stage?.description ?? ''}
              disabled={pending}
            />
          </div>
          {stage && (
            <div className="flex items-center gap-2">
              <Switch
                id="stage-active"
                checked={active}
                onCheckedChange={setActive}
                disabled={pending}
              />
              <Label htmlFor="stage-active">Active stage</Label>
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-(--accent-deep)">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="pill-ghost" onClick={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner className="size-4" />}
              {stage ? 'Save changes' : 'Add stage'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
