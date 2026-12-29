import { Link } from '@tanstack/react-router';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { UserGroupIcon } from '@/components/ui/hugeicons';
import { useEmployees } from '@/src/features/hr/api/employees';

export const HrHomePage = () => {
  const employees = useEmployees();

  return (
    <DashboardShell
      pageHeader={{
        title: 'Human Resources',
        description: 'Manage your people and everyday employee workflows.',
      }}
    >
      <Tabs defaultValue="employees" className="gap-4">
        <TabsList
          aria-label="Human Resources overview"
          className="border border-(--rule) bg-(--paper-2)"
        >
          <TabsTrigger value="employees">Employees</TabsTrigger>
          <TabsTrigger value="self-service">Self-service</TabsTrigger>
        </TabsList>
        <TabsContent value="employees">
          <Card>
            <CardHeader className="flex-row items-center gap-3">
              <span
                className="grid size-10 place-items-center rounded-lg bg-(--paper-2)"
                aria-hidden="true"
              >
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
        </TabsContent>
        <TabsContent value="self-service">
          <Card>
            <CardHeader>
              <CardTitle>My profile</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <Link to="/hr/me" className="text-sm font-medium underline underline-offset-4">
                View your profile and request leave
              </Link>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardShell>
  );
};
