import { AccountCreateForm } from '@/src/features/finance/components/AccountCreateForm';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';

export function AccountCreatePage() {
  return (
    <DashboardShell>
      <AccountCreateForm />
    </DashboardShell>
  );
}
