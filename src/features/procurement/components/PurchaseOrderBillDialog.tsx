import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { vendorBillsQueryKey } from '@/src/features/finance/api/vendorBills';
import {
  useGeneratePurchaseOrderBill,
  useMatchPurchaseOrderBill,
} from '@/src/features/procurement/api/purchaseOrders';
import type { PurchaseOrderResponse } from '@/src/features/procurement/types/purchaseOrders';
import { formatCurrencyAmount } from '@/src/lib/format-currency';
import { toastApiError } from '@/src/lib/api-error';

type Props = Readonly<{
  order: PurchaseOrderResponse;
  canGenerate: boolean;
  canViewBill: boolean;
  onClose: () => void;
}>;

const quantityPattern = /^(?:\d+(?:\.\d{0,4})?|\.\d{1,4})$/;
const costPattern = /^(?:\d+(?:\.\d{0,4})?|\.\d{1,4})$/;

function formatVariance(poCost: number, vendorCost: number, currencyCode: string) {
  const difference = vendorCost - poCost;
  const percentage = poCost > 0 ? (difference / poCost) * 100 : 0;
  const sign = difference > 0 ? '+' : '';
  return `${sign}${formatCurrencyAmount(difference, currencyCode)} (${sign}${percentage.toFixed(2)}%)`;
}

export function PurchaseOrderBillDialog({ order, canGenerate, canViewBill, onClose }: Props) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      order.lines.map((line) => [line.id, line.receivedQuantity > line.billedQuantity]),
    ),
  );
  const [quantities, setQuantities] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      order.lines.map((line) => [
        line.id,
        String(Math.max(0, line.receivedQuantity - line.billedQuantity)),
      ]),
    ),
  );
  const [unitCosts, setUnitCosts] = useState<Record<string, string>>(() =>
    Object.fromEntries(order.lines.map((line) => [line.id, String(line.unitCost)])),
  );
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const preview = useMatchPurchaseOrderBill();
  const generate = useGeneratePurchaseOrderBill();

  const rows = order.lines.map((line) => {
    const billable = Math.max(0, line.receivedQuantity - line.billedQuantity);
    const quantityText = quantities[line.id] ?? '';
    const costText = unitCosts[line.id] ?? '';
    const quantity = Number(quantityText);
    const unitCost = Number(costText);
    const invalidQuantity =
      selected[line.id] &&
      (!quantityPattern.test(quantityText) || quantity <= 0 || quantity > billable);
    const invalidCost = selected[line.id] && (!costPattern.test(costText) || unitCost < 0);

    return {
      line,
      billable,
      quantityText,
      costText,
      quantity,
      unitCost,
      invalidQuantity,
      invalidCost,
    };
  });
  const selectedRows = rows.filter(({ line }) => selected[line.id]);
  const requestLines = selectedRows.map(({ line, quantity, unitCost }) => ({
    lineId: line.id,
    quantity,
    unitCost,
  }));
  const currentKey = JSON.stringify(requestLines);
  const hasValidSelection =
    selectedRows.length > 0 &&
    selectedRows.every(({ invalidQuantity, invalidCost }) => !invalidQuantity && !invalidCost);
  const hasCurrentPreview =
    previewKey === currentKey &&
    Boolean(preview.data?.matched) &&
    preview.data?.lines.every((line) => line.status === 'MATCHED');
  const busy = preview.isPending || generate.isPending;

  function clearPreview() {
    preview.reset();
    setPreviewKey(null);
  }

  function runPreview() {
    if (!hasValidSelection || busy) return;
    const key = JSON.stringify(requestLines);
    preview.mutate(
      { id: order.id, lines: requestLines },
      {
        onSuccess: () => setPreviewKey(key),
        onError: (error) =>
          toastApiError(
            error,
            'The bill match could not be previewed. Review the lines and retry.',
            {
              403: 'You need procurement:read permission to preview bill matches.',
            },
          ),
      },
    );
  }

  function runGenerate() {
    if (!canGenerate || !hasCurrentPreview || busy) return;
    generate.mutate(
      {
        id: order.id,
        body: {
          lines: selectedRows.map(({ line, quantity, unitCost }) => ({
            lineId: line.id,
            quantity,
            unitCost,
          })),
        },
      },
      {
        onSuccess: (bill) => {
          void queryClient.invalidateQueries({ queryKey: vendorBillsQueryKey });
          toast.success(`Bill ${bill.billNumber} created`, {
            description: `Bill ID ${bill.billId} · Generated from ${order.poNumber}.`,
            action: canViewBill
              ? {
                  label: 'View bill',
                  onClick: () =>
                    void navigate({
                      to: '/finance/ap/bills/$billId',
                      params: { billId: bill.billId },
                    }),
                }
              : undefined,
          });
          onClose();
        },
        onError: (error) =>
          toastApiError(
            error,
            'The bill could not be generated. Check the latest PO quantities and price tolerance.',
            {
              403: 'You need procurement:receive permission to generate bills from purchase orders.',
            },
          ),
      },
    );
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent
        showCloseButton={!busy}
        className="top-[5%] max-h-[90dvh] w-[95vw] max-w-4xl overflow-y-auto"
      >
        <DialogTitle className="text-xl font-medium">Review bill for {order.poNumber}</DialogTitle>
        <DialogDescription className="text-sm text-(--muted)">
          Select received quantities and enter the vendor&apos;s billed unit cost. Preview checks
          the PO and receipt without creating a bill.
        </DialogDescription>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm">
            {selectedRows.length} of {rows.filter(({ billable }) => billable > 0).length} billable
            lines selected
          </p>
          <Button
            type="button"
            variant="pill-ghost"
            className="border border-(--rule)"
            disabled={busy}
            onClick={() => {
              setSelected(
                Object.fromEntries(rows.map(({ line, billable }) => [line.id, billable > 0])),
              );
              setQuantities(
                Object.fromEntries(rows.map(({ line, billable }) => [line.id, String(billable)])),
              );
              clearPreview();
            }}
          >
            Select billable lines
          </Button>
        </div>

        <div className="divide-y divide-(--rule) border-y border-(--rule)">
          {rows.map(({ line, billable, quantityText, costText, invalidQuantity, invalidCost }) => {
            const matchLine = preview.data?.lines.find((result) => result.lineId === line.id);
            const isSelected = selected[line.id] ?? false;
            return (
              <div
                key={line.id}
                className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_150px_170px] md:items-start"
              >
                <div className="flex min-w-0 gap-3">
                  <Checkbox
                    checked={isSelected}
                    disabled={busy || billable <= 0}
                    aria-label={`Include ${line.productName} in bill`}
                    onCheckedChange={(checked) => {
                      setSelected({ ...selected, [line.id]: checked === true });
                      clearPreview();
                    }}
                  />
                  <div className="min-w-0">
                    <p className="font-medium">
                      {line.lineNumber}. {line.productName} · {line.productSku}
                    </p>
                    <p className="text-sm text-(--muted)">
                      Ordered {line.quantity} · Received {line.receivedQuantity} · Already billed{' '}
                      {line.billedQuantity} · Billable {billable}
                    </p>
                    <p className="text-sm text-(--muted)">
                      PO unit cost {formatCurrencyAmount(line.unitCost, order.currencyCode)}
                    </p>
                    {matchLine && (
                      <div className="mt-2 text-sm">
                        <span
                          className={
                            matchLine.status === 'MATCHED'
                              ? 'font-medium text-(--moss)'
                              : 'font-medium text-(--accent-deep)'
                          }
                        >
                          {matchLine.status.replaceAll('_', ' ')}
                        </span>
                        <span className="ml-2 text-(--muted)">
                          Vendor price variance:{' '}
                          {formatVariance(
                            matchLine.poUnitCost,
                            matchLine.vendorUnitCost,
                            order.currencyCode,
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="grid gap-1">
                  <Label htmlFor={`bill-quantity-${line.id}`} className="text-xs">
                    Vendor quantity
                  </Label>
                  <Input
                    id={`bill-quantity-${line.id}`}
                    inputMode="decimal"
                    aria-label={`Vendor quantity for line ${line.lineNumber}`}
                    aria-invalid={invalidQuantity}
                    disabled={busy || !isSelected}
                    value={quantityText}
                    onChange={(event) => {
                      setQuantities({ ...quantities, [line.id]: event.target.value });
                      clearPreview();
                    }}
                  />
                  {invalidQuantity && (
                    <span className="text-destructive text-xs">
                      Enter a quantity within the billable amount.
                    </span>
                  )}
                </div>
                <div className="grid gap-1">
                  <Label htmlFor={`bill-unit-cost-${line.id}`} className="text-xs">
                    Vendor unit cost ({order.currencyCode})
                  </Label>
                  <Input
                    id={`bill-unit-cost-${line.id}`}
                    inputMode="decimal"
                    aria-label={`Vendor unit cost for line ${line.lineNumber}`}
                    aria-invalid={invalidCost}
                    disabled={busy || !isSelected}
                    value={costText}
                    onChange={(event) => {
                      setUnitCosts({ ...unitCosts, [line.id]: event.target.value });
                      clearPreview();
                    }}
                  />
                  {invalidCost && (
                    <span className="text-destructive text-xs">
                      Enter a valid non-negative cost.
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {preview.data && previewKey === currentKey && (
          <p role={preview.data.matched ? 'status' : 'alert'} className="text-sm text-(--ink-soft)">
            {preview.data.matched
              ? 'All selected lines match. No bill has been created yet.'
              : 'Some lines do not match. Resolve over-billing or price variance before generating a bill.'}
          </p>
        )}
        {!canGenerate && (
          <p className="text-sm text-(--muted)">
            You can preview this bill, but need procurement:receive permission to generate it.
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="pill-ghost"
            className="border border-(--rule)"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="pill-ghost"
            className="border border-(--rule)"
            disabled={!hasValidSelection || busy}
            onClick={runPreview}
          >
            {preview.isPending && <Spinner className="size-4" aria-label="Previewing bill match" />}
            Preview match
          </Button>
          {canGenerate && (
            <Button
              type="button"
              variant="pill-ghost"
              className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
              disabled={!hasCurrentPreview || busy}
              onClick={runGenerate}
            >
              {generate.isPending && <Spinner className="size-4" aria-label="Generating bill" />}
              Generate bill
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
