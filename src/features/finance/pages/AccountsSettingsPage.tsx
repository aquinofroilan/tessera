import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Plus } from '@/components/ui/hugeicons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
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
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { useAccounts } from '@/src/features/finance/api/accounts';
import { accountTypes, type AccountType } from '@/src/features/finance/types/accounts';
import { getApiErrorMessage } from '@/src/lib/api-error';

type AccountTypeFilter = 'all' | AccountType;
type AccountStatusFilter = 'all' | 'active' | 'inactive';

const isAccountType = (value: string): value is AccountType =>
  accountTypes.some((type) => type === value);

export function AccountsSettingsPage() {
  const [statusFilter, setStatusFilter] = useState<AccountStatusFilter>('all');
  const [typeFilter, setTypeFilter] = useState<AccountTypeFilter>('all');
  const [parentFilter, setParentFilter] = useState('all');
  const allAccountsQuery = useAccounts();
  const accountsQuery = useAccounts({
    activeOnly: statusFilter === 'all' ? undefined : statusFilter === 'active',
    type: typeFilter === 'all' ? undefined : typeFilter,
    parentId: parentFilter === 'all' ? undefined : parentFilter,
  });
  const accounts = [...(accountsQuery.data ?? [])].sort((first, second) =>
    first.code.localeCompare(second.code, undefined, { numeric: true }),
  );
  const allAccounts = [...(allAccountsQuery.data ?? [])].sort((first, second) =>
    first.code.localeCompare(second.code, undefined, { numeric: true }),
  );
  const accountsById = new Map(allAccounts.map((account) => [account.id, account]));
  const hasFilters = statusFilter !== 'all' || typeFilter !== 'all' || parentFilter !== 'all';

  return (
    <DashboardShell>
      <div className="w-full">
        <header className="mb-7 flex items-end justify-between gap-6 border-b border-(--rule) pb-6 max-sm:block">
          <div>
            <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
              Chart of accounts
            </h1>
            <p className="mt-2.5 text-[15px] text-(--ink-soft)">
              Manage the accounts used to classify this organization’s financial activity.
            </p>
          </div>
          <Button
            asChild
            variant="pill-ghost"
            className="mt-5 bg-(--ink) text-(--paper) hover:bg-(--accent) sm:mt-0"
          >
            <Link to="/finance/accounts/new">
              <Plus size={15} aria-hidden="true" />
              Add account
            </Link>
          </Button>
        </header>

        <section aria-labelledby="accounts-heading">
          <Card className="overflow-hidden">
            <CardHeader className="flex-row flex-wrap items-end justify-between gap-4 border-b border-(--rule) px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="accounts-heading"
                  className="font-display text-lg font-[380] tracking-[-0.01em]"
                >
                  Organization accounts
                </h2>
                <p className="text-sm text-(--ink-soft)">
                  {accountsQuery.isPending
                    ? 'Loading accounts…'
                    : accountsQuery.isError
                      ? 'Account count is unavailable.'
                      : `${accounts.length} ${accounts.length === 1 ? 'account' : 'accounts'} match the selected filters.`}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <div className="grid gap-1.5">
                  <label
                    htmlFor="account-status-filter"
                    className="text-xs font-medium text-(--ink-soft)"
                  >
                    Status
                  </label>
                  <Select
                    value={statusFilter}
                    onValueChange={(value) => {
                      if (value === 'all' || value === 'active' || value === 'inactive') {
                        setStatusFilter(value);
                      }
                    }}
                  >
                    <SelectTrigger id="account-status-filter" className="min-w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All statuses</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <label
                    htmlFor="account-type-filter"
                    className="text-xs font-medium text-(--ink-soft)"
                  >
                    Account type
                  </label>
                  <Select
                    value={typeFilter}
                    onValueChange={(value) => {
                      if (value === 'all') setTypeFilter(value);
                      else if (isAccountType(value)) setTypeFilter(value);
                    }}
                  >
                    <SelectTrigger id="account-type-filter" className="min-w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All types</SelectItem>
                      {accountTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <label
                    htmlFor="account-parent-filter"
                    className="text-xs font-medium text-(--ink-soft)"
                  >
                    Parent account
                  </label>
                  <Select value={parentFilter} onValueChange={setParentFilter}>
                    <SelectTrigger id="account-parent-filter" className="min-w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All parent accounts</SelectItem>
                      {allAccounts.map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.code} · {account.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {allAccountsQuery.isError ? (
                <p className="basis-full text-sm text-(--accent-deep)" role="alert">
                  {getApiErrorMessage(
                    allAccountsQuery.error,
                    'Parent account options could not be loaded.',
                    {
                      403: 'You do not have permission to read account filters. Ask an administrator for account:read access.',
                    },
                  )}
                </p>
              ) : null}
            </CardHeader>
            <CardContent className="p-0">
              {accountsQuery.isError ? (
                <div className="flex flex-col items-start gap-3 p-5 sm:p-6" role="alert">
                  <p className="text-sm text-(--accent-deep)">
                    {getApiErrorMessage(
                      accountsQuery.error,
                      'Accounts could not be loaded. Check your connection and try again.',
                      {
                        403: 'You do not have permission to view accounts. Ask an administrator for account:read access.',
                      },
                    )}
                  </p>
                  <Button
                    type="button"
                    variant="pill-ghost"
                    className="border border-(--rule)"
                    onClick={() => {
                      void accountsQuery.refetch();
                    }}
                  >
                    Retry
                  </Button>
                </div>
              ) : accountsQuery.isPending ? (
                <div
                  className="flex items-center justify-center gap-2 p-8 text-sm text-(--muted)"
                  aria-live="polite"
                >
                  <Spinner className="size-4 text-(--accent)" aria-label="Loading accounts" />
                  <span>Loading accounts…</span>
                </div>
              ) : accounts.length ? (
                <Table className="min-w-[700px]">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Account</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Parent</TableHead>
                      <TableHead>Account status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {accounts.map((account) => {
                      const parent = account.parentId
                        ? accountsById.get(account.parentId)
                        : undefined;

                      return (
                        <TableRow key={account.id}>
                          <TableCell>
                            <Link
                              to="/finance/accounts/$accountId"
                              params={{ accountId: account.id }}
                              className="block w-fit font-medium text-(--ink) hover:underline hover:underline-offset-4 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink)"
                            >
                              {account.name}
                            </Link>
                            <span className="mt-0.5 block font-mono text-xs text-(--muted)">
                              {account.code}
                            </span>
                          </TableCell>
                          <TableCell>{account.type}</TableCell>
                          <TableCell>
                            {account.parentId ? (
                              parent ? (
                                <Link
                                  to="/finance/accounts/$accountId"
                                  params={{ accountId: parent.id }}
                                  className="text-(--ink-soft) hover:underline hover:underline-offset-4"
                                >
                                  {parent.code} · {parent.name}
                                </Link>
                              ) : (
                                <span className="font-mono text-xs text-(--muted)">
                                  {account.parentId}
                                </span>
                              )
                            ) : (
                              <span className="text-(--muted)">Top-level</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1.5">
                              <span className="inline-flex rounded-full bg-(--moss-soft) px-2.5 py-1 text-[11px] font-medium text-(--moss)">
                                {account.isActive ? 'Active' : 'Inactive'}
                              </span>
                              {account.isSystemAccount ? (
                                <span className="inline-flex rounded-full bg-(--paper-2) px-2.5 py-1 text-[11px] font-medium text-(--ink-soft)">
                                  System
                                </span>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              asChild
                              type="button"
                              variant="pill-ghost"
                              size="sm"
                              className="border border-(--rule)"
                            >
                              <Link
                                to="/finance/accounts/$accountId"
                                params={{ accountId: account.id }}
                              >
                                View
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <div className="px-5 py-12 text-center">
                  <h3 className="font-display text-xl">
                    {hasFilters ? 'No accounts match these filters' : 'No accounts configured yet'}
                  </h3>
                  <p className="mt-2 text-sm text-(--muted)">
                    {hasFilters
                      ? 'Try another account type or parent account.'
                      : 'Create the first account for this organization’s chart of accounts.'}
                  </p>
                  {hasFilters ? (
                    <Button
                      type="button"
                      variant="pill-ghost"
                      size="sm"
                      className="mt-4 border border-(--rule)"
                      onClick={() => {
                        setStatusFilter('all');
                        setTypeFilter('all');
                        setParentFilter('all');
                      }}
                    >
                      Clear filters
                    </Button>
                  ) : (
                    <Button
                      asChild
                      variant="pill-ghost"
                      className="mt-4 bg-(--ink) text-(--paper) hover:bg-(--accent)"
                    >
                      <Link to="/finance/accounts/new">
                        <Plus size={15} aria-hidden="true" />
                        Create account
                      </Link>
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </DashboardShell>
  );
}
