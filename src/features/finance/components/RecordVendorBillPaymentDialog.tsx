import { EmptyMessage } from '@/components/ui/empty';
import { useId, useState, type SubmitEvent } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  paymentMethodLabels,
  useBillFundingAccounts,
  useRecordVendorBillPayment,
} from '@/src/features/finance/api/vendorBills';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { formatCurrencyAmount } from '@/src/lib/format-currency';

type Props = Readonly<{
  billId: string;
  balance: number;
  currencyCode: string;
  onClose: () => void;
}>;

export function RecordVendorBillPaymentDialog({ billId, balance, currencyCode, onClose }: Props) {
  const id = useId();
  const accounts = useBillFundingAccounts(true);
  const payment = useRecordVendorBillPayment(billId);
  const [paymentDate, setPaymentDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [amount, setAmount] = useState(String(balance));
  const [method, setMethod] = useState<keyof typeof paymentMethodLabels>('BANK_TRANSFER');
  const [reference, setReference] = useState('');
  const [accountId, setAccountId] = useState('');
  const validAmount =
    /^\d+(?:\.\d{1,4})?$/.test(amount) && Number(amount) > 0 && Number(amount) <= balance;
  const canSubmit =
    !!paymentDate &&
    validAmount &&
    accounts.isSuccess &&
    accounts.data.some((account) => account.id === accountId) &&
    !payment.isPending;

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    payment.mutate(
      {
        paymentDate,
        amount: Number(amount),
        paymentMethod: method,
        referenceNumber: reference.trim() || undefined,
        fundingAccountId: accountId,
      },
      {
        onSuccess: () => {
          toast.success('Payment recorded');
          onClose();
        },
      },
    );
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !payment.isPending) onClose();
      }}
    >
      <DialogContent showCloseButton={!payment.isPending} className="max-h-[90dvh] overflow-y-auto">
        <DialogTitle>Record payment</DialogTitle>
        <DialogDescription>
          Log a payment already made. Outstanding balance{' '}
          {formatCurrencyAmount(balance, currencyCode)}.
        </DialogDescription>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-date`}>Payment date</Label>
              <Input
                id={`${id}-date`}
                type="date"
                required
                value={paymentDate}
                onChange={(event) => setPaymentDate(event.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-amount`}>Amount ({currencyCode})</Label>
              <Input
                id={`${id}-amount`}
                inputMode="decimal"
                aria-invalid={!validAmount}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>
          </div>
          {!validAmount && (
            <p className="text-destructive text-sm">
              Enter a positive amount up to the outstanding balance, with at most four decimal
              places.
            </p>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-account`}>Paid from</Label>
            <Select
              value={accountId}
              onValueChange={setAccountId}
              disabled={!accounts.data?.length || payment.isPending}
            >
              <SelectTrigger id={`${id}-account`}>
                <SelectValue placeholder="Select a funding account" />
              </SelectTrigger>
              <SelectContent>
                {accounts.data?.map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.code} · {account.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {accounts.isPending && <output className="text-sm">Loading funding accounts…</output>}
            {accounts.isError && (
              <div className="flex items-center gap-2 text-sm">
                <p role="alert">
                  {getApiErrorMessage(accounts.error, 'Could not load funding accounts.')}
                </p>
                <Button
                  type="button"
                  variant="pill-ghost"
                  disabled={accounts.isFetching}
                  onClick={() => void accounts.refetch()}
                >
                  Retry
                </Button>
              </div>
            )}
            {accounts.isSuccess && accounts.data.length === 0 && (
              <EmptyMessage className="items-start p-0 text-left">
                No eligible funding accounts are available.
              </EmptyMessage>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-method`}>Payment method</Label>
            <Select
              value={method}
              onValueChange={(value) => setMethod(value as keyof typeof paymentMethodLabels)}
            >
              <SelectTrigger id={`${id}-method`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(paymentMethodLabels).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-reference`}>Payment reference (optional)</Label>
            <Input
              id={`${id}-reference`}
              value={reference}
              onChange={(event) => setReference(event.target.value)}
            />
          </div>
          {payment.isError && (
            <p role="alert" className="text-destructive text-sm">
              {getApiErrorMessage(
                payment.error,
                'Could not record this payment. Check payment history before retrying.',
              )}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="pill-ghost"
              disabled={payment.isPending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              {payment.isPending ? 'Recording…' : 'Record payment'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
