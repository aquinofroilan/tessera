import { useState, type SubmitEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { type CrmScope, type LeadSource, useSaveLeadSource } from '@/src/features/crm/api/crm';
import { getApiErrorMessage } from '@/src/lib/api-error';

export type LeadSourceSelection =
  | Readonly<{ mode: 'create' }>
  | Readonly<{ mode: 'rename' | 'deactivate'; source: LeadSource }>;

export const LeadSourceDialog = ({
  scope,
  selection,
  onClose,
}: Readonly<{
  scope: CrmScope;
  selection: LeadSourceSelection;
  onClose: () => void;
}>) => {
  const source = selection.mode === 'create' ? undefined : selection.source;
  const [name, setName] = useState(source?.name ?? '');
  const save = useSaveLeadSource(scope);
  const deactivating = selection.mode === 'deactivate';
  const canSubmit =
    !save.isPending && (deactivating || (!!name.trim() && name.trim() !== source?.name));

  let title = 'Add lead source';
  let description = 'Add a choice for the lead form in this organization.';
  let actionLabel = 'Add source';
  if (selection.mode === 'rename') {
    title = 'Rename lead source';
    description = 'The new name will appear on leads that already use this source.';
    actionLabel = 'Save changes';
  } else if (selection.mode === 'deactivate') {
    title = 'Deactivate lead source?';
    description = `${selection.source.name} will stay visible on existing leads and disappear from the choices for new assignments.`;
    actionLabel = 'Deactivate';
  }

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    const trimmedName = name.trim();
    const callbacks = { onSuccess: onClose };
    if (selection.mode === 'create') {
      save.mutate({ action: 'create', name: trimmedName }, callbacks);
    } else if (selection.mode === 'rename') {
      save.mutate({ action: 'rename', id: selection.source.id, name: trimmedName }, callbacks);
    } else {
      save.mutate({ action: 'deactivate', id: selection.source.id }, callbacks);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent>
        <div className="grid gap-1.5 pr-6">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </div>
        <form className="grid gap-4" onSubmit={submit}>
          {!deactivating && (
            <div className="grid gap-1.5">
              <Label htmlFor="lead-source-name">Name</Label>
              <Input
                id="lead-source-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={120}
                required
                disabled={save.isPending}
              />
            </div>
          )}
          {save.isError && (
            <p role="alert" className="text-sm text-(--accent-deep)">
              {getApiErrorMessage(save.error, 'Could not update the lead source.')}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="pill-ghost" onClick={onClose} disabled={save.isPending}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={deactivating ? 'destructive' : 'default'}
              disabled={!canSubmit}
            >
              {save.isPending && <Spinner className="size-4" />}
              {actionLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
