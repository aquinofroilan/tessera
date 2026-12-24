import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import {
  useReceiptLots,
  useReceivePurchaseOrder,
} from '@/src/features/procurement/api/purchaseOrders';
import type { PurchaseOrderResponse } from '@/src/features/procurement/types/purchaseOrders';
import { getApiErrorMessage, toastApiError } from '@/src/lib/api-error';

type Props = Readonly<{
  order: PurchaseOrderResponse;
  disabled: boolean;
  onClose: () => void;
}>;

export function ReceivePurchaseOrderDialog({ order, disabled, onClose }: Props) {
  const receipt = useReceivePurchaseOrder();
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [lots, setLots] = useState<Record<string, string>>({});
  const [serials, setSerials] = useState<Record<string, string>>({});
  const [dates, setDates] = useState<Record<string, string>>({});
  const [settledLots, setSettledLots] = useState(lots);
  useEffect(() => {
    const timer = setTimeout(() => setSettledLots(lots), 350);
    return () => clearTimeout(timer);
  }, [lots]);
  const lookups = useReceiptLots(
    order.id,
    order.lines.map((line) => ({
      lineId: line.id,
      lotNumber:
        line.hasExpiry && Number(amounts[line.id]) > 0 && settledLots[line.id] === lots[line.id]
          ? (lots[line.id]?.trim() ?? '')
          : '',
    })),
  );
  const seen = new Set<string>();
  const rows = order.lines.map((line, index) => {
    const remaining = Math.max(0, Number((line.quantity - line.receivedQuantity).toFixed(4)));
    const value = amounts[line.id]?.trim() ?? '';
    const quantity = Number(value);
    const invalid =
      value !== '' &&
      (!/^(?:\d+\.?\d{0,4}|\.\d{1,4})$/.test(value) || quantity <= 0 || quantity > remaining);
    const needsLot = line.isLotTracked || line.hasExpiry;
    const lotNumber = needsLot ? lots[line.id]?.trim() : undefined;
    const missingLot = needsLot && quantity > 0 && !lotNumber;
    const lookup = lookups[index];
    const needsExpiry = line.hasExpiry && quantity > 0 && Boolean(lotNumber);
    const expiryDate = needsExpiry ? lookup.data?.expiryDate || dates[line.id] : undefined;
    const missingExpiry = needsExpiry && (!lookup.isSuccess || lookup.isFetching || !expiryDate);
    const serialNumbers =
      line.isSerialized && quantity > 0
        ? (serials[line.id] ?? '')
            .split(/[,\n]/)
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;
    let serialError = '';
    if (serialNumbers) {
      if (!Number.isSafeInteger(quantity))
        serialError = 'Serialized items require a whole quantity.';
      else if (serialNumbers.length !== quantity)
        serialError = `Enter one serial per unit. ${serialNumbers.length} of ${quantity} entered.`;
      for (const serial of serialNumbers) {
        const key = `${line.productId}:${serial}`;
        if (serial.length > 100)
          serialError = 'Each serial number can contain up to 100 characters.';
        if (seen.has(key)) serialError = `Duplicate serial number for this product: ${serial}`;
        seen.add(key);
      }
    }
    return {
      line,
      remaining,
      value,
      quantity,
      invalid,
      lotNumber,
      needsLot,
      missingLot,
      lookup,
      needsExpiry,
      expiryDate,
      missingExpiry,
      serialNumbers,
      serialError,
    };
  });
  const lines = rows
    .filter((row) => row.value !== '')
    .map(({ line, quantity, lotNumber, serialNumbers, expiryDate }) => ({
      lineId: line.id,
      quantity,
      ...(lotNumber && { lotNumber }),
      ...(serialNumbers && { serialNumbers }),
      ...(expiryDate && { expiryDate }),
    }));
  const busy = disabled || receipt.isPending;
  // The API interprets an empty array as a full receipt.
  const canSubmit =
    !busy &&
    lines.length > 0 &&
    !rows.some((row) => row.invalid || row.missingLot || row.missingExpiry || row.serialError);

  function submit() {
    if (!canSubmit) return;
    receipt.mutate(
      { id: order.id, body: { lines } },
      {
        onError: (error) =>
          toastApiError(error, 'Could not confirm receipt. Check the order before trying again.', {
            403: 'You do not have permission to receive purchase orders. Ask an administrator for procurement:receive access.',
          }),
        onSuccess: (updated) => {
          toast.success(
            `${updated.poNumber} ${updated.status === 'RECEIVED' ? 'fully' : 'partially'} received`,
          );
          onClose();
        },
      },
    );
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !receipt.isPending) onClose();
      }}
    >
      <DialogContent
        showCloseButton={!receipt.isPending}
        className="top-[5%] max-h-[90dvh] w-[95vw] max-w-2xl overflow-y-auto"
      >
        <DialogTitle className="text-xl font-medium">Receive {order.poNumber}</DialogTitle>
        <DialogDescription className="text-sm text-(--muted)">
          Enter quantities to add to inventory. Leave a line blank to skip it.
        </DialogDescription>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm">
            {lines.length} of {rows.length} lines selected
          </span>
          <Button
            type="button"
            variant="pill-ghost"
            className="border border-(--rule)"
            disabled={busy}
            onClick={() =>
              setAmounts(
                Object.fromEntries(
                  rows.map(({ line, remaining }) => [line.id, remaining ? String(remaining) : '']),
                ),
              )
            }
          >
            Fill remaining
          </Button>
        </div>
        <div className="divide-y divide-(--rule) border-y border-(--rule)">
          {rows.map(
            ({
              line,
              remaining,
              invalid,
              needsLot,
              missingLot,
              quantity,
              lookup,
              needsExpiry,
              expiryDate,
              missingExpiry,
              serialError,
            }) => (
              <div key={line.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 break-words">
                  <p className="font-medium">
                    {line.lineNumber}. {line.productName} · {line.productSku}
                  </p>
                  <p className="text-sm text-(--muted)">
                    Ordered {line.quantity} · Received {line.receivedQuantity} ·{' '}
                    <strong>Remaining {remaining}</strong>
                  </p>
                </div>
                {remaining > 0 ? (
                  <label className="grid gap-1 text-xs">
                    Receive now
                    <Input
                      className="w-32"
                      inputMode="decimal"
                      placeholder="—"
                      aria-label={`Receive now for line ${line.lineNumber}, ${line.productName}`}
                      aria-invalid={invalid}
                      disabled={busy}
                      value={amounts[line.id] ?? ''}
                      onChange={(event) =>
                        setAmounts({ ...amounts, [line.id]: event.target.value })
                      }
                    />
                  </label>
                ) : (
                  <span className="text-sm">Fully received</span>
                )}
                {remaining > 0 && needsLot && (
                  <label className="grid w-full gap-1 text-xs">
                    Lot number
                    <Input
                      aria-label={`Lot number for line ${line.lineNumber}, ${line.productName}`}
                      required={quantity > 0}
                      maxLength={line.isSerialized || line.hasExpiry ? 100 : 128}
                      aria-invalid={missingLot}
                      disabled={busy}
                      value={lots[line.id] ?? ''}
                      onChange={(event) => {
                        setLots({ ...lots, [line.id]: event.target.value });
                        setDates({ ...dates, [line.id]: '' });
                      }}
                    />
                    <span className={missingLot ? 'text-destructive' : 'text-(--muted)'}>
                      Required when receiving this item. Record separate receipts for different
                      lots.
                    </span>
                  </label>
                )}
                {needsExpiry && (
                  <div className="grid w-full gap-1 text-xs">
                    {lookup.isError ? (
                      <div role="alert">
                        {getApiErrorMessage(lookup.error, 'Could not check the lot expiry.')}
                        <Button
                          type="button"
                          variant="pill-ghost"
                          disabled={busy || lookup.isFetching}
                          onClick={() => void lookup.refetch()}
                        >
                          Retry
                        </Button>
                      </div>
                    ) : lookup.isPending || lookup.isFetching ? (
                      <span role="status">Checking lot expiry…</span>
                    ) : lookup.data.expiryDate ? (
                      <span>Recorded expiry date · {lookup.data.expiryDate}</span>
                    ) : (
                      <>
                        <label htmlFor={`expiry-${line.id}`}>Expiry date (required)</label>
                        <DatePicker
                          id={`expiry-${line.id}`}
                          value={expiryDate ?? ''}
                          disabled={busy}
                          invalid={missingExpiry}
                          onChange={(date) => setDates({ ...dates, [line.id]: date })}
                        />
                      </>
                    )}
                  </div>
                )}
                {remaining > 0 && line.isSerialized && (
                  <label className="grid w-full gap-1 text-xs">
                    Serial numbers
                    <Textarea
                      aria-label={`Serial numbers for line ${line.lineNumber}, ${line.productName}`}
                      placeholder="One per line or separated by commas"
                      required={quantity > 0}
                      disabled={busy}
                      aria-invalid={Boolean(serialError)}
                      value={serials[line.id] ?? ''}
                      onChange={(event) =>
                        setSerials({ ...serials, [line.id]: event.target.value })
                      }
                    />
                    {serialError && (
                      <span className="text-destructive" role="alert">
                        {serialError}
                      </span>
                    )}
                  </label>
                )}
                {invalid && (
                  <p className="text-destructive w-full text-sm" role="alert">
                    Enter a quantity greater than 0 and up to {remaining}, with at most 4 decimal
                    places.
                  </p>
                )}
              </div>
            ),
          )}
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="pill-ghost" disabled={receipt.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" disabled={!canSubmit} onClick={submit}>
            {receipt.isPending && <Spinner className="size-4" />}
            {receipt.isPending ? 'Receiving…' : 'Confirm receipt'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
