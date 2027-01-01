import { useId, useState, type ComponentProps } from 'react';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export const AssetSelect = ({
  label,
  options,
  emptyLabel,
  ...props
}: Readonly<
  ComponentProps<typeof Select> & {
    label: string;
    options: ReadonlyArray<Readonly<{ value: string; label: string }>>;
    emptyLabel?: string;
  }
>) => {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select {...props}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {emptyLabel && <SelectItem value="none">{emptyLabel}</SelectItem>}
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
};

export const AssetNumberField = ({
  label,
  name,
  initialValue,
  required,
  integer,
  disabled,
}: Readonly<{
  label: string;
  name: string;
  initialValue?: number | null;
  required?: boolean;
  integer?: boolean;
  disabled?: boolean;
}>) => {
  const id = useId();
  const [value, setValue] = useState(initialValue?.toString() ?? '');
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        name={name}
        inputMode={integer ? 'numeric' : 'decimal'}
        value={value}
        required={required}
        disabled={disabled}
        onChange={(event) => {
          const next = event.currentTarget.value.replace(',', '.');
          const pattern = integer ? /^\d*$/ : /^\d*(?:\.\d{0,4})?$/;
          if (pattern.test(next)) setValue(next);
        }}
      />
    </Field>
  );
};

export const readAssetField = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
};

export const readAssetSelection = (form: FormData, name: string) => {
  const value = readAssetField(form, name);
  return value && value !== 'none' ? value : undefined;
};

export const isUsefulLife = (value: number) =>
  Number.isInteger(value) && value > 0 && value <= 2_147_483_647;
