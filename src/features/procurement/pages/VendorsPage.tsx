import { useEffect } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Plus } from '@/components/ui/hugeicons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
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
import { useExportVendorsCsv, useVendors } from '@/src/features/procurement/api/vendors';
import type { VendorResponse } from '@/src/features/procurement/types/vendors';
import { toastApiError } from '@/src/lib/api-error';

function getVendorContact(vendor: VendorResponse) {
  return [vendor.contactName, vendor.contactEmail, vendor.contactPhone].filter(Boolean).join(' · ');
}

export function VendorsPage() {
  const vendorsQuery = useVendors();
  const { error, isError, refetch } = vendorsQuery;
  const exportMutation = useExportVendorsCsv();
  const vendors = [...(vendorsQuery.data ?? [])].sort((first, second) =>
    first.name.localeCompare(second.name),
  );

  useEffect(() => {
    const toastId = 'procurement-vendors-fetch-error';

    if (isError) {
      toastApiError(
        error,
        'Vendors could not be loaded. Check your connection and try again.',
        {
          403: 'You do not have permission to view vendors. Ask an administrator for ap:read access.',
        },
        {
          id: toastId,
          action: {
            label: 'Retry',
            onClick: () => {
              void refetch();
            },
          },
        },
      );
    } else {
      toast.dismiss(toastId);
    }
  }, [error, isError, refetch]);

  const exportCsv = () => {
    exportMutation.mutate(undefined, {
      onSuccess: () => toast.success('Vendor export downloaded'),
      onError: (error) =>
        toastApiError(
          error,
          'The vendor export could not be downloaded. Check your connection and try again.',
          {
            403: 'You do not have permission to export vendors. Ask an administrator for procurement:read access.',
          },
        ),
    });
  };

  const renderVendors = () => {
    if (vendorsQuery.isPending) {
      return (
        <div
          className="flex items-center justify-center gap-2 p-8 text-sm text-(--muted)"
          aria-live="polite"
        >
          <Spinner className="size-4 text-(--accent)" aria-label="Loading vendors" />
          <span>Loading vendors…</span>
        </div>
      );
    }

    if (vendorsQuery.isError && !vendorsQuery.data) {
      return (
        <div className="p-8 text-center text-sm text-(--muted)" role="alert">
          Vendor data is unavailable. Use the retry action in the notification to try again.
        </div>
      );
    }

    if (vendors.length === 0) {
      return (
        <div className="px-5 py-14 text-center">
          <h2 className="font-display text-2xl">No active vendors yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-(--muted)">
            Add a vendor to make it available for purchase requests and orders.
          </p>
          <Button
            asChild
            variant="pill-ghost"
            className="mt-5 bg-(--ink) text-(--paper) hover:bg-(--accent)"
          >
            <Link to="/procurement/vendors/new">
              <Plus size={15} aria-hidden="true" />
              Add vendor
            </Link>
          </Button>
        </div>
      );
    }

    return (
      <div className="w-full overflow-x-auto">
        <Table className="min-w-[720px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Vendor</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead className="text-right">Payment terms</TableHead>
              <TableHead>Default expense account</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vendors.map((vendor) => (
              <TableRow key={vendor.id}>
                <TableCell>
                  <Link
                    to="/procurement/vendors/$vendorId"
                    params={{ vendorId: vendor.id }}
                    className="block w-fit font-medium text-(--ink) underline decoration-transparent underline-offset-4 transition-colors hover:text-(--accent) hover:decoration-current focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink)"
                  >
                    {vendor.name}
                  </Link>
                </TableCell>
                <TableCell className="max-w-[42ch] truncate text-(--ink-soft)">
                  {getVendorContact(vendor) || '—'}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  {vendor.paymentTermDays} {vendor.paymentTermDays === 1 ? 'day' : 'days'}
                </TableCell>
                <TableCell className="font-mono text-xs text-(--muted)">
                  {vendor.defaultExpenseAccountId ?? '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  };

  return (
    <DashboardShell>
      <div className="w-full">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-5 border-b border-(--rule) pb-6">
          <div>
            <p className="mb-2 font-mono text-[10px] tracking-[0.14em] text-(--muted) uppercase">
              Procurement
            </p>
            <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
              Vendors
            </h1>
            <p className="mt-2.5 text-[15px] text-(--ink-soft)">
              Manage the suppliers available to your organization.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="pill-ghost"
              className="border border-(--rule)"
              onClick={exportCsv}
              disabled={exportMutation.isPending}
            >
              {exportMutation.isPending ? (
                <Spinner className="size-4 text-current" aria-label="Exporting vendors" />
              ) : null}
              {exportMutation.isPending ? 'Exporting…' : 'Export CSV'}
            </Button>
            <Button
              asChild
              variant="pill-ghost"
              className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
            >
              <Link to="/procurement/vendors/new">
                <Plus size={15} aria-hidden="true" />
                Add vendor
              </Link>
            </Button>
          </div>
        </header>

        <Card className="overflow-hidden">
          <CardHeader className="border-b border-(--rule) px-5 py-4 sm:px-6">
            <h2 className="font-display text-lg font-[380]">Active vendors</h2>
            <p className="text-sm text-(--ink-soft)">
              {vendorsQuery.isPending
                ? 'Loading vendors…'
                : `${vendors.length} ${vendors.length === 1 ? 'vendor' : 'vendors'} available for procurement.`}
            </p>
          </CardHeader>
          <CardContent className="p-0">{renderVendors()}</CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
