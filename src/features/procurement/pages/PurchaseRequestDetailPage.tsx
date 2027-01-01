import { useId, useState } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EmptyMessage } from '@/components/ui/empty';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { useWarehouses } from '@/src/features/inventory/api/warehouses';
import { getApiErrorMessage } from '@/src/lib/api-error';
import {
  usePurchaseRequest,
  usePurchaseRequestAction,
  type RequestAction,
} from '../api/purchaseOrders';
import { useVendors } from '../api/vendors';
import type { PurchaseRequestResponse } from '../types/purchaseOrders';

const actionLabels = {
  submit: 'Submit',
  approve: 'Approve',
  reject: 'Reject',
  cancel: 'Cancel request',
};

const RequestActions = ({
  request,
  permissions,
}: Readonly<{ request: PurchaseRequestResponse; permissions: readonly string[] }>) => {
  const [action, setAction] = useState<RequestAction>();
  const [reason, setReason] = useState('');
  const reasonId = useId();
  const mutation = usePurchaseRequestAction(request.id);
  const actions: RequestAction[] = [];
  if (permissions.includes('procurement:write')) {
    if (request.status === 'DRAFT') actions.push('submit');
    if (['DRAFT', 'SUBMITTED', 'APPROVED'].includes(request.status)) actions.push('cancel');
  }
  if (permissions.includes('procurement:approve') && request.status === 'SUBMITTED') {
    actions.push('approve', 'reject');
  }
  if (!actions.length && !action) return null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {actions.map((item) => (
          <Button
            key={item}
            variant="outline"
            onClick={() => {
              mutation.reset();
              setReason('');
              setAction(item);
            }}
          >
            {actionLabels[item]}
          </Button>
        ))}
      </div>
      {action && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !mutation.isPending) setAction(undefined);
          }}
        >
          <DialogContent>
            <DialogTitle>{actionLabels[action]}</DialogTitle>
            <DialogDescription>Update purchase request {request.prNumber}.</DialogDescription>
            <form
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (
                  mutation.isPending ||
                  !actions.includes(action) ||
                  (action === 'reject' && !reason.trim())
                )
                  return;
                mutation.mutate(
                  { action, reason: reason.trim() || undefined },
                  { onSuccess: () => setAction(undefined) },
                );
              }}
            >
              {action === 'reject' && (
                <Field>
                  <FieldLabel htmlFor={reasonId}>Rejection reason</FieldLabel>
                  <Textarea
                    id={reasonId}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    disabled={mutation.isPending}
                    required
                  />
                </Field>
              )}
              {mutation.isError && (
                <FieldError>
                  {getApiErrorMessage(mutation.error, 'The purchase request could not be updated.')}
                </FieldError>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={mutation.isPending}
                  onClick={() => setAction(undefined)}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  disabled={
                    mutation.isPending ||
                    !actions.includes(action) ||
                    (action === 'reject' && !reason.trim())
                  }
                >
                  {mutation.isPending ? 'Saving…' : actionLabels[action]}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

export const PurchaseRequestDetailPage = () => {
  const { requestId } = useParams({ from: '/protected/procurement/purchase-requests/$requestId' });
  const query = usePurchaseRequest(requestId);
  const access = usePermissions();
  const vendors = useVendors();
  const warehouses = useWarehouses();
  const request = query.data;

  return (
    <DashboardShell
      pageHeader={{
        title: request?.prNumber ?? 'Purchase request',
        description: 'Review requested items, routing details, and approval decisions.',
        actions: (
          <Button variant="outline" asChild>
            <Link to="/procurement/purchase-requests">Back to requests</Link>
          </Button>
        ),
      }}
    >
      {query.isPending && <p role="status">Loading purchase request…</p>}
      {query.isError && (
        <Card>
          <EmptyMessage action={{ label: 'Retry', onClick: () => void query.refetch() }}>
            {getApiErrorMessage(query.error, 'The purchase request could not be loaded.', {
              404: 'Purchase request not found.',
              403: 'You do not have permission to view this purchase request.',
            })}
          </EmptyMessage>
        </Card>
      )}
      {request && (
        <div className="grid gap-5">
          <Card className="gap-4 p-5">
            <h2 className="font-display text-xl">Request details</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt>Status</dt>
                <dd className="capitalize">{request.status.toLowerCase()}</dd>
              </div>
              <div>
                <dt>Requested by</dt>
                <dd>{request.requestedBy}</dd>
              </div>
              <div>
                <dt>Suggested vendor</dt>
                <dd>
                  {vendors.data?.find((item) => item.id === request.suggestedVendorId)?.name ??
                    request.suggestedVendorId ??
                    '—'}
                </dd>
              </div>
              <div>
                <dt>Receive-at warehouse</dt>
                <dd>
                  {warehouses.data?.find((item) => item.id === request.warehouseId)?.name ??
                    request.warehouseId ??
                    '—'}
                </dd>
              </div>
              <div>
                <dt>Justification</dt>
                <dd className="whitespace-pre-wrap">{request.justification ?? '—'}</dd>
              </div>
              {request.decidedAt && (
                <div>
                  <dt>Decision date</dt>
                  <dd>{new Date(request.decidedAt).toLocaleString()}</dd>
                </div>
              )}
              {request.decidedBy && (
                <div>
                  <dt>Decided by</dt>
                  <dd>{request.decidedBy}</dd>
                </div>
              )}
              {request.decisionReason && (
                <div>
                  <dt>Decision reason</dt>
                  <dd className="whitespace-pre-wrap">{request.decisionReason}</dd>
                </div>
              )}
              {request.convertedPurchaseOrderId && (
                <div>
                  <dt>Purchase order</dt>
                  <dd>
                    <Link
                      className="underline"
                      to="/procurement/purchase-orders/$purchaseOrderId"
                      params={{ purchaseOrderId: request.convertedPurchaseOrderId }}
                    >
                      View purchase order
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
            <RequestActions request={request} permissions={access.data?.permissions ?? []} />
          </Card>
          <Card className="gap-4 p-5">
            <h2 className="font-display text-xl">Line items</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Line</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Estimated unit cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {request.lines.map((line) => (
                  <TableRow key={line.id}>
                    <TableCell>{line.lineNumber}</TableCell>
                    <TableCell>
                      {line.productSku} · {line.productName}
                    </TableCell>
                    <TableCell>{line.description ?? '—'}</TableCell>
                    <TableCell>{line.quantity}</TableCell>
                    <TableCell>{line.estimatedUnitCost ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
};
