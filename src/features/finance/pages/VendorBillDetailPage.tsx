import { EmptyMessage } from '@/components/ui/empty';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { DetailSkeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { TaxGroupSelector } from '@/src/features/inventory/components/TaxGroupSelector';
import { useTaxGroups } from '@/src/features/finance/api/taxGroups';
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
  useApproveVendorBill,
  useBillFundingAccounts,
  useUpdateSupplierInvoiceNumber,
  useUpdateVendorBillTaxGroup,
  useVendorBill,
  useVendorBillPayments,
} from '@/src/features/finance/api/vendorBills';
import {
  BillLoadError,
  VendorBillsAccess,
} from '@/src/features/finance/components/VendorBillsAccess';
import { formatCurrencyAmount } from '@/src/lib/format-currency';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { RecordVendorBillPaymentDialog } from '@/src/features/finance/components/RecordVendorBillPaymentDialog';

type Props = Readonly<{ billId: string }>;

function VendorBillDetail({ billId }: Props) {
  const billQuery = useVendorBill(billId);
  const payments = useVendorBillPayments(billId, billQuery.isSuccess);
  const permissions = usePermissions();
  const canPay = permissions.isSuccess && permissions.data.permissions.includes('ap:pay');
  const canApprove = permissions.isSuccess && permissions.data.permissions.includes('ap:approve');
  const [showPayment, setShowPayment] = useState(false);
  const [showApproval, setShowApproval] = useState(false);
  const approval = useApproveVendorBill(billId);
  const taxUpdate = useUpdateVendorBillTaxGroup(billId);
  const invoiceUpdate = useUpdateSupplierInvoiceNumber(billId);
  const [invoiceInput, setInvoiceInput] = useState<string>();
  const [taxSelection, setTaxSelection] = useState<string>();
  const canReadTax = permissions.isSuccess && permissions.data.permissions.includes('tax:read');
  const canEditTax = canReadTax && permissions.data?.permissions.includes('ap:create');
  const taxGroups = useTaxGroups(
    { activeOnly: false },
    canReadTax && Boolean(billQuery.data?.lines.some((line) => line.taxGroupId)),
  );
  const fundingAccounts = useBillFundingAccounts(
    canPay && !!payments.data?.some((payment) => payment.fundingAccountId),
  );

  const backLink = (
    <Breadcrumb aria-label="Vendor bill breadcrumb">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild className="underline underline-offset-4">
            <Link to="/finance/ap/bills">Vendor bills</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Bill details</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );

  if (billQuery.isPending) {
    return (
      <div className="space-y-4">
        {backLink}
        <Card>
          <DetailSkeleton label="Loading bill…" />
        </Card>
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
  const canEditInvoice =
    bill.status === 'DRAFT' && permissions.data?.permissions.includes('ap:create');
  const savedInvoice = bill.supplierInvoiceNumber ?? '';
  const invoiceNumber = invoiceInput ?? savedInvoice;
  const hasUnsavedInvoice = canEditInvoice && invoiceNumber.trim() !== savedInvoice;
  const savedTaxGroup = bill.taxGroupId ?? '';
  const selectedTaxGroup = taxSelection ?? savedTaxGroup;
  const hasUnsavedTax = canEditTax && selectedTaxGroup !== savedTaxGroup;
  const balance = Number((bill.totalAmount - bill.amountPaid).toFixed(4));
  const canRecordPayment =
    canPay && balance > 0 && (bill.status === 'APPROVED' || bill.status === 'PARTIALLY_PAID');
  const fundingAccountLabels = new Map(
    fundingAccounts.data?.map((account) => [account.id, `${account.code} · ${account.name}`]),
  );
  const amount = (value: number) => formatCurrencyAmount(value, bill.currencyCode);
  const taxGroupLabels = new Map(
    taxGroups.data?.map((group) => [group.id, `${group.code} · ${group.name}`]),
  );
  const taxGroupLabel = (id?: string | null) => {
    if (!id) return '—';
    if (permissions.isPending || (canReadTax && taxGroups.isPending)) return 'Loading…';
    if (!canReadTax) return 'Restricted';
    return taxGroupLabels.get(id) ?? 'Unavailable';
  };
  const details = [
    ['Bill date', bill.date],
    ['Due date', bill.dueDate],
    ['Reference', bill.referenceNumber || '—'],
    ...(!canEditInvoice ? [['Supplier invoice number', savedInvoice || '—']] : []),
    ['Subtotal', amount(bill.totalAmount - bill.taxAmount)],
    ['Tax', amount(bill.taxAmount)],
    ['Total', amount(bill.totalAmount)],
    ['Amount paid', amount(bill.amountPaid)],
    ['Outstanding balance', amount(balance)],
    ...(bill.journalEntryId ? [['Approval journal entry ID', bill.journalEntryId]] : []),
  ];

  return (
    <div className="w-full min-w-0 space-y-6">
      <DashboardShell.Header
        title={bill.billNumber}
        context={backLink}
        description={`${bill.vendorName} · ${billStatusLabels[bill.status] ?? bill.status}`}
        actions={
          <>
            {canApprove && bill.status === 'DRAFT' && (
              <Button
                type="button"
                disabled={
                  hasUnsavedTax ||
                  taxUpdate.isPending ||
                  hasUnsavedInvoice ||
                  invoiceUpdate.isPending
                }
                onClick={() => {
                  approval.reset();
                  setShowApproval(true);
                }}
              >
                Approve bill
              </Button>
            )}
            {canRecordPayment && (
              <Button type="button" onClick={() => setShowPayment(true)}>
                Record payment
              </Button>
            )}
          </>
        }
      />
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
                <TableHead>Tax group</TableHead>
                <TableHead className="text-right">Tax amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bill.lines.map((line, index) => (
                <TableRow key={line.id ?? `${line.accountId}-${index}`}>
                  <TableCell>
                    {line.accountCode} · {line.accountName}
                  </TableCell>
                  <TableCell>{line.description || '—'}</TableCell>
                  <TableCell className="text-right tabular-nums">{amount(line.amount)}</TableCell>
                  <TableCell className="whitespace-normal">
                    {taxGroupLabel(line.taxGroupId)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {typeof line.taxAmount === 'number' ? amount(line.taxAmount) : '—'}
                  </TableCell>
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
            {canEditInvoice && (
              <form
                className="mt-4 space-y-2 border-t border-(--rule) pt-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!hasUnsavedInvoice || invoiceUpdate.isPending || showApproval) return;
                  invoiceUpdate.mutate(invoiceNumber.trim() || null, {
                    onSuccess: () => {
                      setInvoiceInput(undefined);
                      toast.success('Supplier invoice number updated');
                    },
                  });
                }}
              >
                <Label htmlFor="supplier-invoice-number">Supplier invoice number</Label>
                <Input
                  id="supplier-invoice-number"
                  value={invoiceNumber}
                  maxLength={255}
                  disabled={invoiceUpdate.isPending || showApproval}
                  aria-invalid={invoiceUpdate.isError}
                  aria-describedby={
                    invoiceUpdate.isError ? 'supplier-invoice-number-error' : undefined
                  }
                  onChange={(event) => {
                    invoiceUpdate.reset();
                    setInvoiceInput(event.target.value);
                  }}
                />
                {invoiceUpdate.isError && (
                  <p
                    id="supplier-invoice-number-error"
                    role="alert"
                    className="text-destructive text-sm"
                  >
                    {getApiErrorMessage(
                      invoiceUpdate.error,
                      'Could not save the supplier invoice number.',
                    )}
                  </p>
                )}
                <Button
                  type="submit"
                  variant="outline"
                  disabled={!hasUnsavedInvoice || invoiceUpdate.isPending || showApproval}
                >
                  {invoiceUpdate.isPending ? 'Saving…' : 'Save invoice number'}
                </Button>
              </form>
            )}
            {canEditTax && bill.status === 'DRAFT' && (
              <div className="mt-4 space-y-2 border-t border-(--rule) pt-4">
                <Label htmlFor="vendor-bill-tax-group">Tax group</Label>
                <TaxGroupSelector
                  id="vendor-bill-tax-group"
                  value={selectedTaxGroup}
                  onValueChange={(value) => {
                    taxUpdate.reset();
                    setTaxSelection(value);
                  }}
                  disabled={taxUpdate.isPending || showApproval}
                />
                <p className="text-sm text-(--muted)">
                  Save the tax group to recalculate the bill total before approving.
                </p>
                {taxUpdate.isError && (
                  <p role="alert" className="text-destructive text-sm">
                    {getApiErrorMessage(taxUpdate.error, 'Could not update the bill tax group.')}
                  </p>
                )}
                <Button
                  type="button"
                  variant="outline"
                  disabled={!hasUnsavedTax || taxUpdate.isPending || showApproval}
                  onClick={() =>
                    taxUpdate.mutate(selectedTaxGroup || null, {
                      onSuccess: () => {
                        setTaxSelection(undefined);
                        toast.success('Bill tax updated');
                      },
                    })
                  }
                >
                  {taxUpdate.isPending ? 'Saving…' : 'Save tax group'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Payment history</CardTitle>
        </CardHeader>
        {payments.isPending && (
          <CardContent>
            <p role="status" className="text-sm">
              Loading payments…
            </p>
          </CardContent>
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
            <CardContent>
              <EmptyMessage>No payments recorded.</EmptyMessage>
            </CardContent>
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
      {showApproval && canApprove && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !approval.isPending) setShowApproval(false);
          }}
        >
          <DialogContent showCloseButton={!approval.isPending}>
            <DialogTitle>Approve {bill.billNumber}?</DialogTitle>
            <DialogDescription>
              Approval posts a journal entry for {amount(bill.totalAmount)} to Accounts Payable.
            </DialogDescription>
            {approval.isError && (
              <p role="alert" className="text-destructive text-sm">
                {getApiErrorMessage(
                  approval.error,
                  'Could not approve the bill. Check its status before trying again.',
                  {
                    403: 'You do not have permission to approve vendor bills.',
                  },
                )}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="pill-ghost"
                disabled={approval.isPending}
                onClick={() => setShowApproval(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={approval.isPending || bill.status !== 'DRAFT'}
                onClick={() => {
                  if (approval.isPending || bill.status !== 'DRAFT') return;
                  approval.mutate(undefined, {
                    onSuccess: (approved) => {
                      toast.success(`${approved.billNumber} approved`);
                      setShowApproval(false);
                    },
                  });
                }}
              >
                {approval.isPending ? 'Approving…' : 'Approve bill'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

export function VendorBillDetailPage({ billId }: Props) {
  return (
    <VendorBillsAccess>
      <VendorBillDetail key={billId} billId={billId} />
    </VendorBillsAccess>
  );
}
