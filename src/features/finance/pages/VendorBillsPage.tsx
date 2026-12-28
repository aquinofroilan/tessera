import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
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
import { billStatusLabels, useVendorBills } from '@/src/features/finance/api/vendorBills';
import {
  BillLoadError,
  VendorBillsAccess,
} from '@/src/features/finance/components/VendorBillsAccess';
import { formatCurrencyAmount } from '@/src/lib/format-currency';

function VendorBillList() {
  const bills = useVendorBills();
  const [status, setStatus] = useState('all');
  const [vendor, setVendor] = useState('all');
  const entries = bills.data ?? [];
  const vendors = [...new Set(entries.map((bill) => bill.vendorName))].sort((a, b) =>
    a.localeCompare(b),
  );
  const visibleBills = entries
    .filter(
      (bill) =>
        (status === 'all' || bill.status === status) &&
        (vendor === 'all' || vendor === `vendor:${bill.vendorName}`),
    )
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        b.billNumber.localeCompare(a.billNumber, undefined, { numeric: true }),
    );

  return (
    <div className="w-full min-w-0">
      <DashboardShell.Header
        title="Vendor bills"
        description="Review supplier invoices, track outstanding balances, and view payment history."
      />
      {bills.isPending && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Spinner className="size-4" /> Loading vendor bills…
        </p>
      )}
      {bills.isError && (
        <BillLoadError
          error={bills.error}
          fallback="Could not load vendor bills."
          onRetry={() => void bills.refetch()}
        />
      )}
      {bills.isSuccess && (
        <Card className="min-w-0 gap-0 overflow-hidden py-0">
          <div className="flex flex-wrap gap-4 border-b border-(--rule) p-4">
            <div className="grid gap-1.5">
              <Label htmlFor="vendor-bill-status-filter">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger id="vendor-bill-status-filter" className="min-w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {Object.entries(billStatusLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid w-56 max-w-full min-w-0 gap-1.5">
              <Label htmlFor="vendor-bill-vendor-filter">Vendor</Label>
              <Select value={vendor} onValueChange={setVendor}>
                <SelectTrigger id="vendor-bill-vendor-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All vendors</SelectItem>
                  {vendors.map((name) => (
                    <SelectItem key={name} value={`vendor:${name}`}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {visibleBills.length === 0 ? (
            <CardContent className="pt-5">
              <p role="status" className="text-sm text-(--muted)">
                {entries.length === 0 ? 'No vendor bills yet.' : 'No bills match these filters.'}
              </p>
            </CardContent>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bill</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Bill date</TableHead>
                  <TableHead>Due date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleBills.map((bill) => (
                  <TableRow key={bill.id}>
                    <TableCell>
                      <Link
                        to="/finance/ap/bills/$billId"
                        params={{ billId: bill.id }}
                        className="font-medium underline underline-offset-4"
                      >
                        {bill.billNumber}
                      </Link>
                    </TableCell>
                    <TableCell>{bill.vendorName}</TableCell>
                    <TableCell>{bill.date}</TableCell>
                    <TableCell>{bill.dueDate}</TableCell>
                    <TableCell>{billStatusLabels[bill.status] ?? bill.status}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrencyAmount(bill.totalAmount, bill.currencyCode)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrencyAmount(bill.amountPaid, bill.currencyCode)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}
    </div>
  );
}

export function VendorBillsPage() {
  return (
    <VendorBillsAccess>
      <VendorBillList />
    </VendorBillsAccess>
  );
}
