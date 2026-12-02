import { Link, useNavigate } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { VendorForm } from '@/src/features/procurement/components/VendorForm';
import type { VendorResponse } from '@/src/features/procurement/types/vendors';

export function VendorCreatePage() {
  const navigate = useNavigate();

  const handleSaved = (vendor: VendorResponse) => {
    void navigate({
      to: '/procurement/vendors/$vendorId',
      params: { vendorId: vendor.id },
    });
  };

  return (
    <DashboardShell>
      <div className="w-full max-w-4xl">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-5 border-b border-rule pb-6">
          <div>
            <p className="mb-2 font-mono text-[10px] tracking-[0.14em] text-muted uppercase">
              Procurement / Vendors
            </p>
            <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
              Add a vendor
            </h1>
            <p className="mt-2.5 text-[15px] text-ink-soft">
              Add a supplier for purchase requests and orders.
            </p>
          </div>
          <Button asChild variant="pill-ghost" className="border border-rule">
            <Link to="/procurement/vendors">Back to vendors</Link>
          </Button>
        </header>
        <VendorForm
          onSaved={handleSaved}
          onCancel={() => {
            void navigate({ to: '/procurement/vendors' });
          }}
        />
      </div>
    </DashboardShell>
  );
}
