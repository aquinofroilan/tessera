import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Card } from '@/components/ui/card';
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
  const [status, setStatus] = useState('');
  const [vendor, setVendor] = useState('');
  const entries = bills.data ?? [];
  const vendors = [...new Set(entries.map((bill) => bill.vendorName))].sort((a, b) =>
    a.localeCompare(b),
  );
  const visibleBills = entries
    .filter(
      (bill) => (!status || bill.status === status) && (!vendor || bill.vendorName === vendor),
    )
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        b.billNumber.localeCompare(a.billNumber, undefined, { numeric: true }),
    );
  const selectClass = 'h-9 rounded-md border border-(--rule) bg-(--card) px-3 text-sm';

  return (
    <div className="w-full min-w-0">
      <header className="mb-7 border-b border-(--rule) pb-6">
        <p className="mb-2 text-sm text-(--muted)">Accounts Payable</p>
        <h1 className="font-display text-4xl font-light tracking-tight">Vendor bills</h1>
      </header>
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
            <label className="grid gap-1 text-sm">
              Status
              <select
                value={status}
                className={selectClass}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="">All statuses</option>
                {Object.entries(billStatusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid min-w-0 gap-1 text-sm">
              Vendor
              <select
                value={vendor}
                className={selectClass}
                onChange={(event) => setVendor(event.target.value)}
              >
                <option value="">All vendors</option>
                {vendors.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {visibleBills.length === 0 ? (
            <p role="status" className="p-5 text-sm text-(--muted)">
              {entries.length === 0 ? 'No vendor bills yet.' : 'No bills match these filters.'}
            </p>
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
