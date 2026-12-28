import { useState, type ReactNode } from 'react';
import { useForm } from '@tanstack/react-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { Plus } from '@/components/ui/hugeicons';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { useCreateTaxRate } from '@/src/features/finance/api/taxRates';
import { toastApiError } from '@/src/lib/api-error';

const taxRateSchema = z.object({
  name: z.string().trim().min(1, 'Tax rate name is required'),
  code: z.string().trim().min(1, 'Tax rate code is required'),
  percentage: z
    .string()
    .trim()
    .min(1, 'Percentage is required')
    .refine(
      (value) => Number.isFinite(Number(value)) && Number(value) > 0,
      'Enter a percentage greater than zero',
    ),
  authority: z.string().trim().min(1, 'Tax authority is required'),
});

type TaxRateFormValues = z.infer<typeof taxRateSchema>;

const defaultValues: TaxRateFormValues = {
  name: '',
  code: '',
  percentage: '',
  authority: '',
};

export function TaxRateCreateForm({ trigger }: Readonly<{ trigger: ReactNode }>) {
  const [open, setOpen] = useState(false);
  const createMutation = useCreateTaxRate();
  const isPending = createMutation.isPending;

  const form = useForm({
    defaultValues,
    validators: { onSubmit: taxRateSchema },
    onSubmit: ({ value }) => {
      if (isPending) return;
      createMutation.mutate(
        {
          name: value.name.trim(),
          code: value.code.trim(),
          percentage: Number(value.percentage),
          authority: value.authority.trim(),
        },
        {
          onSuccess: (created) => {
            toast.success('Tax rate created', {
              description: `${created.name} is ready to add to a tax group.`,
            });
            close();
          },
          onError: (error) =>
            toastApiError(
              error,
              'The tax rate could not be created. Check your connection and try again.',
              {
                403: 'You do not have permission to create tax rates. Ask an administrator for tax:create access.',
              },
            ),
        },
      );
    },
  });

  function close() {
    form.reset();
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (isPending) return;
        if (nextOpen) setOpen(true);
        else close();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        showCloseButton={!isPending}
      >
        <div className="grid gap-2">
          <DialogTitle>Add a tax rate</DialogTitle>
          <DialogDescription>
            Define a tax rate and authority for use in tax groups.
          </DialogDescription>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
          className="grid w-full gap-5"
        >
          <FieldGroup className="grid gap-5 sm:grid-cols-2">
            <form.Field name="name">
              {(field) => {
                const isInvalid = field.state.meta.errors.length > 0;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>
                      Name <span className="text-(--accent)">*</span>
                    </FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={isInvalid}
                      placeholder="State Sales Tax"
                      disabled={isPending}
                    />
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                );
              }}
            </form.Field>
            <form.Field name="code">
              {(field) => {
                const isInvalid = field.state.meta.errors.length > 0;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>
                      Code <span className="text-(--accent)">*</span>
                    </FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={isInvalid}
                      className="font-mono"
                      placeholder="STATE-SALES"
                      disabled={isPending}
                    />
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                );
              }}
            </form.Field>
            <form.Field name="percentage">
              {(field) => {
                const isInvalid = field.state.meta.errors.length > 0;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>
                      Percentage <span className="text-(--accent)">*</span>
                    </FieldLabel>
                    <div className="relative">
                      <Input
                        id={field.name}
                        name={field.name}
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-invalid={isInvalid}
                        className="pr-10"
                        placeholder="6.5"
                        disabled={isPending}
                      />
                      <span
                        className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm text-(--muted)"
                        aria-hidden="true"
                      >
                        %
                      </span>
                    </div>
                    <FieldDescription>Enter a value greater than zero.</FieldDescription>
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                );
              }}
            </form.Field>
            <form.Field name="authority">
              {(field) => {
                const isInvalid = field.state.meta.errors.length > 0;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>
                      Tax authority <span className="text-(--accent)">*</span>
                    </FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={isInvalid}
                      placeholder="State Revenue Department"
                      disabled={isPending}
                    />
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                );
              }}
            </form.Field>
          </FieldGroup>

          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="pill-ghost"
              className="border border-(--rule)"
              onClick={close}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="pill-ghost"
              className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
              disabled={isPending}
            >
              {isPending ? (
                <Spinner className="size-4 text-current" aria-label="Creating tax rate" />
              ) : (
                <Plus size={15} />
              )}
              {isPending ? 'Creating…' : 'Create tax rate'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
