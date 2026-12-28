import { useState, type SubmitEvent } from 'react';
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
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { usePurchaseOrders } from '@/src/features/procurement/api/purchaseOrders';
import { useCreateVendorEvaluation } from '@/src/features/procurement/api/vendorPerformance';
import { getApiErrorMessage } from '@/src/lib/api-error';

const scores = [
  ['deliveryScore', 'Delivery'],
  ['qualityScore', 'Quality'],
  ['priceAccuracyScore', 'Price accuracy'],
] as const;

export function VendorEvaluationDialog({
  vendorId,
  vendorName,
  canReadOrders,
  onClose,
}: Readonly<{
  vendorId: string;
  vendorName: string;
  canReadOrders: boolean;
  onClose: () => void;
}>) {
  const mutation = useCreateVendorEvaluation(vendorId);
  const orders = usePurchaseOrders({ vendorId }, canReadOrders);
  const [evaluationDate, setEvaluationDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [purchaseOrderId, setPurchaseOrderId] = useState('none');
  const [comments, setComments] = useState('');
  const [values, setValues] = useState({
    deliveryScore: '',
    qualityScore: '',
    priceAccuracyScore: '',
  });
  const valid = scores.every(
    ([field]) => /^\d+(?:\.\d{1,2})?$/.test(values[field]) && Number(values[field]) <= 100,
  );
  const canSubmit = valid && !!evaluationDate && !mutation.isPending;

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    mutation.mutate(
      {
        evaluationDate,
        purchaseOrderId: purchaseOrderId === 'none' ? undefined : purchaseOrderId,
        deliveryScore: Number(values.deliveryScore),
        qualityScore: Number(values.qualityScore),
        priceAccuracyScore: Number(values.priceAccuracyScore),
        comments: comments.trim() || undefined,
      },
      {
        onSuccess: (evaluation) => {
          toast.success(`Evaluation recorded · ${evaluation.overallScore}/100`);
          onClose();
        },
      },
    );
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <DialogContent showCloseButton={!mutation.isPending}>
        <DialogTitle>Record vendor evaluation</DialogTitle>
        <DialogDescription>Score {vendorName} from 0 to 100 in each category.</DialogDescription>
        <form className="grid gap-4" onSubmit={submit}>
          <div className="grid gap-2">
            <Label htmlFor="evaluation-date">Evaluation date</Label>
            <Input
              id="evaluation-date"
              type="date"
              required
              value={evaluationDate}
              disabled={mutation.isPending}
              onChange={(event) => setEvaluationDate(event.target.value)}
            />
          </div>
          {canReadOrders && (
            <div className="grid gap-2">
              <Label htmlFor="evaluation-po">Purchase order (optional)</Label>
              <Select
                value={purchaseOrderId}
                onValueChange={setPurchaseOrderId}
                disabled={mutation.isPending || orders.isPending}
              >
                <SelectTrigger className="w-full" id="evaluation-po">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No purchase order</SelectItem>
                  {(orders.data ?? []).map((order) => (
                    <SelectItem key={order.id} value={order.id}>
                      {order.poNumber} · {order.orderDate}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {orders.isPending && (
                <p role="status" className="text-sm">
                  Loading purchase orders…
                </p>
              )}
              {orders.isError && (
                <p role="alert" className="text-sm text-(--muted)">
                  Purchase orders could not be loaded. You can still record an evaluation without
                  one.
                </p>
              )}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            {scores.map(([field, label]) => (
              <div key={field} className="grid gap-2">
                <Label htmlFor={field}>{label}</Label>
                <Input
                  id={field}
                  type="number"
                  required
                  min={0}
                  max={100}
                  step={0.01}
                  disabled={mutation.isPending}
                  value={values[field]}
                  onChange={(event) => setValues({ ...values, [field]: event.target.value })}
                />
              </div>
            ))}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="evaluation-comments">Comments (optional)</Label>
            <Textarea
              id="evaluation-comments"
              value={comments}
              disabled={mutation.isPending}
              onChange={(event) => setComments(event.target.value)}
            />
          </div>
          {mutation.isError && (
            <p role="alert" className="text-destructive text-sm">
              {getApiErrorMessage(mutation.error, 'Could not save the vendor evaluation.')}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={mutation.isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              {mutation.isPending && <Spinner />}
              {mutation.isPending ? 'Saving…' : 'Record evaluation'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
