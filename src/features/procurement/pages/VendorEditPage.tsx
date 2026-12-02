import { useEffect } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { VendorForm } from '@/src/features/procurement/components/VendorForm';
import { useVendor } from '@/src/features/procurement/api/vendors';
import type { VendorResponse } from '@/src/features/procurement/types/vendors';
import { toastApiError } from '@/src/lib/api-error';

type VendorEditPageProps = Readonly<{
  vendorId: string;
}>;

export function VendorEditPage({ vendorId }: VendorEditPageProps) {
  const navigate = useNavigate();
  const vendorQuery = useVendor(vendorId);
  const { error, isError, refetch } = vendorQuery;
  const vendor = vendorQuery.data;

  useEffect(() => {
    const toastId = `procurement-vendor-edit-error-${vendorId}`;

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

  const handleSaved = (updatedVendor: VendorResponse) => {
    void navigate({
      to: '/procurement/vendors/$vendorId',
      params: { vendorId: updatedVendor.id },
    });
  };

  return (
    <DashboardShell>
      <div className="w-full max-w-4xl">
        {vendorQuery.isPending ? (
          <div
            className="flex items-center justify-center gap-2 p-12 text-sm text-(--muted)"
            aria-live="polite"
          >
            <Spinner className="size-4 text-(--accent)" aria-label="Loading vendor" />
            <span>Loading vendor…</span>
          </div>
        ) : !vendor ? (
          <div className="rounded-xl border border-(--rule) bg-(--card) p-8 text-center">
            <p className="text-sm text-(--muted)" role="alert">
              Vendor data is unavailable. Use the retry action in the notification to try again.
            </p>
            <Button asChild variant="pill-ghost" className="mt-4 border border-(--rule)">
              <Link to="/procurement/vendors">View vendors</Link>
            </Button>
          </div>
        ) : !vendor.isActive ? (
          <div className="rounded-xl border border-(--rule) bg-(--card) p-8 text-center">
            <p className="text-sm text-(--muted)">
              Inactive vendors cannot be updated. Reactivation is not available in the current API.
            </p>
            <Button asChild variant="pill-ghost" className="mt-4 border border-(--rule)">
              <Link to="/procurement/vendors/$vendorId" params={{ vendorId: vendor.id }}>
                View vendor
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <header className="mb-7 flex flex-wrap items-end justify-between gap-5 border-b border-(--rule) pb-6">
              <div>
                <p className="mb-2 font-mono text-[10px] tracking-[0.14em] text-(--muted) uppercase">
                  Procurement / Vendors
                </p>
                <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
                  Edit vendor
                </h1>
                <p className="mt-2.5 text-[15px] text-(--ink-soft)">{vendor.name}</p>
              </div>
              <Button asChild variant="pill-ghost" className="border border-(--rule)">
                <Link to="/procurement/vendors/$vendorId" params={{ vendorId: vendor.id }}>
                  Back to vendor
                </Link>
              </Button>
            </header>
            <VendorForm
              key={vendor.id}
              vendor={vendor}
              onSaved={handleSaved}
              onCancel={() => {
                void navigate({
                  to: '/procurement/vendors/$vendorId',
                  params: { vendorId: vendor.id },
                });
              }}
            />
          </>
        )}
      </div>
    </DashboardShell>
  );
}
