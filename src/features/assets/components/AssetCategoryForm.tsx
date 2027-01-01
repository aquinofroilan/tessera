import { useId, useState, type SubmitEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, FieldError, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { useSaveAssetCategory, type AssetCategory } from '../api/assets';
import { AssetNumberField, AssetSelect, isUsefulLife, readAssetField } from './AssetFields';

export const AssetCategoryForm = ({
  category,
  onSaved,
  onCancel,
}: Readonly<{
  category?: AssetCategory;
  onSaved: (category: AssetCategory) => void;
  onCancel: () => void;
}>) => {
  const id = useId();
  const [validation, setValidation] = useState('');
  const save = useSaveAssetCategory();
  let submitLabel = category ? 'Save changes' : 'Create category';
  if (save.isPending) submitLabel = 'Saving category…';
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) return;
    const form = new FormData(event.currentTarget);
    const code = readAssetField(form, 'code');
    const name = readAssetField(form, 'name');
    const life = readAssetField(form, 'defaultUsefulLifeMonths');
    const defaultUsefulLifeMonths = life ? Number(life) : undefined;
    const defaultSalvageValue = Number(readAssetField(form, 'defaultSalvageValue'));
    if ((!category && !code) || !name) {
      setValidation('Enter a category name and code.');
      return;
    }
    if (
      (defaultUsefulLifeMonths !== undefined && !isUsefulLife(defaultUsefulLifeMonths)) ||
      !Number.isFinite(defaultSalvageValue) ||
      defaultSalvageValue < 0
    ) {
      setValidation(
        'Enter a positive useful life in whole months and a non-negative salvage value.',
      );
      return;
    }
    const body = {
      name,
      description: readAssetField(form, 'description'),
      defaultUsefulLifeMonths,
      defaultSalvageValue,
      defaultDepreciationMethod: 'STRAIGHT_LINE' as const,
    };
    setValidation('');
    if (category) {
      save.mutate(
        {
          id: category.id,
          body: { ...body, isActive: readAssetField(form, 'status') === 'active' },
        },
        { onSuccess: onSaved },
      );
    } else {
      save.mutate({ body: { ...body, code } }, { onSuccess: onSaved });
    }
  };

  const fields = (
    <FieldSet className="grid gap-4 sm:grid-cols-2" disabled={save.isPending}>
      <Field>
        <FieldLabel htmlFor={`${id}-code`}>Code</FieldLabel>
        <Input
          id={`${id}-code`}
          name="code"
          defaultValue={category?.code}
          readOnly={Boolean(category)}
          maxLength={32}
          required
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
        <Input
          id={`${id}-name`}
          name="name"
          defaultValue={category?.name}
          maxLength={120}
          required
        />
      </Field>
      <Field className="sm:col-span-2">
        <FieldLabel htmlFor={`${id}-description`}>Description</FieldLabel>
        <Textarea
          id={`${id}-description`}
          name="description"
          defaultValue={category?.description ?? ''}
          maxLength={500}
        />
      </Field>
      <AssetNumberField
        label="Default useful life (months)"
        name="defaultUsefulLifeMonths"
        integer
        initialValue={category?.defaultUsefulLifeMonths}
        required={category?.defaultUsefulLifeMonths != null}
      />
      <AssetNumberField
        label="Default salvage value"
        name="defaultSalvageValue"
        initialValue={category?.defaultSalvageValue ?? 0}
      />
      {category && (
        <AssetSelect
          label="Status"
          name="status"
          defaultValue={category.isActive ? 'active' : 'inactive'}
          disabled={save.isPending}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
          ]}
        />
      )}
    </FieldSet>
  );

  return (
    <form className="grid gap-4" onSubmit={submit}>
      {category ? <Card className="p-5">{fields}</Card> : fields}
      {validation && <FieldError>{validation}</FieldError>}
      {save.isError && (
        <FieldError>
          {getApiErrorMessage(save.error, 'The asset category could not be saved.')}
        </FieldError>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
          {save.isPending && <Spinner aria-hidden="true" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
};
