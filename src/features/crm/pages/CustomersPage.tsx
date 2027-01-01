import { EmptyMessage } from '@/components/ui/empty';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { type CrmScope, useCrmCustomers } from '@/src/features/crm/api/crm';
import {
  CustomerDialog,
  type CustomerDialogSelection,
  customerSegmentLabel,
} from '@/src/features/crm/components/CustomerDialog';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { CsvIoActions } from '@/src/features/integrations/components/CsvIoActions';
import { getApiErrorMessage } from '@/src/lib/api-error';

const pageHeader = {
  title: 'Customers',
  description: 'Manage customer records used for opportunities, sales, and billing.',
};

const CustomerDirectory = ({
  scope,
  canWrite,
}: Readonly<{ scope: CrmScope; canWrite: boolean }>) => {
  const customers = useCrmCustomers(scope, true);
  const [selection, setSelection] = useState<CustomerDialogSelection | null>(null);
  const activeCustomers = (customers.data ?? [])
    .filter((customer) => customer.isActive)
    .sort((first, second) => first.name.localeCompare(second.name));

  let content;
  if (customers.isPending) {
    content = (
      <CardContent>
        <p role="status" className="flex items-center gap-2 text-sm">
          <Spinner className="size-4" /> Loading customers…
        </p>
      </CardContent>
    );
  } else if (customers.isError) {
    content = (
      <CardContent role="alert" className="flex flex-wrap items-center gap-3 text-sm">
        {getApiErrorMessage(customers.error, 'Could not load customers.')}
        <Button type="button" variant="pill-ghost" onClick={() => void customers.refetch()}>
          Retry
        </Button>
      </CardContent>
    );
  } else if (!activeCustomers.length) {
    content = (
      <CardContent className="py-6">
        <EmptyMessage>No active customers.</EmptyMessage>
      </CardContent>
    );
  } else {
    content = (
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Segment</TableHead>
              <TableHead>Payment terms</TableHead>
              {canWrite && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {activeCustomers.map((customer) => (
              <TableRow key={customer.id}>
                <TableCell className="font-medium whitespace-normal">{customer.name}</TableCell>
                <TableCell className="whitespace-normal">
                  {customer.contactName || '—'}
                  {customer.contactEmail && (
                    <p className="text-xs text-(--muted)">{customer.contactEmail}</p>
                  )}
                  {customer.contactPhone && (
                    <p className="text-xs text-(--muted)">{customer.contactPhone}</p>
                  )}
                </TableCell>
                <TableCell>{customerSegmentLabel(customer.customerSegment)}</TableCell>
                <TableCell>{customer.paymentTermDays} days</TableCell>
                {canWrite && (
                  <TableCell>
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="pill-ghost"
                        aria-label={'Edit ' + customer.name}
                        onClick={() => setSelection({ mode: 'edit', customer })}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="pill-ghost"
                        aria-label={'Deactivate ' + customer.name}
                        onClick={() => setSelection({ mode: 'deactivate', customer })}
                      >
                        Deactivate
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    );
  }

  return (
    <DashboardShell
      pageHeader={{
        ...pageHeader,
        actions: (
          <>
            <CsvIoActions entity="customers" label="customers" importable />
            {canWrite && (
              <Button type="button" onClick={() => setSelection({ mode: 'create' })}>
                Add customer
              </Button>
            )}
          </>
        ),
      }}
    >
      <Card className="min-w-0 overflow-hidden">{content}</Card>
      {canWrite && selection && (
        <CustomerDialog scope={scope} selection={selection} onClose={() => setSelection(null)} />
      )}
    </DashboardShell>
  );
};

export const CustomersPage = () => {
  const access = usePermissions();
  const session = useAuthStore((state) => state.sessionVersion);
  const organizationId = access.data?.organizationId;
  const permissions = access.data?.permissions ?? [];
  if (organizationId && permissions.includes('ar:read')) {
    return (
      <CustomerDirectory
        key={session + ':' + organizationId}
        scope={{ session, organizationId }}
        canWrite={permissions.includes('ar:create')}
      />
    );
  }

  let content;
  if (access.isPending) {
    content = (
      <p role="status" className="flex items-center gap-2 text-sm">
        <Spinner className="size-4" /> Checking customer access…
      </p>
    );
  } else if (access.isError) {
    content = (
      <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
        Could not check customer access.
        <Button type="button" variant="pill-ghost" onClick={() => void access.refetch()}>
          Retry
        </Button>
      </div>
    );
  } else {
    content = (
      <p role="alert" className="text-sm">
        Accounts Receivable read access is required to view customers.
      </p>
    );
  }

  return <DashboardShell pageHeader={pageHeader}>{content}</DashboardShell>;
};
