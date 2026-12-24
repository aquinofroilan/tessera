import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Check, Pencil, Trash2 } from '@/components/ui/hugeicons';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardEyebrow,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { AccountDeactivateDialog } from '@/src/features/finance/components/AccountDeactivateDialog';
import { AccountEditDialog } from '@/src/features/finance/components/AccountEditDialog';
import {
  useAccount,
  useAccountBalance,
  useActivateAccount,
} from '@/src/features/finance/api/accounts';
import { getApiErrorMessage, getApiErrorStatus, toastApiError } from '@/src/lib/api-error';

type AccountDetailPageProps = Readonly<{
  accountId: string;
}>;

const amountFormatter = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatAmount(amount: number) {
  return amountFormatter.format(amount);
}

function formatTimestamp(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function AccountStatus({ active, isSystem }: Readonly<{ active: boolean; isSystem: boolean }>) {
  return (
    <div className="flex flex-wrap gap-2">
      <span
        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${active ? 'bg-(--moss-soft) text-(--moss)' : 'bg-(--paper-2) text-(--muted)'}`}
      >
        {active ? 'Active' : 'Inactive'}
      </span>
      {isSystem ? (
        <span className="inline-flex rounded-full bg-(--paper-2) px-2.5 py-1 text-xs font-medium text-(--ink-soft)">
          System account
        </span>
      ) : null}
    </div>
  );
}

export function AccountDetailPage({ accountId }: AccountDetailPageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);
  const [asOfDate, setAsOfDate] = useState('');
  const accountQuery = useAccount(accountId);
  const account = accountQuery.data;
  const parentQuery = useAccount(account?.parentId ?? '');
  const balanceQuery = useAccountBalance(account?.id ?? '', asOfDate || undefined);
  const activateMutation = useActivateAccount();
  const status = accountQuery.error ? getApiErrorStatus(accountQuery.error) : undefined;
  const activate = () => {
    if (!account || activateMutation.isPending) return;
    activateMutation.mutate(account.id, {
      onSuccess: (updated) => {
        toast.success('Account reactivated', {
          description: `${updated.code} · ${updated.name} is active again.`,
        });
      },
      onError: (error) =>
        toastApiError(
          error,
          'The account could not be reactivated. Check your connection and try again.',
          {
            403: 'You do not have permission to reactivate accounts. Ask an administrator for account:update access.',
          },
        ),
    });
  };

  return (
    <DashboardShell>
      <div className="w-full">
        {accountQuery.isPending ? (
          <div
            className="flex min-h-64 items-center justify-center gap-2 text-sm text-(--muted)"
            aria-live="polite"
          >
            <Spinner className="size-4 text-(--accent)" aria-label="Loading account" />
            <span>Loading account…</span>
          </div>
        ) : accountQuery.isError ? (
          <div className="flex min-h-64 flex-col items-start justify-center gap-3" role="alert">
            <div>
              <h1 className="font-display text-2xl font-normal">
                {status === 404 ? 'Account not found' : 'Account unavailable'}
              </h1>
              <p className="mt-1 text-sm text-(--accent-deep)">
                {status === 404
                  ? 'This account may have been removed or is not available in this organization.'
                  : getApiErrorMessage(
                      accountQuery.error,
                      'Account details could not be loaded. Check your connection and try again.',
                      {
                        403: 'You do not have permission to view accounts. Ask an administrator for account:read access.',
                      },
                    )}
              </p>
            </div>
            {status !== 404 ? (
              <Button
                type="button"
                variant="pill-ghost"
                className="border border-(--rule)"
                onClick={() => {
                  void accountQuery.refetch();
                }}
              >
                Retry
              </Button>
            ) : null}
          </div>
        ) : account ? (
          <>
            <header className="mb-7 flex flex-wrap items-end justify-between gap-5 border-b border-(--rule) pb-6">
              <div>
                <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-tight font-light tracking-[-0.03em]">
                  {account.name}
                </h1>
                <p className="mt-2 font-mono text-sm text-(--ink-soft)">{account.code}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AccountStatus active={account.isActive} isSystem={account.isSystemAccount} />
                <Button
                  type="button"
                  variant="pill-ghost"
                  className="border border-(--rule)"
                  onClick={() => setIsEditing(true)}
                >
                  <Pencil size={15} />
                  Edit
                </Button>
                {!account.isActive ? (
                  <Button
                    type="button"
                    variant="pill-ghost"
                    className="border border-(--rule)"
                    onClick={activate}
                    disabled={activateMutation.isPending}
                  >
                    {activateMutation.isPending ? (
                      <Spinner className="size-4 text-current" aria-label="Reactivating account" />
                    ) : (
                      <Check size={15} />
                    )}
                    {activateMutation.isPending ? 'Reactivating…' : 'Reactivate'}
                  </Button>
                ) : !account.isSystemAccount ? (
                  <Button
                    type="button"
                    variant="pill-ghost"
                    className="text-(--accent-deep) hover:bg-(--accent-soft)"
                    onClick={() => setIsDeactivating(true)}
                  >
                    <Trash2 size={15} />
                    Deactivate
                  </Button>
                ) : null}
              </div>
            </header>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.6fr)]">
              <Card>
                <CardHeader>
                  <CardEyebrow>Account details</CardEyebrow>
                  <CardTitle>Account information</CardTitle>
                  <CardDescription>Identity and hierarchy for this account.</CardDescription>
                </CardHeader>
                <CardContent>
                  <dl className="grid gap-5 sm:grid-cols-2">
                    <div className="min-w-0">
                      <dt className="font-mono text-[10px] tracking-[0.12em] text-(--muted) uppercase">
                        Account type
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-(--ink)">{account.type}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="font-mono text-[10px] tracking-[0.12em] text-(--muted) uppercase">
                        Parent account
                      </dt>
                      <dd className="mt-1 text-sm text-(--ink)">
                        {account.parentId ? (
                          <Link
                            to="/finance/accounts/$accountId"
                            params={{ accountId: account.parentId }}
                            className="font-mono text-(--ink-soft) hover:underline hover:underline-offset-4"
                          >
                            {parentQuery.data
                              ? `${parentQuery.data.code} · ${parentQuery.data.name}`
                              : account.parentId}
                          </Link>
                        ) : (
                          'Top-level account'
                        )}
                      </dd>
                    </div>
                    <div className="min-w-0 sm:col-span-2">
                      <dt className="font-mono text-[10px] tracking-[0.12em] text-(--muted) uppercase">
                        Description
                      </dt>
                      <dd className="mt-1 text-sm break-words whitespace-pre-wrap text-(--ink)">
                        {account.description?.trim() || '—'}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="font-mono text-[10px] tracking-[0.12em] text-(--muted) uppercase">
                        Created
                      </dt>
                      <dd className="mt-1 text-sm text-(--ink-soft)">
                        {formatTimestamp(account.createdAt)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="font-mono text-[10px] tracking-[0.12em] text-(--muted) uppercase">
                        Updated
                      </dt>
                      <dd className="mt-1 text-sm text-(--ink-soft)">
                        {formatTimestamp(account.updatedAt)}
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardEyebrow>Account balance</CardEyebrow>
                      <CardTitle className="font-display text-3xl font-normal text-(--ink)">
                        {balanceQuery.isSuccess ? formatAmount(balanceQuery.data.balance) : '—'}
                      </CardTitle>
                    </div>
                    <div className="grid gap-1.5">
                      <label
                        htmlFor="account-balance-as-of-date"
                        className="text-xs font-medium text-(--ink-soft)"
                      >
                        As of date
                      </label>
                      <Input
                        id="account-balance-as-of-date"
                        type="date"
                        value={asOfDate}
                        onChange={(event) => setAsOfDate(event.target.value)}
                        className="w-40"
                      />
                    </div>
                  </div>
                  <CardDescription>
                    {asOfDate ? `Balance through ${asOfDate}.` : 'Current account balance.'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {balanceQuery.isPending ? (
                    <div
                      className="flex items-center gap-2 py-2 text-sm text-(--muted)"
                      aria-live="polite"
                    >
                      <Spinner className="size-4 text-(--accent)" aria-label="Loading balance" />
                      <span>Loading balance…</span>
                    </div>
                  ) : balanceQuery.isError ? (
                    <div className="grid justify-items-start gap-3" role="alert">
                      <p className="text-sm text-(--accent-deep)">
                        {getApiErrorMessage(
                          balanceQuery.error,
                          'The account balance could not be loaded. Check your connection and try again.',
                          {
                            403: 'You do not have permission to read account balances. Ask an administrator for account:read access.',
                          },
                        )}
                      </p>
                      <Button
                        type="button"
                        variant="pill-ghost"
                        size="sm"
                        className="border border-(--rule)"
                        onClick={() => {
                          void balanceQuery.refetch();
                        }}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : (
                    <dl className="grid gap-3 border-t border-(--rule) pt-4 text-sm">
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-(--muted)">Total debits</dt>
                        <dd className="font-mono text-(--ink) tabular-nums">
                          {formatAmount(balanceQuery.data.totalDebits)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-(--muted)">Total credits</dt>
                        <dd className="font-mono text-(--ink) tabular-nums">
                          {formatAmount(balanceQuery.data.totalCredits)}
                        </dd>
                      </div>
                    </dl>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : null}
      </div>
      {account && isEditing ? (
        <AccountEditDialog
          key={account.id}
          account={account}
          onOpenChange={(open) => {
            if (!open) setIsEditing(false);
          }}
        />
      ) : null}
      {account && isDeactivating ? (
        <AccountDeactivateDialog
          key={account.id}
          account={account}
          onOpenChange={(open) => {
            if (!open) setIsDeactivating(false);
          }}
        />
      ) : null}
    </DashboardShell>
  );
}
