import { Link } from '@tanstack/react-router';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { UserGroupIcon } from '@/components/ui/hugeicons';
import { useEmployees } from '@/src/features/hr/api/employees';

export function HrHomePage() {
  const employees = useEmployees();

  return (
    <DashboardShell>
      <div className="w-full">
        <header className="mb-7 border-b border-(--rule) pb-6">
          <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
            Human Resources
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] text-(--ink-soft)">
            Manage your people and everyday employee workflows.
          </p>
        </header>
        <div className="grid gap-5 sm:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center gap-3">
              <span className="grid size-10 place-items-center rounded-lg bg-(--paper-2)" aria-hidden="true">
                <UserGroupIcon size={19} />
              </span>
              <div>
                <CardTitle>Employees</CardTitle>
                <p className="mt-1 text-sm text-(--ink-soft)">
                  {employees.isPending
                    ? 'Loading employee directory…'
                    : employees.isError
                      ? 'Employee directory is unavailable.'
                      : `${employees.data.length} employees`}
                </p>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <Link
                to="/hr/employees"
                className="text-sm font-medium underline underline-offset-4 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                Open employee directory
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>People workflows</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-sm leading-6 text-(--ink-soft)">
                Attendance, leave, and employee self-service are being added to this workspace.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
