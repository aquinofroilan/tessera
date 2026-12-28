import { PageHeader } from '@/src/components/page-header';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { InventoryVariantsTable } from '@/src/features/inventory/components/InventoryVariantsTable';

export function InventoryVariantsPage() {
  return (
    <DashboardShell>
      <div className="w-full">
        <PageHeader
          title="Product variants"
          description="Review variants and their attributes across all products in this organization."
        />

        <InventoryVariantsTable className="mt-0" showHeading={false} />
      </div>
    </DashboardShell>
  );
}
