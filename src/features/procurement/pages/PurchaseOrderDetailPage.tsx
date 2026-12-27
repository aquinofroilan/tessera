import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Check, X } from '@/components/ui/hugeicons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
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
import { ReceivePurchaseOrderDialog } from '@/src/features/procurement/components/ReceivePurchaseOrderDialog';
import { PurchaseOrderBillDialog } from '@/src/features/procurement/components/PurchaseOrderBillDialog';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { useWarehouse } from '@/src/features/inventory/api/warehouses';
import {
  usePurchaseOrder,
  usePurchaseOrderAction,
} from '@/src/features/procurement/api/purchaseOrders';
import { toastApiError } from '@/src/lib/api-error';
import { formatCurrencyAmount } from '@/src/lib/format-currency';

type PurchaseOrderDetailPageProps = Readonly<{
  purchaseOrderId: string;
}>;

type ConfirmAction = 'close' | 'cancel';

function DetailItem({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="grid gap-1 border-b border-(--rule) py-3 last:border-b-0 sm:grid-cols-[150px_1fr] sm:gap-4">
      <dt className="text-sm text-(--muted)">{label}</dt>
      <dd className="min-w-0 text-sm text-(--ink)">{children}</dd>
    </div>
  );
}

function formatDate(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export function PurchaseOrderDetailPage({ purchaseOrderId }: PurchaseOrderDetailPageProps) {
  const orderQuery = usePurchaseOrder(purchaseOrderId);
  const { error: orderError, isError: orderIsError, refetch: refetchOrder } = orderQuery;
  const order = orderQuery.data;
  const warehouseQuery = useWarehouse(order?.warehouseId ?? '');
  const {
    error: warehouseError,
    isError: warehouseIsError,
    refetch: refetchWarehouse,
  } = warehouseQuery;
  const actionMutation = usePurchaseOrderAction();
  const permissions = usePermissions();
  const [receivingId, setReceivingId] = useState<string | null>(null);
  const [billingId, setBillingId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  useEffect(() => {
    const toastId = `procurement-purchase-order-detail-${purchaseOrderId}`;
    if (orderIsError) {
      toastApiError(
        orderError,
        'Purchase-order details could not be loaded. Check your connection and try again.',
        {
          403: 'You do not have permission to view purchase orders. Ask an administrator for procurement:read access.',
        },
        {
          id: toastId,
          action: { label: 'Retry', onClick: () => void refetchOrder() },
        },
      );
    } else {
      toast.dismiss(toastId);
    }
  }, [orderError, orderIsError, purchaseOrderId, refetchOrder]);

  useEffect(() => {
    const toastId = `procurement-purchase-order-warehouse-${purchaseOrderId}`;
    if (warehouseIsError) {
      toastApiError(
        warehouseError,
        'Warehouse details could not be loaded. The warehouse ID remains available below.',
        {
          403: 'You do not have permission to view warehouses. Ask an administrator for inventory:read access.',
        },
        {
          id: toastId,
          action: { label: 'Retry', onClick: () => void refetchWarehouse() },
        },
      );
    } else {
      toast.dismiss(toastId);
    }
  }, [purchaseOrderId, refetchWarehouse, warehouseError, warehouseIsError]);

  const canReceive =
    (order?.status === 'APPROVED' || order?.status === 'PARTIALLY_RECEIVED') &&
    order.lines.some((line) => line.quantity > line.receivedQuantity);
  const canBill =
    (order?.status === 'PARTIALLY_RECEIVED' || order?.status === 'RECEIVED') &&
    order.lines.some((line) => line.receivedQuantity > line.billedQuantity);
  const canPreviewBill =
    permissions.isSuccess && permissions.data.permissions.includes('procurement:read');
  const canGenerateBill =
    permissions.isSuccess && permissions.data.permissions.includes('procurement:receive');
  const actionsPending = orderQuery.isFetching || orderQuery.isError || actionMutation.isPending;
  const allBilled =
    order &&
    order.lines.length > 0 &&
    order.lines.every((line) => line.billedQuantity === line.quantity);
  // Older PO responses have only the per-line quantities.
  const billingStatus =
    order?.billingStatus ??
    (allBilled
      ? 'FULLY_BILLED'
      : order?.lines.some((line) => line.billedQuantity > 0)
        ? 'PARTIALLY_BILLED'
        : 'UNBILLED');
  const canClose =
    order?.status === 'RECEIVED' &&
    billingStatus === 'FULLY_BILLED' &&
    allBilled &&
    order.lines.every((line) => line.receivedQuantity === line.quantity);

  const canCancel =
    (order?.status === 'DRAFT' || order?.status === 'APPROVED') &&
    !order.receivedAt &&
    order.lines.every((line) => line.receivedQuantity === 0 && line.billedQuantity === 0);
  const cancelDisabled = !canCancel || actionsPending;
  const closeDisabled = !canClose || actionsPending;

  const runAction = (action: 'approve' | ConfirmAction) => {
    if (!order || (action === 'cancel' && cancelDisabled) || (action === 'close' && closeDisabled))
      return;
    actionMutation.mutate(
      { id: order.id, action },
      {
        onSuccess: (updatedOrder) => {
          toast.success(
            action === 'approve'
              ? 'Purchase order approved'
              : action === 'close'
                ? 'Purchase order closed'
                : 'Purchase order cancelled',
            {
              description: `${updatedOrder.poNumber} is now ${updatedOrder.status.toLowerCase()}.`,
            },
          );
          setConfirmAction(null);
        },
        onError: (error) => {
          if (action !== 'approve') {
            setConfirmAction(null);
            void refetchOrder();
          }
          toastApiError(
            error,
            action === 'approve'
              ? 'The purchase order could not be approved. You can retry without losing this order.'
              : `Could not confirm ${action === 'cancel' ? 'cancellation' : 'closure'}. Check the latest order status before retrying.`,
            {
              403:
                action === 'approve'
                  ? 'You do not have permission to approve purchase orders. Ask an administrator for procurement:approve access.'
                  : 'You do not have permission to change purchase orders. Ask an administrator for procurement:write access.',
            },
          );
        },
      },
    );
  };

  return (
    <DashboardShell>
      {orderQuery.isPending ? (
        <div
          className="flex w-full items-center justify-center gap-2 p-12 text-sm text-(--muted)"
          aria-live="polite"
        >
          <Spinner className="size-4 text-(--accent)" aria-label="Loading purchase order" />
          <span>Loading purchase order…</span>
        </div>
      ) : !order ? (
        <div className="w-full rounded-xl border border-(--rule) bg-(--card) p-8 text-center">
          <p className="text-sm text-(--muted)" role="alert">
            Purchase-order data is unavailable. Use the retry action in the notification.
          </p>
          <Button asChild variant="pill-ghost" className="mt-4 border border-(--rule)">
            <Link to="/procurement/purchase-orders">View purchase orders</Link>
          </Button>
        </div>
      ) : (
        <div className="w-full">
          <header className="mb-7 flex flex-wrap items-end justify-between gap-5 border-b border-(--rule) pb-6">
            <div>
              <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
                {order.poNumber}
              </h1>
              <p className="mt-2.5 text-[15px] text-(--ink-soft)">
                {order.vendorName} · {order.orderDate}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded-full bg-(--paper-2) px-2.5 py-1 text-xs font-medium text-(--ink-soft)">
                {order.status.replaceAll('_', ' ')}
              </span>
              {order.status === 'DRAFT' ? (
                <Button
                  asChild
                  type="button"
                  variant="pill-ghost"
                  className="border border-(--rule)"
                >
                  <Link
                    to="/procurement/purchase-orders/$purchaseOrderId/edit"
                    params={{ purchaseOrderId: order.id }}
                  >
                    Edit draft
                  </Link>
                </Button>
              ) : null}
              {order.status === 'DRAFT' ? (
                <Button
                  type="button"
                  variant="pill-ghost"
                  className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
                  onClick={() => runAction('approve')}
                  disabled={actionMutation.isPending}
                >
                  {actionMutation.isPending ? (
                    <Spinner
                      className="size-4 text-current"
                      aria-label="Approving purchase order"
                    />
                  ) : (
                    <Check size={15} aria-hidden="true" />
                  )}
                  Approve
                </Button>
              ) : null}
              {canReceive && (
                <Button
                  type="button"
                  variant="pill-ghost"
                  className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
                  disabled={actionsPending}
                  onClick={() => setReceivingId(order.id)}
                >
                  Receive items
                </Button>
              )}
              {receivingId === order.id && (
                <ReceivePurchaseOrderDialog
                  order={order}
                  disabled={!canReceive || actionsPending}
                  onClose={() => setReceivingId(null)}
                />
              )}
              {canBill && canPreviewBill && (
                <Button
                  type="button"
                  variant="pill-ghost"
                  className="border border-(--rule)"
                  disabled={actionsPending}
                  onClick={() => setBillingId(order.id)}
                >
                  Review bill
                </Button>
              )}
              {billingId === order.id && (
                <PurchaseOrderBillDialog
                  order={order}
                  canGenerate={canGenerateBill}
                  canViewBill={permissions.data?.permissions.includes('ap:read') ?? false}
                  onClose={() => setBillingId(null)}
                />
              )}
              {canClose ? (
                <Button
                  type="button"
                  variant="pill-ghost"
                  className="border border-(--rule)"
                  onClick={() => setConfirmAction('close')}
                  disabled={closeDisabled}
                >
                  <Check size={15} aria-hidden="true" />
                  Close order
                </Button>
              ) : null}
              {canCancel ? (
                <Button
                  type="button"
                  variant="pill-ghost"
                  className="border border-(--rule) text-(--accent-deep)"
                  onClick={() => setConfirmAction('cancel')}
                  disabled={cancelDisabled}
                >
                  <X size={15} aria-hidden="true" />
                  Cancel order
                </Button>
              ) : null}
              <Button asChild variant="pill-ghost" className="border border-(--rule)">
                <Link to="/procurement/purchase-orders">All purchase orders</Link>
              </Button>
            </div>
          </header>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>Ordered lines</CardTitle>
                <CardDescription>
                  Ordered, received, and billed quantities are shown as returned by the purchasing
                  service.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="w-full overflow-x-auto">
                  <Table className="min-w-[760px]">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Product</TableHead>
                        <TableHead className="text-right">Ordered</TableHead>
                        <TableHead className="text-right">Received</TableHead>
                        <TableHead className="text-right">Billed</TableHead>
                        <TableHead className="text-right">Unit cost</TableHead>
                        <TableHead className="text-right">Line total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {order.lines.map((line) => (
                        <TableRow key={line.id}>
                          <TableCell>
                            <span className="font-medium">{line.productName}</span>
                            <span className="mt-0.5 block font-mono text-xs text-(--muted)">
                              {line.productSku}
                            </span>
                            {line.description ? (
                              <span className="mt-1 block text-xs text-(--ink-soft)">
                                {line.description}
                              </span>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{line.quantity}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {line.receivedQuantity}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {line.billedQuantity}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatCurrencyAmount(line.unitCost, order.currencyCode)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatCurrencyAmount(line.lineTotal, order.currencyCode)}
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow className="bg-(--paper-2)/60 font-medium">
                        <TableCell colSpan={4} className="text-left">
                          <span>Order total</span>
                        </TableCell>
                        <TableCell aria-hidden="true" />
                        <TableCell className="text-right tabular-nums">
                          {formatCurrencyAmount(order.totalAmount, order.currencyCode)}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Order details</CardTitle>
                <CardDescription>Vendor, delivery, and lifecycle information.</CardDescription>
              </CardHeader>
              <CardContent>
                <dl>
                  <DetailItem label="Vendor">{order.vendorName}</DetailItem>
                  <DetailItem label="Billing">
                    {
                      {
                        UNBILLED: 'Unbilled',
                        PARTIALLY_BILLED: 'Partially billed',
                        FULLY_BILLED: 'Fully billed',
                      }[billingStatus]
                    }
                    {order.status === 'RECEIVED' && !canClose && (
                      <p className="mt-1 text-xs text-(--muted)">
                        Every line must be fully received and billed before you can close this
                        order.
                      </p>
                    )}
                  </DetailItem>
                  <DetailItem label="Warehouse">
                    {warehouseQuery.data?.name ?? order.warehouseId}
                    {warehouseQuery.data?.code ? (
                      <span className="ml-2 font-mono text-xs text-(--muted)">
                        {warehouseQuery.data.code}
                      </span>
                    ) : null}
                  </DetailItem>
                  <DetailItem label="Order date">{order.orderDate}</DetailItem>
                  <DetailItem label="Expected date">{order.expectedDate ?? '—'}</DetailItem>
                  <DetailItem label="Reference">{order.referenceNumber ?? '—'}</DetailItem>
                  <DetailItem label="Approved">{formatDate(order.approvedAt)}</DetailItem>
                  <DetailItem label="Received">{formatDate(order.receivedAt)}</DetailItem>
                  <DetailItem label="Cancelled">{formatDate(order.cancelledAt)}</DetailItem>
                  <DetailItem label="Created">{formatDate(order.createdAt)}</DetailItem>
                </dl>
              </CardContent>
            </Card>
          </div>

          <Dialog
            open={confirmAction !== null}
            onOpenChange={(open) => {
              if (!open && !actionMutation.isPending) setConfirmAction(null);
            }}
          >
            <DialogContent>
              <div className="grid gap-1.5 pr-7">
                <DialogTitle className="font-display text-2xl font-normal">
                  {confirmAction === 'close' ? 'Close purchase order?' : 'Cancel purchase order?'}
                </DialogTitle>
                <DialogDescription>
                  {confirmAction === 'close'
                    ? canClose
                      ? `All items on ${order.poNumber} have been received and billed. Closing the order prevents further billing and leaves inventory and journals unchanged.`
                      : `${order.poNumber} is no longer eligible for closure. Check the latest order details.`
                    : !canCancel
                      ? `${order.poNumber} is no longer eligible for cancellation. Check the latest order details.`
                      : order.status === 'APPROVED'
                        ? `Cancelling ${order.poNumber} will release its outstanding commitment. This cannot be undone.`
                        : `Cancel draft ${order.poNumber}? No journal entry will be created. This cannot be undone.`}
                </DialogDescription>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="pill-ghost"
                  className="border border-(--rule)"
                  onClick={() => setConfirmAction(null)}
                  disabled={actionMutation.isPending}
                >
                  Keep order
                </Button>
                <Button
                  type="button"
                  variant="pill-ghost"
                  className={
                    confirmAction === 'cancel'
                      ? 'bg-(--accent) text-(--paper) hover:bg-(--accent-deep)'
                      : 'bg-(--ink) text-(--paper) hover:bg-(--accent)'
                  }
                  onClick={() => {
                    if (confirmAction) runAction(confirmAction);
                  }}
                  disabled={
                    actionMutation.isPending ||
                    confirmAction === null ||
                    (confirmAction === 'cancel' && cancelDisabled) ||
                    (confirmAction === 'close' && closeDisabled)
                  }
                >
                  {actionMutation.isPending ? (
                    <Spinner className="size-4 text-current" aria-label="Updating purchase order" />
                  ) : null}
                  {actionMutation.isPending
                    ? 'Updating…'
                    : confirmAction === 'close'
                      ? 'Close order'
                      : 'Cancel order'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </DashboardShell>
  );
}
