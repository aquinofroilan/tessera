import { useForm } from '@tanstack/react-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { Check, X } from '@/components/ui/hugeicons';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useUpdateAccount } from '@/src/features/finance/api/accounts';
import type { AccountResponse } from '@/src/features/finance/types/accounts';
import { toastApiError } from '@/src/lib/api-error';

const accountSchema = z.object({
  name: z.string().trim().min(1, 'Account name is required'),
  description: z.string().trim(),
});

type AccountEditDialogProps = Readonly<{
  account: AccountResponse;
  onOpenChange: (open: boolean) => void;
}>;

export function AccountEditDialog({ account, onOpenChange }: AccountEditDialogProps) {
  const updateMutation = useUpdateAccount();
  const isPending = updateMutation.isPending;
  const form = useForm({
    defaultValues: {
      name: account.name,
      description: account.description ?? '',
    },
    validators: { onSubmit: accountSchema },
    onSubmit: ({ value }) => {
      if (isPending) return;
      const name = value.name.trim();
      const description = value.description.trim();

      updateMutation.mutate(
        {
          id: account.id,
          body: {
            name: name === account.name ? undefined : name,
            description: description === (account.description ?? '') ? undefined : description,
          },
        },
        {
          onSuccess: (updated) => {
            toast.success('Account updated', {
              description: `${updated.code} · ${updated.name} has been saved.`,
            });
            onOpenChange(false);
          },
          onError: (error) =>
            toastApiError(
              error,
              'The account could not be updated. Check your connection and try again.',
              {
                403: 'You do not have permission to update accounts. Ask an administrator for account:update access.',
              },
            ),
        },
      );
    },
  });

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isPending) onOpenChange(false);
      }}
    >
      <DialogContent className="top-[12%] max-h-[80dvh] overflow-y-auto duration-200 sm:max-w-xl">
        <div className="grid gap-1.5 pr-7">
          <DialogTitle className="font-display text-2xl font-normal">Edit account</DialogTitle>
          <DialogDescription>
            Update the account name or description. Code, type, and parent remain fixed.
          </DialogDescription>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
          className="grid gap-5"
        >
          <FieldGroup className="grid gap-4">
            <form.Field name="name">
              {(field) => {
                const isInvalid = field.state.meta.errors.length > 0;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={`account-${account.id}-name`}>
                      Name <span className="text-(--accent)">*</span>
                    </FieldLabel>
                    <Input
                      id={`account-${account.id}-name`}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={isInvalid}
                      disabled={isPending}
                    />
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                );
              }}
            </form.Field>
            <Field>
              <FieldLabel htmlFor={`account-${account.id}-code`}>Code</FieldLabel>
              <Input
                id={`account-${account.id}-code`}
                value={account.code}
                readOnly
                aria-readonly="true"
                className="font-mono"
              />
              <FieldDescription>Account codes cannot be changed after creation.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor={`account-${account.id}-type`}>Account type</FieldLabel>
              <Input
                id={`account-${account.id}-type`}
                value={account.type}
                readOnly
                aria-readonly="true"
              />
            </Field>
            <form.Field name="description">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={`account-${account.id}-description`}>Description</FieldLabel>
                  <Textarea
                    id={`account-${account.id}-description`}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    disabled={isPending}
                  />
                  <FieldDescription>Leave blank to clear an existing description.</FieldDescription>
                </Field>
              )}
            </form.Field>
          </FieldGroup>
          <div className="flex justify-end gap-2 border-t border-(--rule-soft) pt-4">
            <Button
              type="button"
              variant="pill-ghost"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              <X size={15} />
              Cancel
            </Button>
            <Button
              type="submit"
              variant="pill-ghost"
              className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
              disabled={isPending}
            >
              {isPending ? (
                <Spinner className="size-4 text-current" aria-label="Saving account" />
              ) : (
                <Check size={15} />
              )}
              {isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
