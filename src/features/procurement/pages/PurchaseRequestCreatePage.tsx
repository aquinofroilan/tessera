import { useId } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, FieldError, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { useProducts } from '@/src/features/inventory/api/products';
import { useWarehouses } from '@/src/features/inventory/api/warehouses';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { useCreatePurchaseRequest } from '../api/purchaseOrders';
import { useVendors } from '../api/vendors';

type RequestForm = {
  suggestedVendorId: string;
  warehouseId: string;
  justification: string;
  lines: { productId: string; quantity: string; estimatedUnitCost: string; description: string }[];
};

const blankLine = { productId: '', quantity: '', estimatedUnitCost: '', description: '' };
const decimalInput = /^\d*(?:[.,]\d*)?$/;

const RequestSelect = ({
  label,
  options,
  value,
  onChange,
  required,
  disabled,
}: Readonly<{
  label: string;
  options: ReadonlyArray<Readonly<{ id: string; name: string }>>;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
}>) => {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        value={required ? value : value || 'none'}
        required={required}
        disabled={disabled}
        onValueChange={(selected) => onChange(selected === 'none' ? '' : selected)}
      >
        <SelectTrigger id={id}>
          <SelectValue placeholder="Select a product" />
        </SelectTrigger>
        <SelectContent>
          {!required && <SelectItem value="none">None</SelectItem>}
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
};

const PurchaseRequestForm = () => {
  const id = useId();
  const navigate = useNavigate();
  const save = useCreatePurchaseRequest();
  const products = useProducts();
  const vendors = useVendors();
  const warehouses = useWarehouses();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RequestForm>({
    defaultValues: {
      suggestedVendorId: '',
      warehouseId: '',
      justification: '',
      lines: [blankLine],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });

  const submit = handleSubmit(async (values) => {
    if (save.isPending) return;
    const lines = values.lines.map((line) => ({
      productId: line.productId,
      quantity: Number(line.quantity),
      estimatedUnitCost: line.estimatedUnitCost === '' ? undefined : Number(line.estimatedUnitCost),
      description: line.description.trim() || undefined,
    }));
    if (
      lines.some((line) => !line.productId || !Number.isFinite(line.quantity) || line.quantity <= 0)
    ) {
      setError('root', {
        message: 'Select a product and enter a positive quantity for every line.',
      });
      return;
    }
    if (
      lines.some(
        ({ estimatedUnitCost }) =>
          estimatedUnitCost !== undefined &&
          (!Number.isFinite(estimatedUnitCost) || estimatedUnitCost < 0),
      )
    ) {
      setError('root', {
        message: 'Enter a valid non-negative estimated unit cost, or leave it blank.',
      });
      return;
    }
    save.mutate(
      {
        suggestedVendorId: values.suggestedVendorId || undefined,
        warehouseId: values.warehouseId || undefined,
        justification: values.justification.trim() || undefined,
        lines,
      },
      {
        onSuccess: (request) =>
          void navigate({
            to: '/procurement/purchase-requests/$requestId',
            params: { requestId: request.id },
          }),
      },
    );
  });

  return (
    <form onSubmit={(event) => void submit(event)} className="grid gap-5">
      <Card className="p-5">
        <FieldSet disabled={save.isPending} className="grid gap-4 sm:grid-cols-2">
          <Controller
            control={control}
            name="suggestedVendorId"
            render={({ field }) => (
              <RequestSelect
                label="Suggested vendor"
                options={vendors.data ?? []}
                value={field.value}
                onChange={field.onChange}
                disabled={save.isPending}
              />
            )}
          />
          <Controller
            control={control}
            name="warehouseId"
            render={({ field }) => (
              <RequestSelect
                label="Receive-at warehouse"
                options={warehouses.data ?? []}
                value={field.value}
                onChange={field.onChange}
                disabled={save.isPending}
              />
            )}
          />
          <Field className="sm:col-span-2">
            <FieldLabel htmlFor={`${id}-justification`}>Justification</FieldLabel>
            <Textarea id={`${id}-justification`} {...register('justification')} />
          </Field>
        </FieldSet>
        {(vendors.isError || warehouses.isError) && (
          <FieldError>The vendor or warehouse options could not be loaded.</FieldError>
        )}
      </Card>
      <Card className="gap-4 p-5">
        <h2 className="font-display text-xl">Line items</h2>
        {products.isPending && <p role="status">Loading products…</p>}
        {products.isError && (
          <FieldError>
            {getApiErrorMessage(products.error, 'Products could not be loaded.')}
          </FieldError>
        )}
        {fields.map((line, index) => (
          <FieldSet
            key={line.id}
            disabled={save.isPending}
            className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2"
          >
            <Controller
              control={control}
              name={`lines.${index}.productId`}
              render={({ field }) => (
                <RequestSelect
                  label="Product"
                  options={products.data ?? []}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={save.isPending}
                  required
                />
              )}
            />
            <Field>
              <FieldLabel htmlFor={`${id}-${line.id}-quantity`}>Quantity</FieldLabel>
              <Controller
                control={control}
                name={`lines.${index}.quantity`}
                render={({ field }) => (
                  <Input
                    {...field}
                    id={`${id}-${line.id}-quantity`}
                    inputMode="decimal"
                    required
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      if (decimalInput.test(value)) field.onChange(value.replace(',', '.'));
                    }}
                  />
                )}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-${line.id}-cost`}>Estimated unit cost</FieldLabel>
              <Controller
                control={control}
                name={`lines.${index}.estimatedUnitCost`}
                render={({ field }) => (
                  <Input
                    {...field}
                    id={`${id}-${line.id}-cost`}
                    inputMode="decimal"
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      if (decimalInput.test(value)) field.onChange(value.replace(',', '.'));
                    }}
                  />
                )}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-${line.id}-description`}>Description</FieldLabel>
              <Input
                id={`${id}-${line.id}-description`}
                {...register(`lines.${index}.description`)}
              />
            </Field>
            {fields.length > 1 && (
              <Button
                type="button"
                variant="outline"
                className="justify-self-start"
                onClick={() => remove(index)}
              >
                Remove line {index + 1}
              </Button>
            )}
          </FieldSet>
        ))}
        <Button
          type="button"
          variant="outline"
          className="self-start"
          disabled={save.isPending}
          onClick={() => append(blankLine)}
        >
          Add line
        </Button>
      </Card>
      {errors.root?.message && <FieldError>{errors.root.message}</FieldError>}
      {save.isError && (
        <FieldError>
          {getApiErrorMessage(save.error, 'The purchase request could not be created.')}
        </FieldError>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" asChild>
          <Link to="/procurement/purchase-requests">Cancel</Link>
        </Button>
        <Button type="submit" disabled={save.isPending || !products.data?.length}>
          {save.isPending ? 'Creating…' : 'Create draft'}
        </Button>
      </div>
    </form>
  );
};

export const PurchaseRequestCreatePage = () => {
  const access = usePermissions();
  return (
    <DashboardShell
      pageHeader={{
        title: 'Create purchase request',
        description: 'Prepare a draft with the products and quantities you need.',
      }}
    >
      {access.isPending && <p role="status">Checking procurement access…</p>}
      {access.isError && (
        <FieldError>
          {getApiErrorMessage(access.error, 'Procurement access could not be checked.')}
        </FieldError>
      )}
      {access.isSuccess &&
        (access.data.permissions.includes('procurement:write') ? (
          <PurchaseRequestForm />
        ) : (
          <FieldError>You do not have permission to create purchase requests.</FieldError>
        ))}
    </DashboardShell>
  );
};
