import { useEffect, useState, type SubmitEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import { toast } from 'sonner';
import { Check, Plus, Trash2 } from '@/components/ui/hugeicons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { useAccounts } from '@/src/features/finance/api/accounts';
import { useProducts } from '@/src/features/inventory/api/products';
import { useWarehouse, useWarehouses } from '@/src/features/inventory/api/warehouses';
import {
  useCreatePurchaseOrder,
  useUpdatePurchaseOrder,
} from '@/src/features/procurement/api/purchaseOrders';
import { useVendors } from '@/src/features/procurement/api/vendors';
import type {
  CreatePurchaseOrderLineRequest,
  PurchaseOrderResponse,
  UpdatePurchaseOrderLineRequest,
} from '@/src/features/procurement/types/purchaseOrders';
import { toastApiError } from '@/src/lib/api-error';

type PurchaseOrderFormLine = {
  id?: string;
  productId: string;
  accountId: string;
  costCenterId: string;
  quantity: string;
  unitCost: string;
  description: string;
};

type PurchaseOrderFormValues = {
  vendorId: string;
  warehouseId: string;
  orderDate: string;
  expectedDate: string;
  referenceNumber: string;
  lines: PurchaseOrderFormLine[];
};

const dateSchema = z.string().refine((value) => z.iso.date().safeParse(value).success);
const purchaseOrderFormSchema = z.object({
  vendorId: z.string().uuid('Choose an active vendor.'),
  warehouseId: z.string().uuid('Choose an active warehouse.'),
  orderDate: dateSchema,
  expectedDate: z
    .string()
    .refine(
      (value) => !value || (z.iso.date().safeParse(value).success && value >= getToday()),
      'Expected date must be today or later.',
    ),
  referenceNumber: z.string(),
  lines: z
    .array(
      z.object({
        productId: z.string().uuid('Choose a product.'),
        accountId: z
          .string()
          .refine(
            (value) => !value || z.string().uuid().safeParse(value).success,
            'Choose an account or leave it blank to use defaults.',
          ),
        quantity: z
          .string()
          .trim()
          .refine((value) => Number.isFinite(Number(value)) && Number(value) > 0, {
            message: 'Quantity must be greater than zero.',
          }),
        unitCost: z
          .string()
          .trim()
          .min(1, 'Unit cost is required.')
          .refine(
            (value) => value.length > 0 && Number.isFinite(Number(value)) && Number(value) >= 0,
            {
              message: 'Unit cost must be zero or greater.',
            },
          ),
        description: z.string(),
      }),
    )
    .min(1, 'Add at least one product line.'),
});

const getToday = () => {
  const date = new Date();
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
};

const sanitizeDecimalInput = (value: string) => {
  const numericValue = value.replace(',', '.').replace(/[^\d.]/g, '');
  const decimalIndex = numericValue.indexOf('.');
  if (decimalIndex === -1) return numericValue;

  return `${numericValue.slice(0, decimalIndex + 1)}${numericValue
    .slice(decimalIndex + 1)
    .replaceAll('.', '')}`;
};

const initialFormValues = (purchaseOrder?: PurchaseOrderResponse): PurchaseOrderFormValues =>
  purchaseOrder
    ? {
        vendorId: purchaseOrder.vendorId,
        warehouseId: purchaseOrder.warehouseId,
        orderDate: purchaseOrder.orderDate,
        expectedDate: purchaseOrder.expectedDate ?? '',
        referenceNumber: purchaseOrder.referenceNumber ?? '',
        lines: purchaseOrder.lines.map((line) => ({
          id: line.id,
          productId: line.productId,
          accountId: line.accountId ?? '',
          costCenterId: line.costCenterId ?? '',
          quantity: String(line.quantity),
          unitCost: String(line.unitCost),
          description: line.description ?? '',
        })),
      }
    : {
        vendorId: '',
        warehouseId: '',
        orderDate: getToday(),
        expectedDate: '',
        referenceNumber: '',
        lines: [
          {
            productId: '',
            accountId: '',
            costCenterId: '',
            quantity: '1',
            unitCost: '',
            description: '',
          },
        ],
      };

function reportSelectionError(
  error: unknown,
  isError: boolean,
  refetch: () => unknown,
  toastId: string,
  label: string,
  permission: string,
) {
  if (isError) {
    toastApiError(
      error,
      `${label} could not be loaded. Check your connection and try again.`,
      {
        403: `You do not have permission to view ${label.toLowerCase()}. Ask an administrator for ${permission} access.`,
      },
      {
        id: toastId,
        action: { label: 'Retry', onClick: () => void refetch() },
      },
    );
  } else {
    toast.dismiss(toastId);
  }
}

type PurchaseOrderCreatePageProps = Readonly<{
  purchaseOrder?: PurchaseOrderResponse;
}>;

export function PurchaseOrderCreatePage({ purchaseOrder }: PurchaseOrderCreatePageProps) {
  const navigate = useNavigate();
  const createMutation = useCreatePurchaseOrder();
  const updateMutation = useUpdatePurchaseOrder();
  const accountsQuery = useAccounts();
  const vendorsQuery = useVendors();
  const warehousesQuery = useWarehouses({ isActive: true });
  const selectedWarehouseQuery = useWarehouse(purchaseOrder?.warehouseId ?? '');
  const productsQuery = useProducts({ isActive: true });
  const { error: vendorsError, isError: vendorsIsError, refetch: refetchVendors } = vendorsQuery;
  const {
    error: warehousesError,
    isError: warehousesIsError,
    refetch: refetchWarehouses,
  } = warehousesQuery;
  const {
    error: productsError,
    isError: productsIsError,
    refetch: refetchProducts,
  } = productsQuery;
  const {
    error: accountsError,
    isError: accountsIsError,
    refetch: refetchAccounts,
  } = accountsQuery;
  const existingAccountIds = new Set(
    purchaseOrder?.lines.map((line) => line.accountId).filter((id): id is string => id !== null),
  );
  const accountOptions = (accountsQuery.data ?? []).filter(
    (account) =>
      (account.isActive && (account.type === 'ASSET' || account.type === 'EXPENSE')) ||
      existingAccountIds.has(account.id),
  );
  const warehouseOptions = [
    ...(warehousesQuery.data ?? []),
    ...(selectedWarehouseQuery.data &&
    !warehousesQuery.data?.some((warehouse) => warehouse.id === selectedWarehouseQuery.data.id)
      ? [selectedWarehouseQuery.data]
      : []),
  ];
  const [values, setValues] = useState(() => initialFormValues(purchaseOrder));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const isPending = createMutation.isPending || updateMutation.isPending;
  const todayDate = new Date(`${getToday()}T00:00:00`);
  const selectionsLoading =
    vendorsQuery.isPending || warehousesQuery.isPending || productsQuery.isPending;
  const selectionsUnavailable =
    vendorsQuery.isError || warehousesQuery.isError || productsQuery.isError;

  useEffect(
    () =>
      reportSelectionError(
        vendorsError,
        vendorsIsError,
        refetchVendors,
        'purchase-order-create-vendors',
        'Vendors',
        'ap:read',
      ),
    [refetchVendors, vendorsError, vendorsIsError],
  );
  useEffect(
    () =>
      reportSelectionError(
        warehousesError,
        warehousesIsError,
        refetchWarehouses,
        'purchase-order-create-warehouses',
        'Warehouses',
        'inventory:read',
      ),
    [refetchWarehouses, warehousesError, warehousesIsError],
  );
  useEffect(
    () =>
      reportSelectionError(
        productsError,
        productsIsError,
        refetchProducts,
        'purchase-order-create-products',
        'Products',
        'inventory:read',
      ),
    [productsError, productsIsError, refetchProducts],
  );
  useEffect(
    () =>
      reportSelectionError(
        accountsError,
        accountsIsError,
        refetchAccounts,
        'purchase-order-create-accounts',
        'Accounts',
        'account:read',
      ),
    [accountsError, accountsIsError, refetchAccounts],
  );

  const setField = <K extends keyof PurchaseOrderFormValues>(
    key: K,
    value: PurchaseOrderFormValues[K],
  ) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors({});
  };

  const updateLine = (index: number, patch: Partial<PurchaseOrderFormLine>) => {
    setValues((previous) => ({
      ...previous,
      lines: previous.lines.map((line, lineIndex) =>
        lineIndex === index ? { ...line, ...patch } : line,
      ),
    }));
    setErrors({});
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = purchaseOrderFormSchema.safeParse(values);

    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        nextErrors[issue.path.join('.')] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }

    if (isPending || selectionsUnavailable) return;
    const header = {
      vendorId: values.vendorId,
      warehouseId: values.warehouseId,
      orderDate: values.orderDate,
      expectedDate: values.expectedDate || undefined,
      referenceNumber: values.referenceNumber.trim() || undefined,
    };

    const onSuccess = (order: PurchaseOrderResponse) => {
      toast.success(purchaseOrder ? 'Purchase order updated' : 'Purchase order created', {
        description: purchaseOrder
          ? `${order.poNumber} changes have been saved.`
          : `${order.poNumber} is ready for review.`,
      });
      void navigate({
        to: '/procurement/purchase-orders/$purchaseOrderId',
        params: { purchaseOrderId: order.id },
      });
    };
    const onError = (error: unknown) =>
      toastApiError(
        error,
        `The purchase order could not be ${purchaseOrder ? 'updated' : 'created'}. Your entries are still available to retry.`,
        {
          403: `You do not have permission to ${purchaseOrder ? 'update' : 'create'} purchase orders. Ask an administrator for procurement:write access.`,
        },
      );

    if (purchaseOrder) {
      updateMutation.mutate(
        {
          id: purchaseOrder.id,
          body: {
            ...header,
            currencyCode: purchaseOrder.currencyCode,
            lines: values.lines.map(
              (line): UpdatePurchaseOrderLineRequest => ({
                id: line.id,
                productId: line.productId,
                accountId: line.accountId || undefined,
                costCenterId: line.costCenterId || undefined,
                quantity: Number(line.quantity),
                unitCost: Number(line.unitCost),
                description: line.description.trim() || undefined,
              }),
            ),
          },
        },
        { onSuccess, onError },
      );
    } else {
      createMutation.mutate(
        {
          ...header,
          lines: values.lines.map(
            (line): CreatePurchaseOrderLineRequest => ({
              productId: line.productId,
              accountId: line.accountId || undefined,
              quantity: Number(line.quantity),
              unitCost: Number(line.unitCost),
              description: line.description.trim() || undefined,
            }),
          ),
        },
        { onSuccess, onError },
      );
    }
  };

  return (
    <DashboardShell>
      <div className="w-full max-w-5xl">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-5 border-b border-(--rule) pb-6">
          <div>
            <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
              {purchaseOrder ? 'Edit purchase order' : 'Create purchase order'}
            </h1>
            <p className="mt-2.5 text-[15px] text-(--ink-soft)">
              {purchaseOrder
                ? `Update the details and lines on draft ${purchaseOrder.poNumber}.`
                : 'Add an active vendor, warehouse, dates, and one or more product lines.'}
            </p>
          </div>
          <Button asChild variant="pill-ghost" className="border border-(--rule)">
            {purchaseOrder ? (
              <Link
                to="/procurement/purchase-orders/$purchaseOrderId"
                params={{ purchaseOrderId: purchaseOrder.id }}
              >
                Back to purchase order
              </Link>
            ) : (
              <Link to="/procurement/purchase-orders">Back to purchase orders</Link>
            )}
          </Button>
        </header>

        <form onSubmit={submit} className="grid gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Order information</CardTitle>
              <CardDescription>
                {purchaseOrder
                  ? 'Changes can only be saved while this purchase order is a draft.'
                  : 'New purchase orders are created as drafts and can be approved afterward.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup className="grid gap-5 sm:grid-cols-2">
                <Field data-invalid={Boolean(errors.vendorId)}>
                  <FieldLabel>
                    Vendor <span className="text-(--accent)">*</span>
                  </FieldLabel>
                  <Select
                    value={values.vendorId || undefined}
                    onValueChange={(value) => setField('vendorId', value)}
                    disabled={isPending || selectionsLoading || selectionsUnavailable}
                  >
                    <SelectTrigger aria-label="Vendor" aria-invalid={Boolean(errors.vendorId)}>
                      <SelectValue placeholder="Select an active vendor" />
                    </SelectTrigger>
                    <SelectContent>
                      {(vendorsQuery.data ?? [])
                        .filter(
                          (vendor) =>
                            vendor.status === 'ACTIVE' || vendor.id === purchaseOrder?.vendorId,
                        )
                        .map((vendor) => (
                          <SelectItem
                            key={vendor.id}
                            value={vendor.id}
                            disabled={vendor.status !== 'ACTIVE'}
                          >
                            {vendor.name}
                            {vendor.status !== 'ACTIVE' ? ' (inactive)' : ''}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  {errors.vendorId ? <FieldError>{errors.vendorId}</FieldError> : null}
                </Field>
                <Field data-invalid={Boolean(errors.warehouseId)}>
                  <FieldLabel>
                    Warehouse <span className="text-(--accent)">*</span>
                  </FieldLabel>
                  <Select
                    value={values.warehouseId || undefined}
                    onValueChange={(value) => setField('warehouseId', value)}
                    disabled={isPending || selectionsLoading || selectionsUnavailable}
                  >
                    <SelectTrigger
                      aria-label="Warehouse"
                      aria-invalid={Boolean(errors.warehouseId)}
                    >
                      <SelectValue placeholder="Select an active warehouse" />
                    </SelectTrigger>
                    <SelectContent>
                      {warehouseOptions.map((warehouse) => (
                        <SelectItem
                          key={warehouse.id}
                          value={warehouse.id}
                          disabled={!warehouse.isActive}
                        >
                          {warehouse.name} · {warehouse.code}
                          {!warehouse.isActive ? ' (inactive)' : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.warehouseId ? <FieldError>{errors.warehouseId}</FieldError> : null}
                </Field>
                <Field data-invalid={Boolean(errors.orderDate)}>
                  <FieldLabel htmlFor="purchase-order-date">
                    Order date <span className="text-(--accent)">*</span>
                  </FieldLabel>
                  <DatePicker
                    id="purchase-order-date"
                    value={values.orderDate}
                    onChange={(value) => setField('orderDate', value)}
                    invalid={Boolean(errors.orderDate)}
                    disabled={isPending}
                  />
                  {errors.orderDate ? <FieldError>{errors.orderDate}</FieldError> : null}
                </Field>
                <Field data-invalid={Boolean(errors.expectedDate)}>
                  <FieldLabel htmlFor="purchase-order-expected-date">Expected date</FieldLabel>
                  <DatePicker
                    id="purchase-order-expected-date"
                    value={values.expectedDate}
                    onChange={(value) => setField('expectedDate', value)}
                    minDate={todayDate}
                    clearable
                    invalid={Boolean(errors.expectedDate)}
                    disabled={isPending}
                  />
                  {errors.expectedDate ? (
                    <FieldError>{errors.expectedDate}</FieldError>
                  ) : (
                    <p className="text-sm text-(--muted)">Choose today or a future date.</p>
                  )}
                </Field>
                <Field className="sm:col-span-2">
                  <FieldLabel htmlFor="purchase-order-reference">Reference number</FieldLabel>
                  <Input
                    id="purchase-order-reference"
                    value={values.referenceNumber}
                    onChange={(event) => setField('referenceNumber', event.target.value)}
                    disabled={isPending}
                    maxLength={120}
                  />
                </Field>
              </FieldGroup>
              {selectionsUnavailable ? (
                <p className="mt-4 text-sm text-(--accent-deep)" role="alert">
                  Vendor, warehouse, or product data is unavailable. Retry from the notification
                  before creating the order.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle>Product lines</CardTitle>
                <CardDescription>
                  Each line requires a product, positive quantity, and unit cost.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="pill-ghost"
                className="border border-(--rule)"
                onClick={() =>
                  setField('lines', [
                    ...values.lines,
                    {
                      productId: '',
                      accountId: '',
                      costCenterId: '',
                      quantity: '1',
                      unitCost: '',
                      description: '',
                    },
                  ])
                }
                disabled={isPending}
              >
                <Plus size={15} aria-hidden="true" />
                Add line
              </Button>
            </CardHeader>
            <CardContent className="grid gap-4">
              {errors.lines ? <FieldError>{errors.lines}</FieldError> : null}
              {values.lines.map((line, index) => (
                <div
                  key={index}
                  className="grid gap-3 rounded-xl border border-(--rule) p-4 sm:grid-cols-2 xl:grid-cols-[minmax(220px,2fr)_1fr_1fr_minmax(160px,1.5fr)_minmax(180px,1.5fr)_auto]"
                >
                  <Field data-invalid={Boolean(errors[`lines.${index}.productId`])}>
                    <FieldLabel>Product</FieldLabel>
                    <Select
                      value={line.productId || undefined}
                      onValueChange={(value) => updateLine(index, { productId: value })}
                      disabled={isPending || productsQuery.isPending || productsQuery.isError}
                    >
                      <SelectTrigger aria-label={`Product for line ${index + 1}`}>
                        <SelectValue placeholder="Select product" />
                      </SelectTrigger>
                      <SelectContent>
                        {(productsQuery.data ?? []).map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.sku} · {product.name}
                          </SelectItem>
                        ))}
                        {purchaseOrder?.lines
                          .filter(
                            (purchaseLine) =>
                              purchaseLine.id === line.id &&
                              !productsQuery.data?.some(
                                (product) => product.id === purchaseLine.productId,
                              ),
                          )
                          .map((purchaseLine) => (
                            <SelectItem
                              key={purchaseLine.productId}
                              value={purchaseLine.productId}
                              disabled
                            >
                              {purchaseLine.productSku} · {purchaseLine.productName} (inactive)
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    {errors[`lines.${index}.productId`] ? (
                      <FieldError>{errors[`lines.${index}.productId`]}</FieldError>
                    ) : null}
                  </Field>
                  <Field data-invalid={Boolean(errors[`lines.${index}.accountId`])}>
                    <FieldLabel>Account</FieldLabel>
                    <Select
                      value={line.accountId || 'none'}
                      onValueChange={(value) =>
                        updateLine(index, { accountId: value === 'none' ? '' : value })
                      }
                      disabled={isPending || accountsQuery.isPending || accountsQuery.isError}
                    >
                      <SelectTrigger
                        aria-label={`Account for line ${index + 1}`}
                        aria-invalid={Boolean(errors[`lines.${index}.accountId`])}
                      >
                        <SelectValue placeholder="Use product/vendor default" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Use product/vendor default</SelectItem>
                        {accountOptions.map((account) => (
                          <SelectItem
                            key={account.id}
                            value={account.id}
                            disabled={
                              !account.isActive ||
                              (account.type !== 'ASSET' && account.type !== 'EXPENSE')
                            }
                          >
                            {account.code} · {account.name}
                            {!account.isActive ||
                            (account.type !== 'ASSET' && account.type !== 'EXPENSE')
                              ? ' (inactive or unavailable)'
                              : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors[`lines.${index}.accountId`] ? (
                      <FieldError>{errors[`lines.${index}.accountId`]}</FieldError>
                    ) : null}
                  </Field>
                  <Field data-invalid={Boolean(errors[`lines.${index}.quantity`])}>
                    <FieldLabel htmlFor={`po-line-${index}-quantity`}>Quantity</FieldLabel>
                    <Input
                      id={`po-line-${index}-quantity`}
                      type="text"
                      inputMode="decimal"
                      value={line.quantity}
                      onChange={(event) =>
                        updateLine(index, { quantity: sanitizeDecimalInput(event.target.value) })
                      }
                      aria-invalid={Boolean(errors[`lines.${index}.quantity`])}
                      disabled={isPending}
                    />
                    {errors[`lines.${index}.quantity`] ? (
                      <FieldError>{errors[`lines.${index}.quantity`]}</FieldError>
                    ) : null}
                  </Field>
                  <Field data-invalid={Boolean(errors[`lines.${index}.unitCost`])}>
                    <FieldLabel htmlFor={`po-line-${index}-cost`}>Unit cost</FieldLabel>
                    <Input
                      id={`po-line-${index}-cost`}
                      type="text"
                      inputMode="decimal"
                      value={line.unitCost}
                      onChange={(event) =>
                        updateLine(index, { unitCost: sanitizeDecimalInput(event.target.value) })
                      }
                      aria-invalid={Boolean(errors[`lines.${index}.unitCost`])}
                      disabled={isPending}
                    />
                    {errors[`lines.${index}.unitCost`] ? (
                      <FieldError>{errors[`lines.${index}.unitCost`]}</FieldError>
                    ) : null}
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`po-line-${index}-description`}>Description</FieldLabel>
                    <Input
                      id={`po-line-${index}-description`}
                      value={line.description}
                      onChange={(event) => updateLine(index, { description: event.target.value })}
                      disabled={isPending}
                    />
                  </Field>
                  <div className="flex items-end justify-end">
                    <Button
                      type="button"
                      variant="pill-ghost"
                      size="icon-sm"
                      className="text-(--accent-deep)"
                      aria-label={`Remove line ${index + 1}`}
                      onClick={() =>
                        setField(
                          'lines',
                          values.lines.filter((_, lineIndex) => lineIndex !== index),
                        )
                      }
                      disabled={isPending || values.lines.length === 1}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-2">
            <Button
              asChild
              variant="pill-ghost"
              className="border border-(--rule)"
              disabled={isPending}
            >
              {purchaseOrder ? (
                <Link
                  to="/procurement/purchase-orders/$purchaseOrderId"
                  params={{ purchaseOrderId: purchaseOrder.id }}
                >
                  Cancel
                </Link>
              ) : (
                <Link to="/procurement/purchase-orders">Cancel</Link>
              )}
            </Button>
            <Button
              type="submit"
              variant="pill-ghost"
              className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
              disabled={isPending || selectionsLoading || selectionsUnavailable}
            >
              {isPending ? (
                <Spinner
                  className="size-4 text-current"
                  aria-label={purchaseOrder ? 'Saving purchase order' : 'Creating purchase order'}
                />
              ) : purchaseOrder ? (
                <Check size={15} aria-hidden="true" />
              ) : (
                <Plus size={15} aria-hidden="true" />
              )}
              {isPending
                ? purchaseOrder
                  ? 'Saving…'
                  : 'Creating…'
                : purchaseOrder
                  ? 'Save changes'
                  : 'Create draft order'}
            </Button>
          </div>
        </form>
      </div>
    </DashboardShell>
  );
}
