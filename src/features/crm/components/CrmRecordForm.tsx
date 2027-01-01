import { EmptyMessage } from '@/components/ui/empty';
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
  useCrmPipelines,
  useLeadSources,
  useSaveCrmRecord,
} from '@/src/features/crm/api/crm';
import { CustomerDialog } from '@/src/features/crm/components/CustomerDialog';
import { useCurrencies } from '@/src/features/finance/api/currencies';
import { useOrganizationSettings } from '@/src/features/organization/api/settings';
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
      value={value || (emptyLabel ? 'none' : '')}
      onValueChange={(next) => {
        if (next) onChange(next === 'none' ? '' : next);
      }}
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
  canCreateCustomers,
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
  canCreateCustomers: boolean;
  owners: readonly CrmOption[];
  save: ReturnType<typeof useSaveCrmRecord>;
  onCancel: () => void;
  onSaved: (record: CrmRecord) => void;
}>) => {
  const lead = record && 'fullName' in record ? record : undefined;
  const opportunity = record && 'customerId' in record ? record : undefined;
  const [estimatedValue, setEstimatedValue] = useState(
    opportunity ? String(opportunity.amount) : '',
  );
  const isOpportunity = kind === 'opportunities' || convert;
  const selectingCustomer = isOpportunity && !opportunity;
  const customers = useCrmCustomers(scope, selectingCustomer && canReadCustomers);
  const [addingCustomer, setAddingCustomer] = useState(false);
  const pipelines = useCrmPipelines(scope, isOpportunity);
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>();
  const activePipelines = (pipelines.data ?? []).filter(({ isActive }) => isActive);
  const pipelineId =
    opportunity?.pipelineId ??
    (
      activePipelines.find(({ id }) => id === selectedPipelineId) ??
      activePipelines.find(({ isDefault }) => isDefault) ??
      activePipelines[0]
    )?.id;
  const stages = useCrmStages(scope, isOpportunity && Boolean(pipelineId), pipelineId);
  const { organization, settings, canRead, canReadCurrencies } = useOrganizationSettings(
    isOpportunity && !opportunity,
  );
  const currencies = useCurrencies(isOpportunity && canReadCurrencies);
  const [selectedCurrency, setSelectedCurrency] = useState<string>();
  const defaultCurrency = opportunity?.currency ?? organization?.baseCurrency ?? '';
  const currency = selectedCurrency || defaultCurrency;
  const currencyOptions = (currencies.data ?? []).map(({ code, name }) => ({
    id: code,
    name: `${code} · ${name}`,
  }));
  if (defaultCurrency && !currencyOptions.some(({ id }) => id === defaultCurrency)) {
    currencyOptions.unshift({ id: defaultCurrency, name: defaultCurrency });
  }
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
      stage.id === opportunity?.stageId ||
      (activePipelines.some(({ id }) => id === pipelineId) &&
        stage.isActive &&
        !stage.isWon &&
        !stage.isLost),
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
    const amount = Number(estimatedValue);
    if (
      isOpportunity &&
      (!/^\d*\.?\d{0,2}$/.test(estimatedValue) ||
        !estimatedValue ||
        !Number.isFinite(amount) ||
        (convert && amount === 0))
    ) {
      setError(convert ? 'Enter an amount greater than zero.' : 'Enter an amount of zero or more.');
      return;
    }
    const body = isOpportunity
      ? {
          ...common,
          ...(convert ? { opportunityName: name } : { name }),
          customerId: selectingCustomer ? customerId : undefined,
          pipelineId: selectingCustomer ? pipelineId : undefined,
          stageId,
          amount,
          currency: currency || undefined,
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
    <>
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
          <div className="grid items-start gap-4 sm:grid-cols-2">
            {selectingCustomer && (
              <div className="grid content-start gap-1.5">
                <CrmSelect
                  id="crm-customer"
                  label="Customer"
                  options={customerOptions}
                  value={customerId}
                  onChange={setCustomerId}
                  disabled={pending || !customerOptions.length}
                />
                {canReadCustomers && canCreateCustomers && (
                  <Button
                    type="button"
                    size="sm"
                    variant="pill-ghost"
                    className="justify-self-start"
                    disabled={pending}
                    onClick={() => setAddingCustomer(true)}
                  >
                    Add customer
                  </Button>
                )}
              </div>
            )}
            {selectingCustomer && (
              <CrmSelect
                id="crm-pipeline"
                label="Sales pipeline"
                value={pipelineId ?? ''}
                options={activePipelines}
                onChange={(id) => {
                  setSelectedPipelineId(id);
                  setStageId('');
                }}
                disabled={pending || !activePipelines.length}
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
            {(customers.isError || stages.isError || pipelines.isError) && (
              <div className="flex items-center gap-2 text-sm sm:col-span-2" role="alert">
                Could not load customer or pipeline options.
                <Button
                  type="button"
                  variant="pill-ghost"
                  onClick={() => {
                    if (customers.isError) void customers.refetch();
                    if (stages.isError) void stages.refetch();
                    if (pipelines.isError) void pipelines.refetch();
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
                type="text"
                inputMode="decimal"
                value={estimatedValue}
                onChange={(event) => {
                  const value = event.target.value;
                  if (/^\d*\.?\d{0,2}$/.test(value)) setEstimatedValue(value);
                }}
                required
                disabled={pending}
              />
            </div>
            <div className="grid content-start gap-1.5">
              <CrmSelect
                id="crm-currency"
                label="Currency"
                options={currencyOptions}
                value={currency}
                onChange={setSelectedCurrency}
                emptyLabel={defaultCurrency ? undefined : 'Organization default'}
                disabled={pending || !canReadCurrencies || !currencies.data?.length}
              />
              {canReadCurrencies && currencies.isPending && (
                <p role="status" className="flex items-center gap-2 text-sm text-(--muted)">
                  <Spinner className="size-4" /> Loading currencies…
                </p>
              )}
              {currencies.isError && (
                <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
                  Could not load currencies.
                  <Button
                    type="button"
                    size="sm"
                    variant="pill-ghost"
                    onClick={() => void currencies.refetch()}
                  >
                    Retry
                  </Button>
                </div>
              )}
              {!opportunity && canRead && settings.isError && !selectedCurrency && (
                <p className="text-sm text-(--muted)">
                  The organization currency will be applied on save.
                </p>
              )}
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
                <EmptyMessage className="items-start p-0 text-left">
                  No active lead sources.
                </EmptyMessage>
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
      {addingCustomer && canReadCustomers && canCreateCustomers && (
        <CustomerDialog
          scope={scope}
          selection={{
            mode: 'create',
            defaults: lead && {
              name: lead.company || lead.fullName,
              contactName: lead.fullName,
              contactEmail: lead.email ?? undefined,
              contactPhone: lead.phone ?? undefined,
            },
          }}
          onSaved={(customer) => setCustomerId(customer.id)}
          onClose={() => setAddingCustomer(false)}
        />
      )}
    </>
  );
};
