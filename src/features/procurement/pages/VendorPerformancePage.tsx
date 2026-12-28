import { useState, type SubmitEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  useDeleteVendorEvaluation,
  useVendorEvaluations,
  useVendorPerformance,
  useVendorPerformanceList,
  type PerformanceDates,
  type VendorEvaluation,
} from '@/src/features/procurement/api/vendorPerformance';
import { VendorEvaluationDialog } from '@/src/features/procurement/components/VendorEvaluationDialog';
import { getApiErrorMessage } from '@/src/lib/api-error';

type Navigation = Readonly<{ vendorId?: string; onSelectVendor: (id?: string) => void }>;
type Access = Readonly<{ canWrite: boolean; canReadOrders: boolean }>;

function LoadError({
  error,
  message,
  retry,
}: Readonly<{ error: unknown; message: string; retry: () => void }>) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
      {getApiErrorMessage(error, message)}
      <Button variant="outline" type="button" onClick={retry}>
        Retry
      </Button>
    </div>
  );
}

function VendorReview({
  vendorId,
  dates,
  canWrite,
  canReadOrders,
}: Readonly<{
  vendorId: string;
  dates: PerformanceDates;
}> &
  Access) {
  const performance = useVendorPerformance(vendorId, dates);
  const evaluations = useVendorEvaluations(vendorId);
  const remove = useDeleteVendorEvaluation(vendorId);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<VendorEvaluation | null>(null);
  const summary = performance.data;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{summary?.vendorName ?? 'Vendor performance'}</CardTitle>
        </CardHeader>
        <CardContent>
          {performance.isPending && (
            <p role="status" className="flex items-center gap-2 text-sm">
              <Spinner /> Loading vendor performance…
            </p>
          )}
          {performance.isError && (
            <LoadError
              error={performance.error}
              message="Could not load vendor performance."
              retry={() => void performance.refetch()}
            />
          )}
          {summary && (
            <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Overall score', `${summary.overallScore}/100 · ${summary.ratingTier}`],
                ['Orders completed', `${summary.completedOrders} of ${summary.totalOrders}`],
                ['On-time delivery', `${summary.onTimeDeliveryRate}%`],
                ['Average delay', `${summary.averageDeliveryDelayDays} days`],
                ['Fulfillment rate', `${summary.qualityFulfillmentRate}%`],
                ['Price accuracy', `${summary.priceAccuracyRate}%`],
                ['Evaluations in summary', summary.totalEvaluations],
                [
                  'Average evaluation',
                  summary.evaluationAverageScore == null
                    ? '—'
                    : `${summary.evaluationAverageScore}/100`,
                ],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-(--muted)">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </CardContent>
      </Card>
      <Card className="min-w-0">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle>Evaluation history</CardTitle>
          {canWrite && summary && (
            <Button type="button" onClick={() => setCreating(true)}>
              Record evaluation
            </Button>
          )}
        </CardHeader>
        {evaluations.isPending && (
          <CardContent>
            <p role="status" className="flex items-center gap-2 text-sm">
              <Spinner /> Loading evaluations…
            </p>
          </CardContent>
        )}
        {evaluations.isError && (
          <CardContent>
            <LoadError
              error={evaluations.error}
              message="Could not load evaluations."
              retry={() => void evaluations.refetch()}
            />
          </CardContent>
        )}
        {evaluations.isSuccess &&
          (evaluations.data.length ? (
            <Table aria-label="Vendor evaluations">
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Delivery</TableHead>
                  <TableHead>Quality</TableHead>
                  <TableHead>Price accuracy</TableHead>
                  <TableHead>Overall</TableHead>
                  <TableHead>Comments</TableHead>
                  {canReadOrders && <TableHead>Purchase order</TableHead>}
                  {canWrite && <TableHead className="text-right">Action</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {evaluations.data.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{entry.evaluationDate}</TableCell>
                    <TableCell>{entry.deliveryScore}</TableCell>
                    <TableCell>{entry.qualityScore}</TableCell>
                    <TableCell>{entry.priceAccuracyScore}</TableCell>
                    <TableCell className="font-medium">{entry.overallScore}/100</TableCell>
                    <TableCell className="min-w-40 break-words whitespace-pre-wrap">
                      {entry.comments || '—'}
                    </TableCell>
                    {canReadOrders && (
                      <TableCell>
                        {entry.purchaseOrderId ? (
                          <Link
                            className="underline"
                            to="/procurement/purchase-orders/$purchaseOrderId"
                            params={{ purchaseOrderId: entry.purchaseOrderId }}
                          >
                            View order
                          </Link>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                    )}
                    {canWrite && (
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            remove.reset();
                            setDeleting(entry);
                          }}
                        >
                          Delete
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <CardContent>
              <p className="text-sm text-(--muted)">No evaluations recorded.</p>
            </CardContent>
          ))}
      </Card>
      {creating && canWrite && summary && (
        <VendorEvaluationDialog
          vendorId={vendorId}
          vendorName={summary.vendorName}
          canReadOrders={canReadOrders}
          onClose={() => setCreating(false)}
        />
      )}
      {deleting && canWrite && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !remove.isPending) setDeleting(null);
          }}
        >
          <DialogContent showCloseButton={!remove.isPending}>
            <DialogTitle>Delete vendor evaluation?</DialogTitle>
            <DialogDescription>
              Remove the evaluation recorded on {deleting.evaluationDate}.
            </DialogDescription>
            {remove.isError && (
              <p className="text-destructive text-sm" role="alert">
                {getApiErrorMessage(remove.error, 'Could not delete the evaluation.')}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={remove.isPending}
                onClick={() => setDeleting(null)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={remove.isPending}
                onClick={() =>
                  remove.mutate(deleting.id, {
                    onSuccess: () => {
                      setDeleting(null);
                      toast.success('Evaluation deleted');
                    },
                  })
                }
              >
                {remove.isPending ? 'Deleting…' : 'Delete evaluation'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

function PerformanceContent({ vendorId, onSelectVendor }: Navigation) {
  const permissions = usePermissions();
  const authorities = permissions.data?.permissions ?? [];
  const superAdmin = permissions.data?.roles.includes('SUPER_ADMIN') ?? false;
  const canRead =
    superAdmin || authorities.includes('ap:read') || authorities.includes('organization:read');
  const canWrite =
    superAdmin || authorities.includes('ap:create') || authorities.includes('organization:write');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [dates, setDates] = useState<PerformanceDates>({});
  const list = useVendorPerformanceList(dates, canRead && !vendorId);
  const invalidRange = !!from && !!to && from > to;

  function applyDates(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!invalidRange) setDates({ fromDate: from || undefined, toDate: to || undefined });
  }

  if (permissions.isPending)
    return (
      <p role="status" className="flex items-center gap-2 text-sm">
        <Spinner /> Checking access…
      </p>
    );
  if (permissions.isError)
    return (
      <LoadError
        error={permissions.error}
        message="Could not check vendor performance access."
        retry={() => void permissions.refetch()}
      />
    );
  if (!canRead) return <p>You don’t have access to vendor performance.</p>;

  return (
    <>
      <form className="flex flex-wrap items-end gap-3" onSubmit={applyDates}>
        <div className="grid gap-2">
          <Label htmlFor="performance-from">Order date from</Label>
          <Input
            id="performance-from"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="performance-to">Order date to</Label>
          <Input
            id="performance-to"
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </div>
        <Button type="submit" variant="outline" disabled={invalidRange}>
          Apply dates
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setFrom('');
            setTo('');
            setDates({});
          }}
        >
          Clear dates
        </Button>
      </form>
      {invalidRange && (
        <p role="alert" className="text-destructive text-sm">
          The end date must be on or after the start date.
        </p>
      )}
      {vendorId ? (
        <VendorReview
          key={vendorId}
          vendorId={vendorId}
          dates={dates}
          canWrite={canWrite}
          canReadOrders={authorities.includes('procurement:read')}
        />
      ) : (
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Vendor scores</CardTitle>
          </CardHeader>
          {list.isPending && (
            <CardContent>
              <p role="status" className="flex items-center gap-2 text-sm">
                <Spinner /> Loading vendor scores…
              </p>
            </CardContent>
          )}
          {list.isError && (
            <CardContent>
              <LoadError
                error={list.error}
                message="Could not load vendor scores."
                retry={() => void list.refetch()}
              />
            </CardContent>
          )}
          {list.isSuccess &&
            (list.data.length ? (
              <Table aria-label="Vendor performance">
                <TableHeader>
                  <TableRow>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Orders</TableHead>
                    <TableHead>Delivery</TableHead>
                    <TableHead>Quality</TableHead>
                    <TableHead>Price accuracy</TableHead>
                    <TableHead>Overall</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Evaluations</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.data.map((summary) => (
                    <TableRow key={summary.vendorId}>
                      <TableCell>
                        <button
                          type="button"
                          className="text-left underline underline-offset-4"
                          onClick={() => onSelectVendor(summary.vendorId)}
                        >
                          {summary.vendorName}
                        </button>
                      </TableCell>
                      <TableCell>{summary.totalOrders}</TableCell>
                      <TableCell>{summary.deliveryScore}</TableCell>
                      <TableCell>{summary.qualityScore}</TableCell>
                      <TableCell>{summary.priceAccuracyScore}</TableCell>
                      <TableCell className="font-medium">{summary.overallScore}/100</TableCell>
                      <TableCell>{summary.ratingTier}</TableCell>
                      <TableCell>{summary.totalEvaluations}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <CardContent>
                <p className="text-sm text-(--muted)">No vendor performance records found.</p>
              </CardContent>
            ))}
        </Card>
      )}
    </>
  );
}

export function VendorPerformancePage({ vendorId, onSelectVendor }: Navigation) {
  const session = useAuthStore((state) => state.sessionVersion);
  return (
    <DashboardShell>
      <div className="mx-auto w-full max-w-6xl space-y-5 pb-10">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-(--rule) pb-6">
          <h1 className="font-display text-4xl font-light tracking-tight">Vendor performance</h1>
          {vendorId && (
            <Button variant="outline" type="button" onClick={() => onSelectVendor()}>
              All vendor scores
            </Button>
          )}
        </header>
        <PerformanceContent key={session} vendorId={vendorId} onSelectVendor={onSelectVendor} />
      </div>
    </DashboardShell>
  );
}
