import { EmptyMessage } from '@/components/ui/empty';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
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
import { usePermissions } from '@/src/features/auth/api/permissions';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import {
  useBankAccounts,
  useBankStatements,
  useMatchBankStatementLine,
} from '@/src/features/finance/api/bankReconciliation';
import { useVendorBillPayments, useVendorBills } from '@/src/features/finance/api/vendorBills';
import { useOrganizationSettings } from '@/src/features/organization/api/settings';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { formatCurrencyAmount } from '@/src/lib/format-currency';

function BankReconciliation() {
  const permissions = usePermissions();
  const authorities = permissions.data?.permissions ?? [];
  const canRead = authorities.includes('bank:read');
  const canReadBills = authorities.includes('ap:read');
  const canMatch = authorities.includes('bank:approve') && canReadBills;
  const accounts = useBankAccounts(canRead);
  const statements = useBankStatements(canRead);
  const { organization, settings } = useOrganizationSettings();
  const bills = useVendorBills(canRead && canMatch);
  const [statementId, setStatementId] = useState('');
  const [lineId, setLineId] = useState('');
  const [billId, setBillId] = useState('');
  const [paymentId, setPaymentId] = useState('');
  const payments = useVendorBillPayments(billId, canRead && canMatch && !!billId);
  const match = useMatchBankStatementLine();

  if (permissions.isPending || (canRead && (accounts.isPending || statements.isPending))) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm">
        <Spinner /> Loading bank statements…
      </p>
    );
  }
  const failed = [permissions, accounts, statements].find((query) => query.isError);
  if (failed) {
    return (
      <div className="flex items-center gap-3" role="alert">
        {getApiErrorMessage(failed.error, 'Could not load bank reconciliation.')}
        <Button
          variant="outline"
          onClick={() => void failed.refetch()}
          disabled={failed.isFetching}
        >
          Retry
        </Button>
      </div>
    );
  }
  if (!canRead) return <p>You need bank:read access to view bank statements.</p>;
  if (!statements.data?.length)
    return <EmptyMessage>No imported bank statements are available.</EmptyMessage>;

  const statement = statements.data.find((item) => item.id === statementId) ?? statements.data[0];
  const bankAccount = accounts.data?.find((account) => account.id === statement.bankAccountId);
  const line = statement.lines.find((item) => item.id === lineId);
  const paidBills =
    bills.data?.filter((bill) => bill.amountPaid > 0 && bill.status !== 'VOID') ?? [];
  const bill = paidBills.find((item) => item.id === billId);
  const matchedIds = new Set(
    statements.data.flatMap((item) =>
      item.lines.flatMap((entry) =>
        entry.reconciledJournalEntryId ? [entry.reconciledJournalEntryId] : [],
      ),
    ),
  );
  const statementAmount = (amount: number) => formatCurrencyAmount(amount, statement.currency);
  const chosenPayment = payments.data?.find((payment) => payment.id === paymentId);

  function mismatch(payment: NonNullable<typeof chosenPayment>) {
    if (!line || line.reconciled) return 'This statement line is already reconciled.';
    if (!payment.journalEntryId) return 'No posted payment journal is available.';
    if (matchedIds.has(payment.journalEntryId)) return 'The payment journal is already matched.';
    if (!bankAccount || payment.fundingAccountId !== bankAccount.glAccountId)
      return 'Funding account does not match.';
    if (!organization || statement.currency !== organization.baseCurrency) {
      return 'The statement currency must match the organization’s base currency.';
    }
    if (line.amount >= 0 || -line.amount !== payment.baseCurrencyAmount) {
      return 'The statement withdrawal does not match the posted payment amount.';
    }
    return null;
  }

  const listFailure = bills.isError ? bills : billId && payments.isError ? payments : null;
  const selectedMismatch = chosenPayment ? mismatch(chosenPayment) : null;

  return (
    <div className="space-y-5">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Bank statement</CardTitle>
        </CardHeader>
        <CardContent className="grid max-w-xl gap-2">
          <Label htmlFor="reconciliation-statement">Imported statement</Label>
          <Select
            value={statement.id}
            disabled={match.isPending}
            onValueChange={(id) => {
              setStatementId(id);
              setLineId('');
            }}
          >
            <SelectTrigger id="reconciliation-statement" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statements.data.map((item) => {
                const account = accounts.data?.find((entry) => entry.id === item.bankAccountId);
                return (
                  <SelectItem key={item.id} value={item.id}>
                    {item.statementDate} · {account?.name ?? 'Bank account'} · {item.currency}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </CardContent>
        {statement.lines.length === 0 ? (
          <CardContent>
            <EmptyMessage>This statement has no lines.</EmptyMessage>
          </CardContent>
        ) : (
          <Table aria-label="Bank statement lines">
            <TableHeader>
              <TableRow>
                <TableHead>Posted</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                {canMatch && <TableHead className="text-right">Action</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {statement.lines.map((entry) => (
                <TableRow key={entry.id} data-state={entry.id === lineId ? 'selected' : undefined}>
                  <TableCell>{entry.postedDate}</TableCell>
                  <TableCell>{entry.description}</TableCell>
                  <TableCell>{entry.reference || '—'}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {statementAmount(entry.amount)}
                  </TableCell>
                  <TableCell>{entry.reconciled ? 'Reconciled' : 'Unmatched'}</TableCell>
                  {canMatch && (
                    <TableCell className="text-right">
                      {!entry.reconciled && entry.amount < 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={match.isPending}
                          onClick={() => {
                            setLineId(entry.id);
                            setBillId('');
                            setPaymentId('');
                          }}
                        >
                          {entry.id === lineId ? 'Selected' : 'Select withdrawal'}
                        </Button>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      {canMatch && line && !line.reconciled && (
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Match a vendor bill payment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm">
              {line.postedDate} · {line.description} · {statementAmount(line.amount)}
            </p>
            {!organization && (
              <p className="text-sm text-(--muted)">
                {settings.isFetching
                  ? 'Loading the organization currency…'
                  : 'The organization base currency is unavailable. It is required to verify matches.'}
              </p>
            )}
            <div className="grid max-w-xl gap-2">
              <Label htmlFor="reconciliation-bill">Vendor bill</Label>
              <Select
                value={billId}
                onValueChange={setBillId}
                disabled={bills.isPending || !paidBills.length || match.isPending}
              >
                <SelectTrigger id="reconciliation-bill" className="w-full">
                  <SelectValue
                    placeholder={
                      bills.isPending ? 'Loading bills…' : 'Choose a bill with a recorded payment'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {paidBills.map((entry) => (
                    <SelectItem value={entry.id} key={entry.id}>
                      {entry.billNumber} · {entry.vendorName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {listFailure && (
              <div role="alert" className="flex items-center gap-3 text-sm">
                {getApiErrorMessage(listFailure.error, 'Could not load vendor bill payments.')}
                <Button variant="outline" onClick={() => void listFailure.refetch()}>
                  Retry
                </Button>
              </div>
            )}
            {bills.isSuccess && !paidBills.length && (
              <EmptyMessage className="items-start p-0 text-left">
                No vendor bills with recorded payments.
              </EmptyMessage>
            )}
            {bill && payments.isPending && (
              <p role="status" className="flex items-center gap-2 text-sm">
                <Spinner /> Loading payments…
              </p>
            )}
            {bill && payments.isSuccess && payments.data.length === 0 && (
              <EmptyMessage className="items-start p-0 text-left">
                No payments recorded for this bill.
              </EmptyMessage>
            )}
            {bill && payments.isSuccess && payments.data.length > 0 && (
              <Table aria-label="Recorded bill payments">
                <TableHeader>
                  <TableRow>
                    <TableHead>Payment date</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead className="text-right">Payment amount</TableHead>
                    <TableHead>Match check</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.data.map((payment) => {
                    const reason = mismatch(payment);
                    return (
                      <TableRow key={payment.id}>
                        <TableCell>{payment.paymentDate}</TableCell>
                        <TableCell>{payment.referenceNumber || '—'}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrencyAmount(payment.amount, bill.currencyCode)}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          {reason ?? 'Account and amount match'}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={!!reason || match.isPending}
                            onClick={() => {
                              match.reset();
                              setPaymentId(payment.id);
                            }}
                          >
                            Match
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
      {canMatch && line && chosenPayment && bill && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !match.isPending) setPaymentId('');
          }}
        >
          <DialogContent showCloseButton={!match.isPending}>
            <DialogTitle>Confirm statement match</DialogTitle>
            <DialogDescription>
              Match {statementAmount(line.amount)} posted on {line.postedDate} to the{' '}
              {chosenPayment.paymentDate} payment for {bill.billNumber} · {bill.vendorName}.
            </DialogDescription>
            {selectedMismatch && !match.isPending && (
              <p role="alert" className="text-destructive text-sm">
                {selectedMismatch}
              </p>
            )}
            {match.isError && (
              <p role="alert" className="text-destructive text-sm">
                {getApiErrorMessage(match.error, 'Could not reconcile this statement line.')}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={match.isPending} onClick={() => setPaymentId('')}>
                Cancel
              </Button>
              <Button
                disabled={!!selectedMismatch || match.isPending}
                onClick={() => {
                  if (selectedMismatch || !chosenPayment.journalEntryId || match.isPending) return;
                  match.mutate(
                    {
                      statementId: statement.id,
                      lineId: line.id,
                      journalEntryId: chosenPayment.journalEntryId,
                    },
                    {
                      onSuccess: () => {
                        setPaymentId('');
                        toast.success('Statement line reconciled');
                      },
                    },
                  );
                }}
              >
                {match.isPending ? 'Matching…' : 'Confirm match'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

export function BankReconciliationPage() {
  const session = useAuthStore((state) => state.sessionVersion);
  return (
    <DashboardShell
      pageHeader={{
        title: 'Bank reconciliation',
        description:
          'Review imported bank statements and match transactions to recorded vendor bill payments.',
      }}
    >
      <div className="w-full pb-10">
        <BankReconciliation key={session} />
      </div>
    </DashboardShell>
  );
}
