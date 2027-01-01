import { useId, useRef, useState, type SubmitEvent } from 'react';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { EmptyMessage } from '@/components/ui/empty';
import { FieldError, FieldSet } from '@/components/ui/field';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { useAccounts } from '@/src/features/finance/api/accounts';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { useAssets } from '../api/assets';
import {
  useDepreciationRun,
  useDepreciationRuns,
  useSaveDepreciationRun,
  type DepreciationLine,
  type DepreciationRun,
  type RunPeriod,
} from '../api/depreciationRuns';
import { AssetNumberField, AssetSelect, readAssetField } from '../components/AssetFields';
import { AssetAccess, useAssetAmount } from './AssetPages';

const monthFormatter = new Intl.DateTimeFormat(undefined, { month: 'long', timeZone: 'UTC' });
const months = Array.from({ length: 12 }, (_, index) =>
  monthFormatter.format(new Date(Date.UTC(2000, index, 1))),
);
const periodLabel = ({ periodYear, periodMonth }: RunPeriod) =>
  `${months[periodMonth - 1]} ${periodYear}`;
const hasPostingAccounts = (line: DepreciationLine) =>
  Boolean(line.debitAccountId && line.creditAccountId);

const RunStatus = ({ status }: Readonly<{ status: DepreciationRun['status'] }>) => (
  <span className="inline-flex rounded-full border border-(--rule) bg-(--paper-2) px-2.5 py-0.5 text-xs capitalize">
    {status.toLowerCase()}
  </span>
);

const RunError = ({ error, retry }: Readonly<{ error: unknown; retry: () => void }>) => (
  <EmptyMessage role="alert" action={{ label: 'Retry', onClick: retry }}>
    {getApiErrorMessage(error, 'Depreciation runs could not be loaded.', {
      403: 'You do not have permission to view depreciation runs.',
      404: 'Depreciation run not found.',
    })}
  </EmptyMessage>
);

const BackToRuns = () => (
  <Button variant="outline" asChild>
    <Link to="/assets/depreciation-runs">Back to depreciation runs</Link>
  </Button>
);

const RunList = ({ permissions }: Readonly<{ permissions: readonly string[] }>) => {
  const query = useDepreciationRuns();
  const amount = useAssetAmount();
  const { runId } = useSearch({ from: '/protected/assets/depreciation-runs' });
  const navigate = useNavigate();
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <DashboardShell
      pageHeader={{
        title: 'Depreciation runs',
        description: 'Review monthly depreciation drafts and posted runs.',
        actions: permissions.includes('assets:write') && (
          <Button asChild>
            <Link to="/assets/depreciation-runs/new">New run</Link>
          </Button>
        ),
      }}
    >
      <Card>
        {query.isPending && <EmptyMessage>Loading depreciation runs…</EmptyMessage>}
        {query.isError && <RunError error={query.error} retry={() => void query.refetch()} />}
        {query.isSuccess && !query.data.length && (
          <EmptyMessage>No depreciation runs yet.</EmptyMessage>
        )}
        {!!query.data?.length && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total depreciation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.map((run) => (
                <TableRow key={run.id}>
                  <TableCell>
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto p-0 underline underline-offset-4"
                      aria-haspopup="dialog"
                      onClick={(event) => {
                        trigger.current = event.currentTarget;
                        void navigate({
                          to: '/assets/depreciation-runs',
                          search: { runId: run.id },
                        });
                      }}
                    >
                      {periodLabel(run)}
                    </Button>
                  </TableCell>
                  <TableCell>
                    <RunStatus status={run.status} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {amount(run.totalDepreciation)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      {runId && (
        <RunDetailSheet
          key={runId}
          id={runId}
          permissions={permissions}
          onClose={() =>
            void navigate({ to: '/assets/depreciation-runs', search: {}, replace: true })
          }
          onCloseAutoFocus={(event) => {
            if (!trigger.current?.isConnected) return;
            event.preventDefault();
            trigger.current.focus();
          }}
        />
      )}
    </DashboardShell>
  );
};

const RunCreate = () => {
  const [month, setMonth] = useState(() => String(new Date().getMonth() + 1));
  const [validation, setValidation] = useState('');
  const navigate = useNavigate();
  const save = useSaveDepreciationRun();
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) return;
    const periodYear = Number(readAssetField(new FormData(event.currentTarget), 'year'));
    if (!Number.isInteger(periodYear) || periodYear < 1900 || periodYear > 9999) {
      setValidation('Enter a year from 1900 through 9999.');
      return;
    }
    setValidation('');
    save.mutate(
      { periodYear, periodMonth: Number(month) },
      {
        onSuccess: (run) =>
          void navigate({ to: '/assets/depreciation-runs', search: { runId: run.id } }),
      },
    );
  };
  return (
    <DashboardShell
      pageHeader={{
        title: 'New depreciation run',
        description: 'Choose the period to calculate and review before posting.',
        actions: <BackToRuns />,
      }}
    >
      <Card className="max-w-2xl p-5">
        <form className="grid gap-4" onSubmit={submit}>
          <FieldSet className="grid gap-4 sm:grid-cols-2" disabled={save.isPending}>
            <AssetNumberField
              label="Year"
              name="year"
              initialValue={new Date().getFullYear()}
              integer
              required
            />
            <AssetSelect
              label="Month"
              value={month}
              onValueChange={setMonth}
              disabled={save.isPending}
              options={months.map((label, index) => ({ label, value: String(index + 1) }))}
            />
          </FieldSet>
          <p className="text-sm text-(--muted)">
            If a draft already exists for this period, its lines will be recalculated.
          </p>
          {validation && <FieldError>{validation}</FieldError>}
          {save.isError && (
            <FieldError>
              {getApiErrorMessage(save.error, 'The depreciation run could not be created.')}
            </FieldError>
          )}
          <Button
            type="submit"
            className="justify-self-end"
            disabled={save.isPending}
            aria-busy={save.isPending}
          >
            {save.isPending && <Spinner aria-hidden="true" />}
            {save.isPending ? 'Calculating…' : 'Calculate draft'}
          </Button>
        </form>
      </Card>
    </DashboardShell>
  );
};

const PostRun = ({ run, skipped }: Readonly<{ run: DepreciationRun; skipped: number }>) => {
  const [open, setOpen] = useState(false);
  const save = useSaveDepreciationRun();
  const hasEligibleLines = (run.lines ?? []).some(hasPostingAccounts);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (save.isPending) return;
        if (next) save.reset();
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button disabled={!hasEligibleLines}>Post to GL</Button>
      </DialogTrigger>
      <DialogContent showCloseButton={!save.isPending}>
        <DialogTitle>Post depreciation to the general ledger</DialogTitle>
        <DialogDescription>
          This posts depreciation for {periodLabel(run)} and updates accumulated depreciation on
          eligible assets.
        </DialogDescription>
        {skipped > 0 && (
          <p className="text-sm" role="status">
            {skipped} {skipped === 1 ? 'line will' : 'lines will'} be skipped because GL accounts
            are missing.
          </p>
        )}
        {save.isError && (
          <FieldError>
            {getApiErrorMessage(save.error, 'The depreciation run could not be posted.')}
          </FieldError>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={save.isPending}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={save.isPending || !hasEligibleLines || run.status !== 'DRAFT'}
            aria-busy={save.isPending}
            onClick={() =>
              save.mutate(
                { id: run.id },
                {
                  onSuccess: () => {
                    setOpen(false);
                    toast.success('Depreciation run posted.');
                  },
                },
              )
            }
          >
            {save.isPending && <Spinner aria-hidden="true" />}
            {save.isPending ? 'Posting…' : 'Confirm posting'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const RunDetailSheet = ({
  id,
  permissions,
  onClose,
  onCloseAutoFocus,
}: Readonly<{
  id: string;
  permissions: readonly string[];
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}>) => {
  const query = useDepreciationRun(id);
  const assets = useAssets();
  const accounts = useAccounts({}, permissions.includes('account:read'));
  const amount = useAssetAmount();
  const titleId = useId();
  const run = query.data;
  const lines = run?.lines ?? [];
  const skipped = lines.filter((line) => !hasPostingAccounts(line)).length;
  const byAssetId = new Map(assets.data?.map((asset) => [asset.id, asset]));
  const byAccountId = new Map(
    accounts.data?.map((account) => [account.id, `${account.code} · ${account.name}`]),
  );
  const accountName = (id: string | null) => (id ? (byAccountId.get(id) ?? id) : 'Missing');
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        className="gap-0 overflow-hidden sm:max-w-4xl"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <SheetHeader className="pr-12">
          <SheetTitle>{run ? periodLabel(run) : 'Depreciation run'}</SheetTitle>
          <SheetDescription>
            Review depreciation by asset and the accounts used for posting.
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {query.isPending && <p role="status">Loading depreciation run…</p>}
          {query.isError && (
            <Card>
              <RunError error={query.error} retry={() => void query.refetch()} />
            </Card>
          )}
          {run && (
            <div className="grid gap-5">
              <Card className="gap-4 p-5">
                <dl className="grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt>Status</dt>
                    <dd>
                      <RunStatus status={run.status} />
                    </dd>
                  </div>
                  <div>
                    <dt>
                      {run.status === 'POSTED' ? 'Posted depreciation' : 'Calculated depreciation'}
                    </dt>
                    <dd>{amount(run.totalDepreciation)}</dd>
                  </div>
                  {run.postedAt && (
                    <div>
                      <dt>Posted at</dt>
                      <dd>{new Date(run.postedAt).toLocaleString()}</dd>
                    </div>
                  )}
                  {run.status === 'POSTED' && (
                    <div>
                      <dt>Journal entry</dt>
                      <dd className="break-all">{run.journalEntryId ?? 'None'}</dd>
                    </div>
                  )}
                </dl>
                {run.status === 'DRAFT' && lines.length > 0 && skipped === lines.length && (
                  <FieldError>
                    Set the depreciation expense and accumulated depreciation accounts, then
                    recalculate this draft before posting.
                  </FieldError>
                )}
                {run.status === 'DRAFT' && skipped > 0 && skipped < lines.length && (
                  <p role="status" className="text-sm text-(--muted)">
                    Lines marked “Missing GL accounts” will be skipped if you post this draft.
                  </p>
                )}
              </Card>
              <Card>
                <h2 id={titleId} className="font-display px-5 pt-5 text-xl">
                  Depreciation lines
                </h2>
                {lines.length === 0 && (
                  <EmptyMessage>No assets have depreciation for this period.</EmptyMessage>
                )}
                {lines.length > 0 && (
                  <Table aria-labelledby={titleId}>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Asset</TableHead>
                        <TableHead>Debit account</TableHead>
                        <TableHead>Credit account</TableHead>
                        <TableHead className="text-right">Depreciation</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lines.map((line) => {
                        const asset = byAssetId.get(line.assetId);
                        return (
                          <TableRow key={line.id}>
                            <TableCell>
                              <Link
                                className="font-medium underline underline-offset-4"
                                to="/assets/$assetId"
                                params={{ assetId: line.assetId }}
                              >
                                {asset ? `${asset.assetNumber} · ${asset.name}` : line.assetId}
                              </Link>
                              {!hasPostingAccounts(line) && (
                                <p className="text-xs text-(--muted)">
                                  {run.status === 'POSTED'
                                    ? 'Skipped · Missing GL accounts'
                                    : 'Missing GL accounts'}
                                </p>
                              )}
                            </TableCell>
                            <TableCell>{accountName(line.debitAccountId)}</TableCell>
                            <TableCell>{accountName(line.creditAccountId)}</TableCell>
                            <TableCell className="text-right tabular-nums">
                              {amount(line.depreciationAmount)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </Card>
            </div>
          )}
        </div>
        {run?.status === 'DRAFT' && permissions.includes('assets:approve') && (
          <SheetFooter className="shrink-0">
            <PostRun run={run} skipped={skipped} />
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
};

export const DepreciationRunsPage = () => (
  <AssetAccess title="Depreciation runs">
    {(permissions) => <RunList permissions={permissions} />}
  </AssetAccess>
);

export const DepreciationRunCreatePage = () => (
  <AssetAccess title="New depreciation run">
    {(permissions) =>
      permissions.includes('assets:write') ? (
        <RunCreate />
      ) : (
        <DashboardShell pageHeader={{ title: 'New depreciation run', actions: <BackToRuns /> }}>
          <p role="alert">You do not have permission to create depreciation runs.</p>
        </DashboardShell>
      )
    }
  </AssetAccess>
);
