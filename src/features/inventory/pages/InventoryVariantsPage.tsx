import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { InventoryVariantsTable } from '@/src/features/inventory/components/InventoryVariantsTable';

export function InventoryVariantsPage() {
  return (
    <DashboardShell
      pageHeader={{
        title: 'Product variants',
        description:
          'Review variants and their attributes across all products in this organization.',
      }}
    >
      <div className="w-full">
        <InventoryVariantsTable className="mt-0" showHeading={false} />
      </div>
    </DashboardShell>
  );
}
