import { useEffect, useMemo, useState, type SubmitEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import { toast } from 'sonner';
import { Check } from '@/components/ui/hugeicons';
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
import { useWarehouses } from '@/src/features/inventory/api/warehouses';
import {
  useConvertPurchaseRequest,
  usePurchaseRequests,
} from '@/src/features/procurement/api/purchaseOrders';
import { useVendors } from '@/src/features/procurement/api/vendors';
import { toastApiError } from '@/src/lib/api-error';

const getToday = () => {
  const date = new Date();
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
};

const conversionSchema = z.object({
  vendorId: z.string().uuid('Choose an active vendor.'),
  warehouseId: z.string().uuid('Choose an active warehouse.'),
  orderDate: z.string().refine((value) => z.iso.date().safeParse(value).success, {
    message: 'Enter a valid order date.',
  }),
  expectedDate: z
    .string()
    .refine(
      (value) => !value || (z.iso.date().safeParse(value).success && value >= getToday()),
      'Expected date must be today or later.',
    ),
});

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

export function PurchaseOrderConvertPage() {
  const navigate = useNavigate();
  const requestsQuery = usePurchaseRequests('APPROVED');
  const vendorsQuery = useVendors();
  const warehousesQuery = useWarehouses({ isActive: true });
  const {
    error: requestsError,
    isError: requestsIsError,
    refetch: refetchRequests,
  } = requestsQuery;
  const { error: vendorsError, isError: vendorsIsError, refetch: refetchVendors } = vendorsQuery;
  const {
    error: warehousesError,
    isError: warehousesIsError,
    refetch: refetchWarehouses,
  } = warehousesQuery;
  const convertMutation = useConvertPurchaseRequest();
  const [requestId, setRequestId] = useState('');
  const [vendorId, setVendorId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [orderDate, setOrderDate] = useState(getToday());
  const [expectedDate, setExpectedDate] = useState('');
  const todayDate = new Date(`${getToday()}T00:00:00`);
  const [lineCosts, setLineCosts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const request = useMemo(
    () => (requestsQuery.data ?? []).find((item) => item.id === requestId),
    [requestId, requestsQuery.data],
  );
  const selectionsLoading =
    requestsQuery.isPending || vendorsQuery.isPending || warehousesQuery.isPending;
  const selectionsUnavailable =
    requestsQuery.isError || vendorsQuery.isError || warehousesQuery.isError;

  useEffect(
    () =>
      reportSelectionError(
        requestsError,
        requestsIsError,
        refetchRequests,
        'purchase-order-convert-requests',
        'Approved purchase requests',
        'procurement:read',
      ),
    [refetchRequests, requestsError, requestsIsError],
  );
  useEffect(
    () =>
      reportSelectionError(
        vendorsError,
        vendorsIsError,
        refetchVendors,
        'purchase-order-convert-vendors',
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
        'purchase-order-convert-warehouses',
        'Warehouses',
        'inventory:read',
      ),
    [refetchWarehouses, warehousesError, warehousesIsError],
  );

  const selectRequest = (selectedId: string) => {
    const selected = (requestsQuery.data ?? []).find((item) => item.id === selectedId);
    setRequestId(selectedId);
    setVendorId(selected?.suggestedVendorId ?? '');
    setWarehouseId(selected?.warehouseId ?? '');
    setOrderDate(getToday());
    setExpectedDate('');
    setLineCosts(
      Object.fromEntries(
        (selected?.lines ?? []).map((line) => [
          line.id,
          line.estimatedUnitCost === null ? '' : String(line.estimatedUnitCost),
        ]),
      ),
    );
    setErrors({});
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!request) {
      setErrors({ requestId: 'Choose an approved purchase request.' });
      return;
    }

    const parsed = conversionSchema.safeParse({ vendorId, warehouseId, orderDate, expectedDate });
    const nextErrors: Record<string, string> = {};
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        nextErrors[issue.path.join('.')] = issue.message;
      });
    }

    request.lines.forEach((line) => {
      const value = lineCosts[line.id]?.trim() ?? '';
      if (!value && line.estimatedUnitCost === null) {
        nextErrors[`lineCosts.${line.id}`] =
          'A unit cost is required because this request line has no estimated cost.';
      } else if (value && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
        nextErrors[`lineCosts.${line.id}`] = 'Unit cost must be zero or greater.';
      }
    });

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || selectionsUnavailable || convertMutation.isPending) {
      return;
    }

    const body = {
      vendorId,
      warehouseId,
      orderDate,
      expectedDate: expectedDate || undefined,
      lineCosts: request.lines.flatMap((line) => {
        const cost = lineCosts[line.id]?.trim();
        return cost ? [{ lineId: line.id, unitCost: Number(cost) }] : [];
      }),
    };

    convertMutation.mutate(
      { requestId: request.id, body },
      {
        onSuccess: (order) => {
          toast.success('Purchase request converted', {
            description: `${request.prNumber} was converted to ${order.poNumber}.`,
          });
          void navigate({
            to: '/procurement/purchase-orders/$purchaseOrderId',
            params: { purchaseOrderId: order.id },
          });
        },
        onError: (error) =>
          toastApiError(
            error,
            'The purchase request could not be converted. Your entries are still available to retry.',
            {
              403: 'You do not have permission to convert purchase requests. Ask an administrator for procurement:write access.',
            },
          ),
      },
    );
  };

  const updateLineCost = (lineId: string, value: string) => {
    setLineCosts((previous) => ({ ...previous, [lineId]: value }));
    setErrors((previous) => {
      const next = { ...previous };
      delete next[`lineCosts.${lineId}`];
      return next;
    });
  };

  return (
    <DashboardShell>
      <div className="w-full max-w-5xl">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-5 border-b border-(--rule) pb-6">
          <div>
            <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
              Convert purchase request
            </h1>
            <p className="mt-2.5 text-[15px] text-(--ink-soft)">
              Convert an approved request to a draft purchase order.
            </p>
          </div>
          <Button asChild variant="pill-ghost" className="border border-(--rule)">
            <Link to="/procurement/purchase-orders">Back to purchase orders</Link>
          </Button>
        </header>

        <form onSubmit={submit} className="grid gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Approved purchase request</CardTitle>
              <CardDescription>
                Select an approved request. Its suggested vendor, warehouse, and estimated costs
                will be prefilled when available.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              <Field data-invalid={Boolean(errors.requestId)}>
                <FieldLabel>
                  Purchase request <span className="text-(--accent)">*</span>
                </FieldLabel>
                <Select
                  value={requestId || undefined}
                  onValueChange={selectRequest}
                  disabled={selectionsLoading || selectionsUnavailable || convertMutation.isPending}
                >
                  <SelectTrigger aria-label="Approved purchase request">
                    <SelectValue placeholder="Select an approved request" />
                  </SelectTrigger>
                  <SelectContent>
                    {(requestsQuery.data ?? []).map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.prNumber} · {item.lines.length}{' '}
                        {item.lines.length === 1 ? 'line' : 'lines'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.requestId ? <FieldError>{errors.requestId}</FieldError> : null}
                {!requestsQuery.isPending &&
                !requestsQuery.isError &&
                !requestsQuery.data?.length ? (
                  <p className="text-sm text-(--muted)">
                    There are no approved purchase requests available to convert.
                  </p>
                ) : null}
              </Field>

              {request ? (
                <>
                  <FieldGroup className="grid gap-5 sm:grid-cols-2">
                    <Field data-invalid={Boolean(errors.vendorId)}>
                      <FieldLabel>Vendor</FieldLabel>
                      <Select
                        value={vendorId || undefined}
                        onValueChange={(value) => {
                          setVendorId(value);
                          setErrors((previous) => ({ ...previous, vendorId: '' }));
                        }}
                        disabled={convertMutation.isPending || vendorsQuery.isError}
                      >
                        <SelectTrigger aria-label="Vendor">
                          <SelectValue placeholder="Select an active vendor" />
                        </SelectTrigger>
                        <SelectContent>
                          {(vendorsQuery.data ?? [])
                            .filter((vendor) => vendor.status === 'ACTIVE')
                            .map((vendor) => (
                              <SelectItem key={vendor.id} value={vendor.id}>
                                {vendor.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      {errors.vendorId ? <FieldError>{errors.vendorId}</FieldError> : null}
                    </Field>
                    <Field data-invalid={Boolean(errors.warehouseId)}>
                      <FieldLabel>Warehouse</FieldLabel>
                      <Select
                        value={warehouseId || undefined}
                        onValueChange={(value) => {
                          setWarehouseId(value);
                          setErrors((previous) => ({ ...previous, warehouseId: '' }));
                        }}
                        disabled={convertMutation.isPending || warehousesQuery.isError}
                      >
                        <SelectTrigger aria-label="Warehouse">
                          <SelectValue placeholder="Select an active warehouse" />
                        </SelectTrigger>
                        <SelectContent>
                          {(warehousesQuery.data ?? []).map((warehouse) => (
                            <SelectItem key={warehouse.id} value={warehouse.id}>
                              {warehouse.name} · {warehouse.code}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.warehouseId ? <FieldError>{errors.warehouseId}</FieldError> : null}
                    </Field>
                    <Field data-invalid={Boolean(errors.orderDate)}>
                      <FieldLabel htmlFor="convert-order-date">Order date</FieldLabel>
                      <DatePicker
                        id="convert-order-date"
                        value={orderDate}
                        onChange={(value) => {
                          setOrderDate(value);
                          setErrors((previous) => ({ ...previous, orderDate: '' }));
                        }}
                        invalid={Boolean(errors.orderDate)}
                        disabled={convertMutation.isPending}
                      />
                      {errors.orderDate ? <FieldError>{errors.orderDate}</FieldError> : null}
                    </Field>
                    <Field data-invalid={Boolean(errors.expectedDate)}>
                      <FieldLabel htmlFor="convert-expected-date">Expected date</FieldLabel>
                      <DatePicker
                        id="convert-expected-date"
                        value={expectedDate}
                        onChange={(value) => {
                          setExpectedDate(value);
                          setErrors((previous) => ({ ...previous, expectedDate: '' }));
                        }}
                        minDate={todayDate}
                        clearable
                        invalid={Boolean(errors.expectedDate)}
                        disabled={convertMutation.isPending}
                      />
                      {errors.expectedDate ? (
                        <FieldError>{errors.expectedDate}</FieldError>
                      ) : (
                        <p className="text-sm text-(--muted)">Choose today or a future date.</p>
                      )}
                    </Field>
                  </FieldGroup>

                  <div className="overflow-x-auto rounded-xl border border-(--rule)">
                    <table className="w-full min-w-[700px] text-left text-sm">
                      <thead className="bg-(--paper-2) text-xs text-(--muted)">
                        <tr>
                          <th className="px-4 py-3 font-medium">Product</th>
                          <th className="px-4 py-3 text-right font-medium">Quantity</th>
                          <th className="px-4 py-3 font-medium">Estimated unit cost</th>
                          <th className="px-4 py-3 font-medium">PO unit cost</th>
                        </tr>
                      </thead>
                      <tbody>
                        {request.lines.map((line) => (
                          <tr key={line.id} className="border-t border-(--rule)">
                            <td className="px-4 py-3">
                              <span className="font-medium">{line.productName}</span>
                              <span className="mt-0.5 block font-mono text-xs text-(--muted)">
                                {line.productSku}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">{line.quantity}</td>
                            <td className="px-4 py-3 tabular-nums">
                              {line.estimatedUnitCost === null
                                ? 'Not provided'
                                : line.estimatedUnitCost}
                            </td>
                            <td className="px-4 py-3">
                              <Field data-invalid={Boolean(errors[`lineCosts.${line.id}`])}>
                                <Input
                                  type="number"
                                  min="0"
                                  step="any"
                                  aria-label={`Unit cost for ${line.productName}`}
                                  value={lineCosts[line.id] ?? ''}
                                  onChange={(event) => updateLineCost(line.id, event.target.value)}
                                  disabled={convertMutation.isPending}
                                  placeholder={
                                    line.estimatedUnitCost === null
                                      ? 'Required'
                                      : String(line.estimatedUnitCost)
                                  }
                                />
                                {errors[`lineCosts.${line.id}`] ? (
                                  <FieldError>{errors[`lineCosts.${line.id}`]}</FieldError>
                                ) : null}
                              </Field>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-(--muted)">
                    Leave a cost unchanged to use the request estimate. A cost is required for every
                    line without an estimate.
                  </p>
                </>
              ) : null}

              {selectionsUnavailable ? (
                <p className="text-sm text-(--accent-deep)" role="alert">
                  Request, vendor, or warehouse data is unavailable. Retry from the notification.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-2">
            <Button asChild variant="pill-ghost" className="border border-(--rule)">
              <Link to="/procurement/purchase-orders">Cancel</Link>
            </Button>
            <Button
              type="submit"
              variant="pill-ghost"
              className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
              disabled={
                !request || selectionsLoading || selectionsUnavailable || convertMutation.isPending
              }
            >
              {convertMutation.isPending ? (
                <Spinner className="size-4 text-current" aria-label="Converting purchase request" />
              ) : (
                <Check size={15} aria-hidden="true" />
              )}
              {convertMutation.isPending ? 'Converting…' : 'Convert to purchase order'}
            </Button>
          </div>
        </form>
      </div>
    </DashboardShell>
  );
}
