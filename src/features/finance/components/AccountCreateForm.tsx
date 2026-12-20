import { useForm } from '@tanstack/react-form';
import { useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useAccounts, useCreateAccount } from '@/src/features/finance/api/accounts';
import { accountTypes, type AccountType } from '@/src/features/finance/types/accounts';
import { getApiErrorMessage, toastApiError } from '@/src/lib/api-error';

const accountSchema = z.object({
  code: z.string().trim().min(1, 'Account code is required'),
  name: z.string().trim().min(1, 'Account name is required'),
  type: z.enum(accountTypes),
  parentId: z.uuid().nullable(),
  description: z.string().trim(),
});

type AccountFormValues = z.infer<typeof accountSchema>;

const defaultValues: AccountFormValues = {
  code: '',
  name: '',
  type: 'ASSET',
  parentId: null,
  description: '',
};

const isAccountType = (value: string): value is AccountType =>
  accountTypes.some((type) => type === value);

export function AccountCreateForm() {
  const navigate = useNavigate();
  const createMutation = useCreateAccount();
  const accountsQuery = useAccounts({ activeOnly: true });
  const isPending = createMutation.isPending;
  const accounts = accountsQuery.data ?? [];

  const form = useForm({
    defaultValues,
    validators: { onSubmit: accountSchema },
    onSubmit: ({ value }) => {
      if (isPending) return;
      createMutation.mutate(
        {
          code: value.code.trim(),
          name: value.name.trim(),
          type: value.type,
          parentId: value.parentId,
          description: value.description.trim() || undefined,
        },
        {
          onSuccess: (created) => {
            toast.success('Account created', {
              description: `${created.code} · ${created.name} is ready to use.`,
            });
            void navigate({
              to: '/finance/accounts/$accountId',
              params: { accountId: created.id },
            });
          },
          onError: (error) =>
            toastApiError(
              error,
              'The account could not be created. Check your connection and try again.',
              {
                403: 'You do not have permission to create accounts. Ask an administrator for account:create access.',
              },
            ),
        },
      );
    },
  });

  return (
    <div className="w-full">
      <header className="mb-6">
        <h1 className="font-display text-[clamp(34px,4vw,48px)] leading-tight font-light tracking-[-.035em]">
          Create an account
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-(--ink-soft)">
          Add an account to this organization’s chart of accounts.
        </p>
      </header>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
        className="grid w-full gap-5"
      >
        <Card>
          <CardHeader>
            <CardTitle>Account details</CardTitle>
            <CardDescription>
              Account codes are unique within the organization. Account type and parent cannot be
              changed after creation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="grid gap-5 sm:grid-cols-2">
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
                        placeholder="2160"
                        disabled={isPending}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  );
                }}
              </form.Field>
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
                        placeholder="Purchase Order Encumbrances"
                        disabled={isPending}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  );
                }}
              </form.Field>
              <form.Field name="type">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>
                      Account type <span className="text-(--accent)">*</span>
                    </FieldLabel>
                    <Select
                      value={field.state.value}
                      onValueChange={(value) => {
                        if (!isAccountType(value)) return;
                        field.handleChange(value);
                        form.setFieldValue('parentId', null);
                      }}
                      disabled={isPending}
                    >
                      <SelectTrigger id={field.name}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {accountTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              </form.Field>
              <form.Subscribe selector={(state) => state.values.type}>
                {(type) => (
                  <form.Field name="parentId">
                    {(field) => {
                      const parents = accounts.filter((account) => account.type === type);
                      return (
                        <Field>
                          <FieldLabel htmlFor={field.name}>Parent account</FieldLabel>
                          <Select
                            value={field.state.value ?? 'NONE'}
                            onValueChange={(value) =>
                              field.handleChange(value === 'NONE' ? null : value)
                            }
                            disabled={isPending}
                          >
                            <SelectTrigger id={field.name}>
                              <SelectValue placeholder="No parent (top-level account)" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="NONE">No parent (top-level account)</SelectItem>
                              {parents.map((account) => (
                                <SelectItem key={account.id} value={account.id}>
                                  {account.code} · {account.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {accountsQuery.isError ? (
                            <FieldDescription role="alert">
                              {getApiErrorMessage(
                                accountsQuery.error,
                                'Parent accounts could not be loaded.',
                                {
                                  403: 'You do not have permission to read parent accounts. You can still create a top-level account.',
                                },
                              )}
                            </FieldDescription>
                          ) : accountsQuery.isPending ? (
                            <FieldDescription>Loading parent accounts…</FieldDescription>
                          ) : (
                            <FieldDescription>
                              Parent accounts must have the same account type.
                            </FieldDescription>
                          )}
                        </Field>
                      );
                    }}
                  </form.Field>
                )}
              </form.Subscribe>
              <form.Field name="description">
                {(field) => (
                  <Field className="sm:col-span-2">
                    <FieldLabel htmlFor={field.name}>Description</FieldLabel>
                    <Textarea
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder="Optional notes about this account"
                      disabled={isPending}
                    />
                    <FieldDescription>Leave blank if no description is needed.</FieldDescription>
                  </Field>
                )}
              </form.Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="pill-ghost"
            className="border border-(--rule)"
            onClick={() => {
              void navigate({ to: '/finance/accounts' });
            }}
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
              <Spinner className="size-4 text-current" aria-label="Creating account" />
            ) : null}
            {isPending ? 'Creating…' : 'Create account'}
          </Button>
        </div>
      </form>
    </div>
  );
}
