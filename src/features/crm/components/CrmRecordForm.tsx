import { useState, type SubmitEvent } from 'react';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import {
  leadStatuses,
  recordName,
  type CrmKind,
  type CrmRecord,
  type CrmScope,
  type Lead,
  useCrmCustomers,
  useCrmStages,
  useLeadSources,
  useSaveCrmRecord,
} from '@/src/features/crm/api/crm';
import { toastApiError } from '@/src/lib/api-error';

export type CrmOption = Readonly<{ id: string; name: string }>;

export const CrmSelect = ({
  id,
  label,
  options,
  value,
  onChange,
  emptyLabel,
  disabled,
}: Readonly<{
  id: string;
  label: string;
  options: readonly CrmOption[];
  value: string;
  onChange: (value: string) => void;
  emptyLabel?: string;
  disabled?: boolean;
}>) => (
  <div className="grid min-w-0 gap-1.5">
    <Label htmlFor={id}>{label}</Label>
    <Select
      value={value || (emptyLabel ? 'none' : undefined)}
      onValueChange={(next) => onChange(next === 'none' ? '' : next)}
      disabled={disabled}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder={'Select ' + label.toLowerCase()} />
      </SelectTrigger>
      <SelectContent>
        {emptyLabel && <SelectItem value="none">{emptyLabel}</SelectItem>}
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

export const CrmRecordForm = ({
  scope,
  kind,
  record,
  convert,
  canReadCustomers,
  owners,
  save,
  onCancel,
  onSaved,
}: Readonly<{
  scope: CrmScope;
  kind: CrmKind;
  record?: CrmRecord;
  convert: boolean;
  canReadCustomers: boolean;
  owners: readonly CrmOption[];
  save: ReturnType<typeof useSaveCrmRecord>;
  onCancel: () => void;
  onSaved: (record: CrmRecord) => void;
}>) => {
  const lead = record && 'fullName' in record ? record : undefined;
  const opportunity = record && 'customerId' in record ? record : undefined;
  const isOpportunity = kind === 'opportunities' || convert;
  const selectingCustomer = isOpportunity && !opportunity;
  const customers = useCrmCustomers(scope, selectingCustomer && canReadCustomers);
  const stages = useCrmStages(scope, isOpportunity);
  const sources = useLeadSources(scope, !isOpportunity);
  const activeSources = (sources.data ?? []).filter((source) => source.isActive);
  const currentSourceId = lead?.sourceId ?? '';
  const [sourceId, setSourceId] = useState(currentSourceId);
  const sourceOptions: CrmOption[] = [...activeSources];
  if (currentSourceId && !activeSources.some((source) => source.id === currentSourceId)) {
    const currentSource = sources.data?.find((source) => source.id === currentSourceId);
    const name = currentSource?.name ?? lead?.sourceName ?? 'Current source';
    sourceOptions.unshift({
      id: currentSourceId,
      name: currentSource?.isActive === false ? name + ' (inactive)' : name,
    });
  }
  const sourceChanged = sourceId !== currentSourceId;
  const sourceUnavailable =
    !isOpportunity &&
    sourceChanged &&
    !!sourceId &&
    !activeSources.some((source) => source.id === sourceId);
  const customerOptions = (customers.data ?? []).filter((customer) => customer.isActive);
  const stageOptions = (stages.data ?? []).filter(
    (stage) =>
      stage.id === opportunity?.stageId || (stage.isActive && !stage.isWon && !stage.isLost),
  );
  const [customerId, setCustomerId] = useState('');
  const [stageId, setStageId] = useState(opportunity?.stageId ?? '');
  const [ownerUserId, setOwnerUserId] = useState(record?.ownerUserId ?? '');
  const [status, setStatus] = useState(lead?.status ?? 'NEW');
  const [expectedCloseDate, setExpectedCloseDate] = useState(opportunity?.expectedCloseDate ?? '');
  const [error, setError] = useState('');
  const pending = save.isPending;
  const ownerOptions =
    ownerUserId && !owners.some((owner) => owner.id === ownerUserId)
      ? [{ id: ownerUserId, name: 'Current owner' }, ...owners]
      : owners;
  const canSave =
    !pending &&
    !sourceUnavailable &&
    (!selectingCustomer || customerOptions.some((customer) => customer.id === customerId)) &&
    (!isOpportunity || stageOptions.some((stage) => stage.id === stageId));

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSave) return;
    const form = new FormData(event.currentTarget);
    const field = (name: string) => {
      const value = form.get(name);
      return typeof value === 'string' ? value.trim() : '';
    };
    const name = field('name');
    if (!name) {
      setError('Enter a name.');
      return;
    }
    const common = { ownerUserId: ownerUserId || undefined, notes: field('notes') };
    const amount = Number(field('amount'));
    if (
      isOpportunity &&
      (!field('amount') || !Number.isFinite(amount) || amount < 0 || (convert && amount === 0))
    ) {
      setError(convert ? 'Enter an amount greater than zero.' : 'Enter an amount of zero or more.');
      return;
    }
    const body = isOpportunity
      ? {
          ...common,
          ...(convert ? { opportunityName: name } : { name }),
          customerId: selectingCustomer ? customerId : undefined,
          stageId,
          amount,
          currency: field('currency').toUpperCase() || undefined,
          expectedCloseDate: expectedCloseDate || undefined,
        }
      : {
          ...common,
          fullName: name,
          company: field('company'),
          email: field('email'),
          phone: field('phone'),
          sourceId: sourceChanged && sourceId ? sourceId : undefined,
          clearSource: sourceChanged && !sourceId ? true : undefined,
          status: lead ? status : undefined,
        };
    setError('');
    save.mutate(
      { kind, id: record?.id, convert, body },
      {
        onSuccess: onSaved,
        onError: (cause) => toastApiError(cause, 'Could not save this CRM record.'),
      },
    );
  };

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <div className="grid gap-1.5">
        <Label htmlFor="crm-name">{isOpportunity ? 'Opportunity name' : 'Full name'}</Label>
        <Input
          id="crm-name"
          name="name"
          defaultValue={record ? recordName(record) : ''}
          required
          disabled={pending}
        />
      </div>
      {isOpportunity ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {selectingCustomer && (
            <CrmSelect
              id="crm-customer"
              label="Customer"
              options={customerOptions}
              value={customerId}
              onChange={setCustomerId}
              disabled={pending || !customerOptions.length}
            />
          )}
          <CrmSelect
            id="crm-stage"
            label="Pipeline stage"
            options={stageOptions}
            value={stageId}
            onChange={setStageId}
            disabled={pending || !stageOptions.length}
          />
          {selectingCustomer && !canReadCustomers && (
            <p className="text-sm sm:col-span-2">
              Customer selection requires Accounts Receivable read access.
            </p>
          )}
          {selectingCustomer && customers.isSuccess && !customerOptions.length && (
            <p className="text-sm sm:col-span-2">An active customer is required.</p>
          )}
          {stages.isSuccess && !stageOptions.length && (
            <p className="text-sm sm:col-span-2">An active pipeline stage is required.</p>
          )}
          {(customers.isError || stages.isError) && (
            <div className="flex items-center gap-2 text-sm sm:col-span-2" role="alert">
              Could not load customer or pipeline options.
              <Button
                type="button"
                variant="pill-ghost"
                onClick={() => {
                  if (customers.isError) void customers.refetch();
                  if (stages.isError) void stages.refetch();
                }}
              >
                Retry
              </Button>
            </div>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="crm-amount">Estimated value</Label>
            <Input
              id="crm-amount"
              name="amount"
              type="number"
              min={convert ? '0.01' : '0'}
              step="0.01"
              defaultValue={opportunity?.amount}
              required
              disabled={pending}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="crm-currency">Currency code</Label>
            <Input
              id="crm-currency"
              name="currency"
              defaultValue={opportunity?.currency}
              placeholder="Organization default"
              pattern="[A-Za-z]{3}"
              maxLength={3}
              disabled={pending}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="crm-close-date">Expected close date</Label>
            <DatePicker
              id="crm-close-date"
              value={expectedCloseDate}
              onChange={setExpectedCloseDate}
              clearable={!opportunity?.expectedCloseDate}
              disabled={pending}
            />
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ['company', 'Company', 'text'],
              ['email', 'Email', 'email'],
              ['phone', 'Phone', 'tel'],
            ] as const
          ).map(([field, label, type]) => (
            <div key={field} className="grid gap-1.5">
              <Label htmlFor={'crm-' + field}>{label}</Label>
              <Input
                id={'crm-' + field}
                name={field}
                type={type}
                defaultValue={lead?.[field] ?? ''}
                disabled={pending}
              />
            </div>
          ))}
          <div className="grid content-start gap-1.5">
            <CrmSelect
              id="crm-source"
              label="Lead source"
              options={sourceOptions}
              value={sourceId}
              onChange={setSourceId}
              emptyLabel="No lead source"
              disabled={pending || (!currentSourceId && !sources.isSuccess)}
            />
            {sources.isPending && (
              <p role="status" className="flex items-center gap-2 text-sm text-(--muted)">
                <Spinner className="size-4" /> Loading lead sources…
              </p>
            )}
            {sources.isError && (
              <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
                Could not load lead sources.
                <Button
                  type="button"
                  size="sm"
                  variant="pill-ghost"
                  onClick={() => void sources.refetch()}
                >
                  Retry
                </Button>
              </div>
            )}
            {sources.isSuccess && !activeSources.length && (
              <p className="text-sm text-(--muted)">No active lead sources.</p>
            )}
            {sourceUnavailable && (
              <p role="alert" className="text-sm text-(--accent-deep)">
                Choose an active lead source or clear the field.
              </p>
            )}
          </div>
          {lead && (
            <CrmSelect
              id="crm-status"
              label="Qualification status"
              options={leadStatuses
                .filter((value) => value !== 'CONVERTED')
                .map((value) => ({ id: value, name: value.toLowerCase() }))}
              value={status}
              onChange={(value) => setStatus(value as Lead['status'])}
              disabled={pending}
            />
          )}
        </div>
      )}
      {ownerOptions.length > 0 && (
        <CrmSelect
          id="crm-owner"
          label="Owner"
          options={ownerOptions}
          value={ownerUserId}
          onChange={setOwnerUserId}
          emptyLabel={record?.ownerUserId ? undefined : 'Use default owner'}
          disabled={pending}
        />
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="crm-notes">Notes</Label>
        <Textarea
          id="crm-notes"
          name="notes"
          defaultValue={record?.notes ?? ''}
          disabled={pending}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-(--accent-deep)">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="pill-ghost" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={!canSave}>
          {pending && <Spinner className="size-4" />}
          {convert
            ? 'Convert lead'
            : record
              ? 'Save changes'
              : isOpportunity
                ? 'Create opportunity'
                : 'Create lead'}
        </Button>
      </div>
    </form>
  );
};
