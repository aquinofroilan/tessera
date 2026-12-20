import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Plus } from '@/components/ui/hugeicons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { useWarehouses } from '@/src/features/inventory/api/warehouses';
import { usePurchaseOrders } from '@/src/features/procurement/api/purchaseOrders';
import { useVendors } from '@/src/features/procurement/api/vendors';
import type { PurchaseOrderStatus } from '@/src/features/procurement/types/purchaseOrders';
import { purchaseOrderStatuses } from '@/src/features/procurement/types/purchaseOrders';
import { toastApiError } from '@/src/lib/api-error';
import { formatCurrencyAmount } from '@/src/lib/format-currency';

export function PurchaseOrdersPage() {
  const [status, setStatus] = useState<PurchaseOrderStatus | undefined>();
  const [vendorId, setVendorId] = useState<string | undefined>();
  const ordersQuery = usePurchaseOrders({ status, vendorId });
  const vendorsQuery = useVendors();
  const warehousesQuery = useWarehouses({ isActive: true });
  const { error: ordersError, isError: ordersIsError, refetch: refetchOrders } = ordersQuery;
  const { error: vendorsError, isError: vendorsIsError, refetch: refetchVendors } = vendorsQuery;
  const {
    error: warehousesError,
    isError: warehousesIsError,
    refetch: refetchWarehouses,
  } = warehousesQuery;
  const orders = ordersQuery.data ?? [];
  const vendors = vendorsQuery.data ?? [];
  const warehousesById = new Map(
    (warehousesQuery.data ?? []).map((warehouse) => [warehouse.id, warehouse]),
  );

  useEffect(() => {
    const toastId = 'procurement-purchase-orders-fetch-error';

    if (ordersIsError) {
      toastApiError(
        ordersError,
        'Purchase orders could not be loaded. Check your connection and try again.',
        {
          403: 'You do not have permission to view purchase orders. Ask an administrator for procurement:read access.',
        },
        {
          id: toastId,
          action: { label: 'Retry', onClick: () => void refetchOrders() },
        },
      );
    } else {
      toast.dismiss(toastId);
    }
  }, [ordersError, ordersIsError, refetchOrders]);

  useEffect(() => {
    const toastId = 'procurement-purchase-orders-vendors-error';

    if (vendorsIsError) {
      toastApiError(
        vendorsError,
        'Vendor filters could not be loaded. Check your connection and try again.',
        {
          403: 'You do not have permission to view vendors. Ask an administrator for ap:read access.',
        },
        {
          id: toastId,
          action: { label: 'Retry', onClick: () => void refetchVendors() },
        },
      );
    } else {
      toast.dismiss(toastId);
    }
  }, [vendorsError, vendorsIsError, refetchVendors]);

  useEffect(() => {
    const toastId = 'procurement-purchase-orders-warehouses-error';

    if (warehousesIsError) {
      toastApiError(
        warehousesError,
        'Warehouse names could not be loaded. Warehouse IDs are still shown.',
        {
          403: 'You do not have permission to view warehouses. Ask an administrator for inventory:read access.',
        },
        {
          id: toastId,
          action: { label: 'Retry', onClick: () => void refetchWarehouses() },
        },
      );
    } else {
      toast.dismiss(toastId);
    }
  }, [refetchWarehouses, warehousesError, warehousesIsError]);

  return (
    <DashboardShell>
      <div className="w-full">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-5 border-b border-(--rule) pb-6">
          <div>
            <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
              Purchase orders
            </h1>
            <p className="mt-2.5 text-[15px] text-(--ink-soft)">
              Browse orders, review receiving progress, and manage purchasing lifecycle actions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="pill-ghost" size="default" className="border border-(--rule)">
              <Link to="/procurement/purchase-orders/convert">Convert approved request</Link>
            </Button>
            <Button
              asChild
              variant="pill-ghost"
              size="default"
              className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
            >
              <Link to="/procurement/purchase-orders/new">
                <Plus size={15} aria-hidden="true" />
                Create purchase order
              </Link>
            </Button>
          </div>
        </header>

        <Card className="overflow-hidden">
          <CardHeader className="border-b border-(--rule) px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-[380]">Purchase orders</h2>
                <p className="mt-1 text-sm text-(--ink-soft)">
                  {ordersQuery.isPending
                    ? 'Loading purchase orders…'
                    : `${orders.length} ${orders.length === 1 ? 'order' : 'orders'} found.`}
                </p>
              </div>
              <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-medium text-(--ink-soft)">
                  Status
                  <Select
                    value={status ?? 'ALL'}
                    onValueChange={(value) =>
                      setStatus(value === 'ALL' ? undefined : (value as PurchaseOrderStatus))
                    }
                  >
                    <SelectTrigger aria-label="Filter purchase orders by status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All statuses</SelectItem>
                      {purchaseOrderStatuses.map((item) => (
                        <SelectItem key={item} value={item}>
                          {item.replaceAll('_', ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
                <label className="grid gap-1.5 text-xs font-medium text-(--ink-soft)">
                  Vendor
                  <Select
                    value={vendorId ?? 'ALL'}
                    onValueChange={(value) => setVendorId(value === 'ALL' ? undefined : value)}
                    disabled={vendorsQuery.isPending || vendorsQuery.isError}
                  >
                    <SelectTrigger aria-label="Filter purchase orders by vendor">
                      <SelectValue placeholder="All vendors" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All vendors</SelectItem>
                      {vendors.map((vendor) => (
                        <SelectItem key={vendor.id} value={vendor.id}>
                          {vendor.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {ordersQuery.isPending ? (
              <div
                className="flex items-center justify-center gap-2 p-8 text-sm text-(--muted)"
                aria-live="polite"
              >
                <Spinner className="size-4 text-(--accent)" aria-label="Loading purchase orders" />
                <span>Loading purchase orders…</span>
              </div>
            ) : ordersQuery.isError && !ordersQuery.data ? (
              <div className="p-8 text-center text-sm text-(--muted)" role="alert">
                Purchase-order data is unavailable. Use the retry action in the notification.
              </div>
            ) : orders.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <h3 className="font-display text-xl">No purchase orders found</h3>
                <p className="mt-2 text-sm text-(--muted)">
                  Try changing the filters or create a purchase order.
                </p>
              </div>
            ) : (
              <div className="w-full overflow-x-auto">
                <Table className="min-w-[900px]">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>PO number</TableHead>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Warehouse</TableHead>
                      <TableHead>Order date</TableHead>
                      <TableHead>Expected</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((order) => {
                      const lineDescriptions = order.lines
                        .map((line) => line.description?.trim())
                        .filter((description): description is string => Boolean(description));

                      return (
                        <TableRow key={order.id}>
                          <TableCell>
                            <Link
                              to="/procurement/purchase-orders/$purchaseOrderId"
                              params={{ purchaseOrderId: order.id }}
                              className="font-medium text-(--ink) underline decoration-transparent underline-offset-4 hover:text-(--accent) hover:decoration-current"
                            >
                              {order.poNumber}
                            </Link>
                            {lineDescriptions.length > 0 ? (
                              <span
                                className="mt-1 block max-w-[32ch] truncate text-xs text-(--muted)"
                                title={lineDescriptions.join(' · ')}
                              >
                                {lineDescriptions.join(' · ')}
                              </span>
                            ) : null}
                          </TableCell>
                          <TableCell>{order.vendorName}</TableCell>
                          <TableCell className="font-mono text-xs text-(--muted)">
                            {warehousesById.get(order.warehouseId)?.name ?? order.warehouseId}
                          </TableCell>
                          <TableCell>{order.orderDate}</TableCell>
                          <TableCell>{order.expectedDate ?? '—'}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatCurrencyAmount(order.totalAmount, order.currencyCode)}
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex rounded-full bg-(--paper-2) px-2.5 py-1 text-[11px] font-medium text-(--ink-soft)">
                              {order.status.replaceAll('_', ' ')}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
