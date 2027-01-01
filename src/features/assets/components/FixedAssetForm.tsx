import { useEffect, useId, useState, type SubmitEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Field, FieldError, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { SheetFooter } from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useAccounts } from '@/src/features/finance/api/accounts';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { useAssetCategories, useSaveAsset, type FixedAsset } from '../api/assets';
import {
  AssetNumberField,
  AssetSelect,
  isUsefulLife,
  readAssetField,
  readAssetSelection,
} from './AssetFields';

const accountFields = [
  { name: 'assetAccountId', label: 'Asset account', type: 'ASSET' },
  {
    name: 'accumulatedDepreciationAccountId',
    label: 'Accumulated depreciation account',
    type: 'ASSET',
  },
  { name: 'depreciationExpenseAccountId', label: 'Depreciation expense account', type: 'EXPENSE' },
] as const;

export const FixedAssetForm = ({
  asset,
  inSheet,
  permissions,
  onSavingChange,
  onSaved,
  onCancel,
}: Readonly<{
  asset?: FixedAsset;
  inSheet?: boolean;
  permissions: readonly string[];
  onSavingChange?: (saving: boolean) => void;
  onSaved: (asset: FixedAsset) => void;
  onCancel: () => void;
}>) => {
  const id = useId();
  const [acquisitionDate, setAcquisitionDate] = useState('');
  const [validation, setValidation] = useState('');
  const save = useSaveAsset();
  useEffect(() => {
    onSavingChange?.(save.isPending);
  }, [onSavingChange, save.isPending]);
  const categories = useAssetCategories();
  const canReadAccounts = permissions.includes('account:read');
  const accounts = useAccounts({}, canReadAccounts);
  const categoryOptions = (categories.data ?? [])
    .filter((category) => category.isActive || category.id === asset?.categoryId)
    .map((category) => ({ value: category.id, label: `${category.code} · ${category.name}` }));
  if (asset?.categoryId && !categoryOptions.some((option) => option.value === asset.categoryId)) {
    categoryOptions.push({ value: asset.categoryId, label: 'Current category' });
  }

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) return;
    const form = new FormData(event.currentTarget);
    const details = {
      name: readAssetField(form, 'name'),
      description: readAssetField(form, 'description'),
      categoryId: readAssetSelection(form, 'categoryId'),
      location: readAssetField(form, 'location'),
      serialNumber: readAssetField(form, 'serialNumber'),
      assetAccountId: readAssetSelection(form, 'assetAccountId'),
      accumulatedDepreciationAccountId: readAssetSelection(
        form,
        'accumulatedDepreciationAccountId',
      ),
      depreciationExpenseAccountId: readAssetSelection(form, 'depreciationExpenseAccountId'),
    };
    if (!details.name) {
      setValidation('Enter an asset name.');
      return;
    }
    if (asset) {
      setValidation('');
      save.mutate({ id: asset.id, body: details }, { onSuccess: onSaved });
      return;
    }
    const cost = readAssetField(form, 'acquisitionCost');
    const acquisitionCost = Number(cost);
    const salvageValue = Number(readAssetField(form, 'salvageValue'));
    const usefulLifeMonths = Number(readAssetField(form, 'usefulLifeMonths'));
    if (
      !acquisitionDate ||
      !cost ||
      !Number.isFinite(acquisitionCost) ||
      acquisitionCost < 0 ||
      !Number.isFinite(salvageValue) ||
      salvageValue < 0 ||
      salvageValue > acquisitionCost ||
      !isUsefulLife(usefulLifeMonths)
    ) {
      setValidation(
        'Enter an acquisition date, a non-negative cost, salvage value at or below cost, and a positive useful life in whole months.',
      );
      return;
    }
    setValidation('');
    save.mutate(
      {
        body: {
          ...details,
          acquisitionDate,
          acquisitionCost,
          salvageValue,
          usefulLifeMonths,
          depreciationMethod: 'STRAIGHT_LINE',
        },
      },
      { onSuccess: onSaved },
    );
  };

  let submitLabel = asset ? 'Save changes' : 'Create asset';
  if (save.isPending) submitLabel = 'Saving asset…';
  const actions = (
    <>
      <Button type="button" variant="outline" disabled={save.isPending} onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
        {save.isPending && <Spinner aria-hidden="true" />}
        {submitLabel}
      </Button>
    </>
  );

  return (
    <form className={inSheet ? 'flex min-h-0 flex-1 flex-col' : 'grid gap-4'} onSubmit={submit}>
      <div
        className={
          inSheet ? 'grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-5' : 'grid gap-4'
        }
      >
        <Card className="gap-4 p-5">
          <h2 className="font-display text-xl">Asset details</h2>
          <FieldSet className="grid gap-4 sm:grid-cols-2" disabled={save.isPending}>
            <Field>
              <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
              <Input
                id={`${id}-name`}
                name="name"
                defaultValue={asset?.name}
                maxLength={200}
                required
              />
            </Field>
            <AssetSelect
              label="Category"
              name="categoryId"
              defaultValue={asset?.categoryId ?? 'none'}
              emptyLabel={asset?.categoryId ? undefined : 'No category'}
              options={categoryOptions}
              disabled={save.isPending || !categories.data}
            />
            <Field>
              <FieldLabel htmlFor={`${id}-location`}>Location</FieldLabel>
              <Input
                id={`${id}-location`}
                name="location"
                defaultValue={asset?.location ?? ''}
                maxLength={200}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-serial`}>Serial number</FieldLabel>
              <Input
                id={`${id}-serial`}
                name="serialNumber"
                defaultValue={asset?.serialNumber ?? ''}
                maxLength={100}
              />
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor={`${id}-description`}>Description</FieldLabel>
              <Textarea
                id={`${id}-description`}
                name="description"
                defaultValue={asset?.description ?? ''}
                maxLength={1000}
              />
            </Field>
          </FieldSet>
          {categories.isError && (
            <FieldError>
              {getApiErrorMessage(categories.error, 'Asset categories could not be loaded.')}
            </FieldError>
          )}
        </Card>
        {!asset && (
          <Card className="gap-4 p-5">
            <h2 className="font-display text-xl">Acquisition and depreciation</h2>
            <FieldSet className="grid gap-4 sm:grid-cols-2" disabled={save.isPending}>
              <Field>
                <FieldLabel htmlFor={`${id}-date`}>Acquisition date</FieldLabel>
                <DatePicker
                  id={`${id}-date`}
                  value={acquisitionDate}
                  onChange={setAcquisitionDate}
                  disabled={save.isPending}
                />
              </Field>
              <AssetNumberField label="Acquisition cost" name="acquisitionCost" required />
              <AssetNumberField label="Salvage value" name="salvageValue" initialValue={0} />
              <AssetNumberField
                label="Useful life (months)"
                name="usefulLifeMonths"
                integer
                required
              />
            </FieldSet>
            <p className="text-sm text-(--muted)">Depreciation method: Straight line</p>
          </Card>
        )}
        {canReadAccounts && (
          <Card className="gap-4 p-5">
            <h2 className="font-display text-xl">GL accounts</h2>
            {accounts.isPending && <p role="status">Loading GL accounts…</p>}
            {accounts.isError && (
              <FieldError>
                {getApiErrorMessage(accounts.error, 'GL accounts could not be loaded.')}
              </FieldError>
            )}
            <FieldSet className="grid gap-4 sm:grid-cols-2" disabled={save.isPending}>
              {accountFields.map(({ name, label, type }) => {
                const current = asset?.[name];
                const options = (accounts.data ?? [])
                  .filter(
                    (account) =>
                      (account.type === type && account.isActive) || account.id === current,
                  )
                  .map((account) => ({
                    value: account.id,
                    label: `${account.code} · ${account.name}`,
                  }));
                if (current && !options.some((option) => option.value === current)) {
                  options.push({ value: current, label: 'Current account' });
                }
                return (
                  <AssetSelect
                    key={name}
                    name={name}
                    label={label}
                    options={options}
                    defaultValue={current || 'none'}
                    emptyLabel={current ? undefined : 'No account'}
                    disabled={save.isPending || !accounts.data}
                  />
                );
              })}
            </FieldSet>
          </Card>
        )}
        {validation && <FieldError>{validation}</FieldError>}
        {save.isError && (
          <FieldError>{getApiErrorMessage(save.error, 'The asset could not be saved.')}</FieldError>
        )}
      </div>
      {inSheet ? (
        <SheetFooter className="shrink-0">{actions}</SheetFooter>
      ) : (
        <div className="flex justify-end gap-2">{actions}</div>
      )}
    </form>
  );
};
