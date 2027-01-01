import { useId, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyMessage } from '@/components/ui/empty';
import { Field, FieldLabel } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { usePurchaseRequests } from '../api/purchaseOrders';
import type { PurchaseRequestResponse } from '../types/purchaseOrders';

const statuses = ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'CONVERTED', 'CANCELLED'] as const;
type RequestStatus = PurchaseRequestResponse['status'];

export const PurchaseRequestsPage = () => {
  const statusId = useId();
  const [status, setStatus] = useState<RequestStatus>();
  const access = usePermissions();
  const requests = usePurchaseRequests(status);
  const ordered = [...(requests.data ?? [])].sort(
    (first, second) =>
      (second.createdAt ?? '').localeCompare(first.createdAt ?? '') ||
      second.id.localeCompare(first.id),
  );

  return (
    <DashboardShell
      pageHeader={{
        title: 'Purchase requests',
        description: 'Request products for purchasing and track their approval status.',
        actions: access.data?.permissions.includes('procurement:write') && (
          <Button asChild>
            <Link to="/procurement/purchase-requests/new">Create purchase request</Link>
          </Button>
        ),
      }}
    >
      <Card className="gap-4 p-5">
        <Field className="sm:max-w-52">
          <FieldLabel htmlFor={statusId}>Status</FieldLabel>
          <Select
            value={status ?? 'ALL'}
            onValueChange={(value) => setStatus(statuses.find((item) => item === value))}
          >
            <SelectTrigger id={statusId}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              {statuses.map((item) => (
                <SelectItem key={item} value={item}>
                  {item.toLowerCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {requests.isPending && <p role="status">Loading purchase requests…</p>}
        {requests.isError && (
          <EmptyMessage action={{ label: 'Retry', onClick: () => void requests.refetch() }}>
            {getApiErrorMessage(requests.error, 'Purchase requests could not be loaded.', {
              403: 'You do not have permission to view purchase requests.',
            })}
          </EmptyMessage>
        )}
        {requests.isSuccess && !ordered.length && (
          <EmptyMessage>No purchase requests match this filter.</EmptyMessage>
        )}
        {ordered.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Request</TableHead>
                <TableHead>Justification</TableHead>
                <TableHead>Lines</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ordered.map((request) => (
                <TableRow key={request.id}>
                  <TableCell>
                    <Link
                      className="underline underline-offset-4"
                      to="/procurement/purchase-requests/$requestId"
                      params={{ requestId: request.id }}
                    >
                      {request.prNumber}
                    </Link>
                  </TableCell>
                  <TableCell>{request.justification ?? '—'}</TableCell>
                  <TableCell>{request.lines.length}</TableCell>
                  <TableCell className="capitalize">{request.status.toLowerCase()}</TableCell>
                  <TableCell>
                    {request.createdAt ? new Date(request.createdAt).toLocaleDateString() : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </DashboardShell>
  );
};
