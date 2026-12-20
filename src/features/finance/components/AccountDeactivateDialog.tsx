import { toast } from 'sonner';
import { Trash2 } from '@/components/ui/hugeicons';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { useDeactivateAccount } from '@/src/features/finance/api/accounts';
import type { AccountResponse } from '@/src/features/finance/types/accounts';
import { toastApiError } from '@/src/lib/api-error';

type AccountDeactivateDialogProps = Readonly<{
  account: AccountResponse;
  onOpenChange: (open: boolean) => void;
}>;

export function AccountDeactivateDialog({ account, onOpenChange }: AccountDeactivateDialogProps) {
  const mutation = useDeactivateAccount();

  const deactivate = () => {
    mutation.mutate(account.id, {
      onSuccess: () => {
        toast.success('Account deactivated', {
          description: `${account.code} · ${account.name} is no longer active.`,
        });
        onOpenChange(false);
      },
      onError: (error) =>
        toastApiError(
          error,
          'The account could not be deactivated. It may have active child accounts.',
          {
            403: 'You do not have permission to deactivate accounts. Ask an administrator for account:delete access.',
          },
        ),
    });
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onOpenChange(false);
      }}
    >
      <DialogContent className="top-[20%]">
        <div className="grid gap-1.5 pr-7">
          <DialogTitle className="font-display text-2xl font-normal">
            Deactivate account?
          </DialogTitle>
          <DialogDescription>
            <span className="font-medium text-(--ink)">
              {account.code} · {account.name}
            </span>{' '}
            will be made inactive. This action is unavailable for system accounts and accounts with
            active child accounts.
          </DialogDescription>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="pill-ghost"
            className="border border-(--rule)"
            onClick={() => onOpenChange(false)}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="pill-ghost"
            className="bg-(--accent) text-(--paper) hover:bg-(--accent-deep)"
            onClick={deactivate}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <Spinner className="size-4 text-current" aria-label="Deactivating account" />
            ) : (
              <Trash2 size={15} />
            )}
            {mutation.isPending ? 'Deactivating…' : 'Deactivate account'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
