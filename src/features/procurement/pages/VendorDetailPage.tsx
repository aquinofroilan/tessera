import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { useCurrencies } from '@/src/features/finance/api/currencies';
import { VendorDeactivateDialog } from '@/src/features/procurement/components/VendorDeactivateDialog';
import { useVendor } from '@/src/features/procurement/api/vendors';
import type { VendorResponse } from '@/src/features/procurement/types/vendors';
import { toastApiError } from '@/src/lib/api-error';

type VendorDetailPageProps = Readonly<{
  vendorId: string;
}>;

function DetailItem({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="border-rule-soft grid gap-1 border-b py-3 last:border-b-0 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-muted text-sm">{label}</dt>
      <dd className="text-ink min-w-0 text-sm">{children}</dd>
    </div>
  );
}

function formatDate(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function getVendorStatusClass(status: VendorResponse['status']) {
  if (status === 'ACTIVE') return 'bg-moss-soft text-moss';
  if (status === 'BLOCKED') return 'bg-accent/10 text-accent-deep';
  return 'bg-paper-2 text-muted';
}

export function VendorDetailPage({ vendorId }: VendorDetailPageProps) {
  const navigate = useNavigate();
  const [isDeactivateDialogOpen, setDeactivateDialogOpen] = useState(false);
  const vendorQuery = useVendor(vendorId);
  const currenciesQuery = useCurrencies();
  const {
    error: currenciesError,
    isError: currenciesIsError,
    isPending: currenciesIsPending,
    refetch: refetchCurrencies,
  } = currenciesQuery;
  const { error, isError, refetch } = vendorQuery;
  const vendor = vendorQuery.data;
  const currency = currenciesQuery.data?.find((item) => item.id === vendor?.currencyId);
  const currencyLabel = !vendor?.currencyId
    ? '—'
    : currency
      ? `${currency.symbol} ${currency.code}`
      : currenciesIsPending
        ? 'Loading…'
        : currenciesIsError
          ? 'Unavailable'
          : 'Unknown currency';

  useEffect(() => {
    const toastId = `procurement-vendor-detail-error-${vendorId}`;

    if (isError) {
      toastApiError(
        error,
        'Vendor details could not be loaded. Check your connection and try again.',
        {
          403: 'You do not have permission to view vendors. Ask an administrator for ap:read access.',
        },
        {
          id: toastId,
          action: {
            label: 'Retry',
            onClick: () => {
              void refetch();
            },
          },
        },
      );
    } else {
      toast.dismiss(toastId);
    }
  }, [vendorId, error, isError, refetch]);

  useEffect(() => {
    const toastId = `procurement-vendor-currencies-${vendorId}`;

    if (currenciesIsError) {
      toastApiError(
        currenciesError,
        'Currency information could not be loaded. Vendor details remain available.',
        {
          403: 'You do not have permission to view currencies. Ask an administrator to grant access.',
        },
        {
          id: toastId,
          action: {
            label: 'Retry',
            onClick: () => {
              void refetchCurrencies();
            },
          },
        },
      );
    } else {
      toast.dismiss(toastId);
    }
  }, [currenciesError, currenciesIsError, refetchCurrencies, vendorId]);

  return (
    <DashboardShell>
      {vendorQuery.isPending ? (
        <div
          className="text-muted flex w-full items-center justify-center gap-2 p-12 text-sm"
          aria-live="polite"
        >
          <Spinner className="text-accent size-4" aria-label="Loading vendor" />
          <span>Loading vendor…</span>
        </div>
      ) : !vendor ? (
        <div className="border-rule bg-card w-full rounded-xl border p-8 text-center">
          <p className="text-muted text-sm" role="alert">
            Vendor data is unavailable. Use the retry action in the notification to try again.
          </p>
          <Button asChild variant="pill-ghost" className="border-rule mt-4 border">
            <Link to="/procurement/vendors">View vendors</Link>
          </Button>
        </div>
      ) : (
        <div className="w-full">
          <header className="border-rule mb-7 flex flex-wrap items-end justify-between gap-5 border-b pb-6">
            <div>
              <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
                {vendor.name}
              </h1>
              <p className="text-ink-soft mt-2.5 text-[15px]">
                Vendor contact and payment information.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${getVendorStatusClass(vendor.status)}`}
              >
                {vendor.status.toLowerCase()}
              </span>
              <Button asChild variant="outline">
                <Link to="/procurement/vendor-performance" search={{ vendorId: vendor.id }}>
                  View performance
                </Link>
              </Button>
              <Button asChild variant="pill-ghost" className="bg-ink text-paper hover:bg-accent">
                <Link to="/procurement/vendors/$vendorId/edit" params={{ vendorId: vendor.id }}>
                  Edit vendor
                </Link>
              </Button>
              {vendor.status === 'ACTIVE' ? (
                <Button
                  type="button"
                  variant="pill-ghost"
                  className="border-rule text-accent-deep border"
                  onClick={() => setDeactivateDialogOpen(true)}
                >
                  Deactivate
                </Button>
              ) : null}
            </div>
          </header>

          <div className="grid w-full gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(260px,0.8fr)]">
            <Card>
              <CardHeader>
                <h2 className="font-display text-xl font-light">Vendor details</h2>
                <p className="text-ink-soft text-sm">
                  Contact information and purchasing defaults.
                </p>
              </CardHeader>
              <CardContent>
                <dl>
                  <DetailItem label="Vendor name">{vendor.name}</DetailItem>
                  <DetailItem label="Contact name">{vendor.contactName || '—'}</DetailItem>
                  <DetailItem label="Contact email">
                    {vendor.contactEmail ? (
                      <a
                        href={`mailto:${vendor.contactEmail}`}
                        className="underline decoration-transparent underline-offset-4 hover:decoration-current"
                      >
                        {vendor.contactEmail}
                      </a>
                    ) : (
                      '—'
                    )}
                  </DetailItem>
                  <DetailItem label="Contact phone">{vendor.contactPhone || '—'}</DetailItem>
                  <DetailItem label="Payment terms">
                    {vendor.paymentTermDays} {vendor.paymentTermDays === 1 ? 'day' : 'days'}
                  </DetailItem>
                  <DetailItem label="Currency">{currencyLabel}</DetailItem>
                  <DetailItem label="Tax ID">{vendor.taxId || '—'}</DetailItem>
                  <DetailItem label="Default expense account ID">
                    <span className="font-mono text-xs">
                      {vendor.defaultExpenseAccountId || '—'}
                    </span>
                  </DetailItem>
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="font-display text-xl font-light">Record information</h2>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm">
                <div>
                  <p className="text-muted">Vendor ID</p>
                  <p className="text-ink-soft mt-1 font-mono text-xs break-all">{vendor.id}</p>
                </div>
                <div>
                  <p className="text-muted">Created</p>
                  <p className="text-ink-soft mt-1">{formatDate(vendor.createdAt)}</p>
                </div>
                <div>
                  <p className="text-muted">Last updated</p>
                  <p className="text-ink-soft mt-1">{formatDate(vendor.updatedAt)}</p>
                </div>
                <Button asChild variant="pill-ghost" className="border-rule mt-2 w-fit border">
                  <Link to="/procurement/vendors">View all vendors</Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="xl:col-span-2">
              <CardHeader>
                <h2 className="font-display text-xl font-light">Billing and payment details</h2>
                <p className="text-ink-soft text-sm">
                  Vendor billing address and settlement instructions.
                </p>
              </CardHeader>
              <CardContent className="grid gap-8 md:grid-cols-2">
                <section>
                  <h3 className="text-ink mb-2 font-medium">Billing address</h3>
                  <dl>
                    <DetailItem label="Street">{vendor.billingStreet || '—'}</DetailItem>
                    <DetailItem label="City">{vendor.billingCity || '—'}</DetailItem>
                    <DetailItem label="Country">{vendor.billingCountry || '—'}</DetailItem>
                    <DetailItem label="Postal code">{vendor.billingPostalCode || '—'}</DetailItem>
                  </dl>
                </section>
                <section>
                  <h3 className="text-ink mb-2 font-medium">Payment instructions</h3>
                  <dl>
                    <DetailItem label="Payment method">
                      {vendor.paymentMethod
                        ? vendor.paymentMethod.replaceAll('_', ' ').toLowerCase()
                        : '—'}
                    </DetailItem>
                    <DetailItem label="Bank name">{vendor.bankName || '—'}</DetailItem>
                    <DetailItem label="Account name">{vendor.bankAccountName || '—'}</DetailItem>
                    <DetailItem label="Account number">
                      {vendor.bankAccountNumber || '—'}
                    </DetailItem>
                    <DetailItem label="IBAN">{vendor.bankIban || '—'}</DetailItem>
                    <DetailItem label="SWIFT / BIC">{vendor.bankSwiftBic || '—'}</DetailItem>
                  </dl>
                </section>
              </CardContent>
            </Card>
          </div>
          {vendor.status === 'ACTIVE' ? (
            <VendorDeactivateDialog
              vendor={vendor}
              open={isDeactivateDialogOpen}
              onOpenChange={setDeactivateDialogOpen}
              onDeactivated={() => {
                void navigate({ to: '/procurement/vendors' });
              }}
            />
          ) : null}
        </div>
      )}
    </DashboardShell>
  );
}
