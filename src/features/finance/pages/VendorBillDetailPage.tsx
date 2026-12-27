import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  billStatusLabels,
  useBillFundingAccounts,
  useVendorBill,
  useVendorBillPayments,
} from '@/src/features/finance/api/vendorBills';
import {
  BillLoadError,
  VendorBillsAccess,
} from '@/src/features/finance/components/VendorBillsAccess';
import { formatCurrencyAmount } from '@/src/lib/format-currency';
import { RecordVendorBillPaymentDialog } from '@/src/features/finance/components/RecordVendorBillPaymentDialog';

type Props = Readonly<{ billId: string }>;

function VendorBillDetail({ billId }: Props) {
  const billQuery = useVendorBill(billId);
  const payments = useVendorBillPayments(billId, billQuery.isSuccess);
  const permissions = usePermissions();
  const canPay = permissions.isSuccess && permissions.data.permissions.includes('ap:pay');
  const [showPayment, setShowPayment] = useState(false);
  const fundingAccounts = useBillFundingAccounts(
    canPay && !!payments.data?.some((payment) => payment.fundingAccountId),
  );

  const backLink = (
    <Link to="/finance/ap/bills" className="text-sm underline underline-offset-4">
      All vendor bills
    </Link>
  );

  if (billQuery.isPending) {
    return (
      <div className="space-y-4">
        {backLink}
        <p role="status" className="flex items-center gap-2 text-sm">
          <Spinner className="size-4" /> Loading bill…
        </p>
      </div>
    );
  }

  if (billQuery.isError) {
    return (
      <div>
        {backLink}
        <BillLoadError
          error={billQuery.error}
          fallback="Could not load this bill."
          onRetry={() => void billQuery.refetch()}
        />
      </div>
    );
  }

  const bill = billQuery.data;
  const balance = Number((bill.totalAmount - bill.amountPaid).toFixed(4));
  const canRecordPayment =
    canPay && balance > 0 && (bill.status === 'APPROVED' || bill.status === 'PARTIALLY_PAID');
  const fundingAccountLabels = new Map(
    fundingAccounts.data?.map((account) => [account.id, `${account.code} · ${account.name}`]),
  );
  const amount = (value: number) => formatCurrencyAmount(value, bill.currencyCode);
  const details = [
    ['Bill date', bill.date],
    ['Due date', bill.dueDate],
    ['Reference', bill.referenceNumber || '—'],
    ['Subtotal', amount(bill.totalAmount - bill.taxAmount)],
    ['Tax', amount(bill.taxAmount)],
    ['Total', amount(bill.totalAmount)],
    ['Amount paid', amount(bill.amountPaid)],
    ['Outstanding balance', amount(balance)],
  ];

  return (
    <div className="w-full min-w-0 space-y-6">
      <header className="border-b border-(--rule) pb-6">
        {backLink}
        <h1 className="font-display mt-3 text-4xl font-light tracking-tight">{bill.billNumber}</h1>
        <p className="mt-2 text-sm text-(--ink-soft)">
          {bill.vendorName} · {billStatusLabels[bill.status] ?? bill.status}
        </p>
        {canRecordPayment && (
          <Button className="mt-3" type="button" onClick={() => setShowPayment(true)}>
            Record payment
          </Button>
        )}
      </header>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(250px,1fr)]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Bill lines</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Account</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bill.lines.map((line, index) => (
                <TableRow key={`${line.accountId}-${index}`}>
                  <TableCell>
                    {line.accountCode} · {line.accountName}
                  </TableCell>
                  <TableCell>{line.description || '—'}</TableCell>
                  <TableCell className="text-right tabular-nums">{amount(line.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Bill details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-(--rule)">
              {details.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2 text-sm">
                  <dt className="text-(--muted)">{label}</dt>
                  <dd className="text-right break-all tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Payment history</CardTitle>
        </CardHeader>
        {payments.isPending && (
          <p role="status" className="px-5 text-sm">
            Loading payments…
          </p>
        )}
        {payments.isError && (
          <BillLoadError
            error={payments.error}
            fallback="Could not load payment history."
            onRetry={() => void payments.refetch()}
          />
        )}
        {payments.isSuccess &&
          (payments.data.length === 0 ? (
            <p className="px-5 text-sm text-(--muted)">No payments recorded.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Paid from</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.data.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>{payment.paymentDate}</TableCell>
                    <TableCell className="capitalize">
                      {payment.paymentMethod.toLowerCase().replaceAll('_', ' ')}
                    </TableCell>
                    <TableCell>{payment.referenceNumber || '—'}</TableCell>
                    <TableCell>
                      {payment.fundingAccountId
                        ? (fundingAccountLabels.get(payment.fundingAccountId) ??
                          payment.fundingAccountId)
                        : '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {amount(payment.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ))}
      </Card>
      {showPayment && canPay && (
        <RecordVendorBillPaymentDialog
          key={billId}
          billId={billId}
          balance={balance}
          currencyCode={bill.currencyCode}
          onClose={() => setShowPayment(false)}
        />
      )}
    </div>
  );
}

export function VendorBillDetailPage({ billId }: Props) {
  return (
    <VendorBillsAccess>
      <VendorBillDetail billId={billId} />
    </VendorBillsAccess>
  );
}
