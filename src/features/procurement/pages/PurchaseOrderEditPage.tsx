import { useEffect } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { usePurchaseOrder } from '@/src/features/procurement/api/purchaseOrders';
import { PurchaseOrderForm } from '@/src/features/procurement/components/PurchaseOrderForm';
import { toastApiError } from '@/src/lib/api-error';

type PurchaseOrderEditPageProps = Readonly<{
  purchaseOrderId: string;
}>;

export function PurchaseOrderEditPage({ purchaseOrderId }: PurchaseOrderEditPageProps) {
  const orderQuery = usePurchaseOrder(purchaseOrderId);
  const { error, isError, refetch } = orderQuery;
  const order = orderQuery.data;

  useEffect(() => {
    const toastId = `procurement-purchase-order-edit-${purchaseOrderId}`;
    if (isError) {
      toastApiError(
        error,
        'Purchase-order details could not be loaded. Check your connection and try again.',
        {
          403: 'You do not have permission to view purchase orders. Ask an administrator for procurement:read access.',
        },
        {
          id: toastId,
          action: { label: 'Retry', onClick: () => void refetch() },
        },
      );
    } else {
      toast.dismiss(toastId);
    }
  }, [error, isError, purchaseOrderId, refetch]);

  if (orderQuery.isPending) {
    return (
      <DashboardShell>
        <div
          className="flex w-full items-center justify-center gap-2 p-12 text-sm text-(--muted)"
          aria-live="polite"
        >
          <Spinner className="size-4 text-(--accent)" aria-label="Loading purchase order" />
          <span>Loading purchase order…</span>
        </div>
      </DashboardShell>
    );
  }

  if (!order) {
    return (
      <DashboardShell>
        <div className="w-full rounded-xl border border-(--rule) bg-(--card) p-8 text-center">
          <p className="text-sm text-(--muted)" role="alert">
            Purchase-order data is unavailable. Use the retry action in the notification.
          </p>
          <Button asChild variant="pill-ghost" className="mt-4 border border-(--rule)">
            <Link to="/procurement/purchase-orders">View purchase orders</Link>
          </Button>
        </div>
      </DashboardShell>
    );
  }

  if (order.status !== 'DRAFT') {
    return (
      <DashboardShell>
        <div className="w-full rounded-xl border border-(--rule) bg-(--card) p-8 text-center">
          <p className="text-sm text-(--muted)" role="alert">
            Only draft purchase orders can be edited. This order is {order.status.toLowerCase()}.
          </p>
          <Button asChild variant="pill-ghost" className="mt-4 border border-(--rule)">
            <Link
              to="/procurement/purchase-orders/$purchaseOrderId"
              params={{ purchaseOrderId: order.id }}
            >
              Back to purchase order
            </Link>
          </Button>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      pageHeader={{
        title: 'Edit purchase order',
        description: `Update the details and lines on draft ${order.poNumber}.`,
        actions: (
          <Button asChild variant="pill-ghost" className="border border-(--rule)">
            <Link
              to="/procurement/purchase-orders/$purchaseOrderId"
              params={{ purchaseOrderId: order.id }}
            >
              Back to purchase order
            </Link>
          </Button>
        ),
      }}
    >
      <div className="w-full max-w-5xl">
        <PurchaseOrderForm key={order.id} purchaseOrder={order} />
      </div>
    </DashboardShell>
  );
}
