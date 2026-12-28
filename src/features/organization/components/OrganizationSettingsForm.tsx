import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useCurrencies } from '@/src/features/finance/api/currencies';
import { useTaxGroups } from '@/src/features/finance/api/taxGroups';
import { getApiErrorMessage, toastApiError } from '@/src/lib/api-error';
import { useUpdateSettings } from '../api/settings';
import type { OrganizationSettings, SettingsChanges } from '../types/settings';

type Props = Readonly<{
  settings: OrganizationSettings;
  session: number;
  canWrite: boolean;
  canReadCurrencies: boolean;
  canReadTaxGroups: boolean;
}>;

const costing = { FIFO: 'First in, first out (FIFO)', WEIGHTED_AVERAGE: 'Weighted average' };
const zones = Array.from(new Set(['UTC', ...Intl.supportedValuesOf('timeZone')]));
const nameFields = { name: 'Organization name', legalName: 'Legal name', tradeName: 'Trade name' };
const labelClass = 'grid min-w-0 gap-1.5 text-sm font-medium';
const NO_DEFAULT_TAX_GROUP = 'none';

function valuesFor(settings: OrganizationSettings) {
  return {
    name: settings.name,
    legalName: settings.legalName,
    tradeName: settings.tradeName,
    description: settings.description ?? '',
    logoUrl: settings.logoUrl ?? '',
    timezone: settings.timezone,
    fiscalYearStart: settings.fiscalYearStart,
    baseCurrency: settings.baseCurrency,
    defaultTaxGroupId: settings.defaultTaxGroupId ?? null,
    inventoryCostingMethod: settings.inventoryCostingMethod,
    inventoryGlPostingEnabled: settings.inventoryGlPostingEnabled,
  };
}

function validZone(value: string) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value.trim() });
    return true;
  } catch {
    return 'Enter a valid time zone such as Asia/Manila.';
  }
}

export function OrganizationSettingsForm({
  settings,
  session,
  canWrite,
  canReadCurrencies,
  canReadTaxGroups,
}: Props) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, dirtyFields, isDirty },
  } = useForm({ defaultValues: valuesFor(settings) });
  const mutation = useUpdateSettings(settings.id, session);
  const [review, setReview] = useState<SettingsChanges | null>(null);
  const currencies = useCurrencies(canReadCurrencies);
  const options = canReadCurrencies ? (currencies.data ?? []) : [];
  const supportsDefaultTaxGroup = settings.defaultTaxGroupId !== undefined;
  const taxGroups = useTaxGroups(
    { activeOnly: false },
    supportsDefaultTaxGroup && canReadTaxGroups,
  );
  const taxGroupOptions = canReadTaxGroups ? (taxGroups.data ?? []) : [];
  const savedTaxGroup = taxGroupOptions.find((group) => group.id === settings.defaultTaxGroupId);
  const taxGroupLabel = (id: string | null | undefined) => {
    if (!id) return 'No default';
    const group = taxGroupOptions.find((option) => option.id === id);
    if (group) return `${group.code} · ${group.name}${group.isActive ? '' : ' (inactive)'}`;
    return 'Configured tax group';
  };
  const disabled = !canWrite || mutation.isPending;

  function save(changes: SettingsChanges) {
    if (disabled) return;
    mutation.mutate(changes, {
      onSuccess: (saved) => {
        reset(valuesFor(saved));
        setReview(null);
        toast.success('Organization settings saved');
      },
      onError: (error) => {
        setReview(null);
        toastApiError(error, 'Could not save settings. Your changes are still here.', {
          403: 'You need organization:write access to save these settings.',
        });
      },
    });
  }

  const submit = handleSubmit((values) => {
    if (disabled || !isDirty) return;
    const changes: SettingsChanges = Object.fromEntries(
      Object.entries(values)
        .filter(([key]) => dirtyFields[key as keyof typeof values])
        .map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value]),
    );
    if (
      changes.baseCurrency !== undefined ||
      changes.defaultTaxGroupId !== undefined ||
      changes.inventoryCostingMethod !== undefined ||
      changes.inventoryGlPostingEnabled !== undefined
    ) {
      setReview(changes);
    } else save(changes);
  });

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-2xl break-words">{settings.name}</h2>
          <p className="mt-1 text-sm text-(--muted)">
            {settings.orgSlug} · {settings.status.toLowerCase()}
          </p>
        </div>
        {canWrite && (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="pill-ghost"
              disabled={disabled || !isDirty}
              onClick={() => reset(valuesFor(settings))}
            >
              Discard changes
            </Button>
            <Button
              type="submit"
              variant="pill-ghost"
              className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
              disabled={disabled || !isDirty}
            >
              {mutation.isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        )}
      </div>
      <fieldset disabled={disabled} className="grid min-w-0 items-start gap-5 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Organization profile</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            {(Object.keys(nameFields) as (keyof typeof nameFields)[]).map((key) => (
              <label className={labelClass} key={key}>
                {nameFields[key]}
                <Input
                  aria-invalid={!!errors[key]}
                  {...register(key, {
                    validate: (value) => !!value.trim() || `${nameFields[key]} is required.`,
                  })}
                />
                {errors[key] && (
                  <span role="alert" className="text-destructive text-xs">
                    {errors[key].message}
                  </span>
                )}
              </label>
            ))}
            <label className={labelClass}>
              Description
              <Textarea
                rows={3}
                className="border-(--rule) bg-(--card)"
                {...register('description')}
              />
            </label>
            <label className={labelClass}>
              Logo URL
              <Input type="url" placeholder="https://" {...register('logoUrl')} />
            </label>
            <dl className="grid gap-1 border-t border-(--rule) pt-4 text-xs text-(--muted)">
              <dt>Organization ID</dt>
              <dd className="font-mono break-all">{settings.id}</dd>
              <dt className="mt-2">Created</dt>
              <dd>{settings.createdAt.replace('T', ' ')}</dd>
            </dl>
          </CardContent>
        </Card>
        <div className="grid min-w-0 gap-5">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Financial defaults</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className={labelClass}>
                <label htmlFor="org-currency">Base currency</label>
                <Controller
                  name="baseCurrency"
                  control={control}
                  rules={{
                    pattern: {
                      value: /^[A-Z]{3}$/,
                      message: 'Enter a three-letter currency code.',
                    },
                  }}
                  render={({ field }) =>
                    options.length || currencies.isLoading || !canWrite ? (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={disabled || currencies.isLoading}
                      >
                        <SelectTrigger id="org-currency" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {!options.some((c) => c.code === settings.baseCurrency) && (
                            <SelectItem value={settings.baseCurrency}>
                              {settings.baseCurrency}
                            </SelectItem>
                          )}
                          {options.map((c) => (
                            <SelectItem value={c.code} key={c.code}>
                              {c.code} · {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        {...field}
                        id="org-currency"
                        maxLength={3}
                        aria-invalid={!!errors.baseCurrency}
                        onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                      />
                    )
                  }
                />
                {currencies.isError && canReadCurrencies && (
                  <span className="text-xs text-(--muted)">
                    Currency list unavailable. Enter the three-letter code.
                  </span>
                )}
                {errors.baseCurrency && (
                  <span role="alert" className="text-destructive text-xs">
                    {errors.baseCurrency.message}
                  </span>
                )}
              </div>
              {supportsDefaultTaxGroup && (
                <div className={labelClass}>
                  <Label htmlFor="org-default-tax-group">Default vendor bill tax group</Label>
                  <Controller
                    name="defaultTaxGroupId"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value ?? NO_DEFAULT_TAX_GROUP}
                        onValueChange={(value) => {
                          mutation.reset();
                          field.onChange(value === NO_DEFAULT_TAX_GROUP ? null : value);
                        }}
                        disabled={disabled || !canReadTaxGroups || !taxGroups.isSuccess}
                      >
                        <SelectTrigger
                          id="org-default-tax-group"
                          className="w-full"
                          aria-describedby="org-default-tax-group-help"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NO_DEFAULT_TAX_GROUP}>No default</SelectItem>
                          {settings.defaultTaxGroupId && !savedTaxGroup?.isActive && (
                            <SelectItem value={settings.defaultTaxGroupId} disabled>
                              {taxGroupLabel(settings.defaultTaxGroupId)}
                            </SelectItem>
                          )}
                          {taxGroupOptions
                            .filter((group) => group.isActive)
                            .map((group) => (
                              <SelectItem key={group.id} value={group.id}>
                                {group.code} · {group.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <p id="org-default-tax-group-help" className="text-xs font-normal text-(--muted)">
                    Applies to new vendor bill lines without another tax selection. Existing bills
                    keep their saved tax.
                  </p>
                  {savedTaxGroup?.isActive === false && (
                    <p className="text-xs text-(--muted)">
                      The saved group is inactive and no longer applies. Choose an active group or
                      clear the default.
                    </p>
                  )}
                  {!canReadTaxGroups && (
                    <p className="text-xs text-(--muted)">
                      Tax group access is required to change the default.
                    </p>
                  )}
                  {canReadTaxGroups && taxGroups.isPending && (
                    <p role="status" className="text-xs text-(--muted)">
                      Loading tax groups…
                    </p>
                  )}
                  {canReadTaxGroups && taxGroups.isError && (
                    <div role="alert" className="text-destructive flex items-center gap-2 text-xs">
                      <span>Tax groups could not be loaded.</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => void taxGroups.refetch()}
                      >
                        Retry
                      </Button>
                    </div>
                  )}
                  {dirtyFields.defaultTaxGroupId && mutation.isError && (
                    <p role="alert" className="text-destructive text-xs">
                      {getApiErrorMessage(mutation.error, 'Could not save the default tax group.')}
                    </p>
                  )}
                </div>
              )}
              <div className={labelClass}>
                <label htmlFor="org-fiscal-start">Fiscal year start</label>
                <Controller
                  name="fiscalYearStart"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      id="org-fiscal-start"
                      value={field.value.slice(0, 10)}
                      disabled={disabled}
                      onChange={(date) => field.onChange(date + field.value.slice(10))}
                    />
                  )}
                />
              </div>
              <div className={labelClass}>
                <label htmlFor="org-zone">Time zone</label>
                <Input
                  id="org-zone"
                  list="org-timezones"
                  required
                  aria-invalid={!!errors.timezone}
                  {...register('timezone', { validate: validZone })}
                />
                <datalist id="org-timezones">
                  {zones.map((zone) => (
                    <option key={zone} value={zone} />
                  ))}
                </datalist>
                {errors.timezone && (
                  <span role="alert" className="text-destructive text-xs">
                    {errors.timezone.message}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Inventory accounting</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className={labelClass}>
                <label htmlFor="org-costing">Costing method</label>
                <Controller
                  name="inventoryCostingMethod"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange} disabled={disabled}>
                      <SelectTrigger id="org-costing" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="FIFO">{costing.FIFO}</SelectItem>
                        <SelectItem value="WEIGHTED_AVERAGE">{costing.WEIGHTED_AVERAGE}</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-(--rule) pt-4">
                <label htmlFor="org-posting" className="text-sm font-medium">
                  Post inventory movements to the general ledger
                </label>
                <Controller
                  name="inventoryGlPostingEnabled"
                  control={control}
                  render={({ field }) => (
                    <Switch
                      id="org-posting"
                      disabled={disabled}
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </fieldset>
      <Dialog
        open={!!review}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) setReview(null);
        }}
      >
        <DialogContent showCloseButton={!mutation.isPending}>
          <DialogTitle className="font-display text-2xl">Review accounting changes</DialogTitle>
          <DialogDescription>
            These defaults apply across {settings.name}. Saving also applies your other edits.
          </DialogDescription>
          <ul className="grid gap-2 text-sm">
            {review?.baseCurrency && (
              <li>
                Base currency · {settings.baseCurrency} → {review.baseCurrency}
              </li>
            )}
            {review?.defaultTaxGroupId !== undefined && (
              <li>
                Vendor bill tax group · {taxGroupLabel(settings.defaultTaxGroupId)} →{' '}
                {taxGroupLabel(review.defaultTaxGroupId)}
              </li>
            )}
            {review?.inventoryCostingMethod && (
              <li>
                Costing · {costing[settings.inventoryCostingMethod]} →{' '}
                {costing[review.inventoryCostingMethod]}
              </li>
            )}
            {review?.inventoryGlPostingEnabled !== undefined && (
              <li>
                Ledger posting · {settings.inventoryGlPostingEnabled ? 'On' : 'Off'} →{' '}
                {review.inventoryGlPostingEnabled ? 'On' : 'Off'}
              </li>
            )}
          </ul>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="pill-ghost"
              disabled={disabled}
              onClick={() => setReview(null)}
            >
              Keep editing
            </Button>
            <Button type="button" disabled={disabled} onClick={() => review && save(review)}>
              {mutation.isPending ? 'Saving…' : 'Confirm changes'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </form>
  );
}
