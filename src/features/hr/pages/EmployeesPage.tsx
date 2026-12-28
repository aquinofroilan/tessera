import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { useEmployees } from '@/src/features/hr/api/employees';
import type { EmploymentStatus } from '@/src/features/hr/types/employees';
import { getApiErrorMessage } from '@/src/lib/api-error';

function statusClass(status: EmploymentStatus) {
  if (status === 'ACTIVE') return 'bg-(--moss-soft) text-(--moss)';
  if (status === 'ON_LEAVE') return 'bg-(--ochre-soft) text-(--ochre)';
  return 'bg-(--paper-2) text-(--muted)';
}

export function EmployeesPage() {
  const employees = useEmployees();
  const [search, setSearch] = useState('');
  const visibleEmployees = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return (employees.data ?? []).filter((employee) => {
      const name = `${employee.firstName} ${employee.lastName}`.toLocaleLowerCase();
      return (
        !normalizedSearch ||
        name.includes(normalizedSearch) ||
        employee.employeeNumber.toLocaleLowerCase().includes(normalizedSearch) ||
        employee.email?.toLocaleLowerCase().includes(normalizedSearch)
      );
    });
  }, [employees.data, search]);

  return (
    <DashboardShell
      pageHeader={{
        title: 'Employees',
        description: 'Browse and search employee records for the active organization.',
        actions: (
          <Link to="/hr" className="text-sm underline underline-offset-4">
            Human Resources
          </Link>
        ),
      }}
    >
      <div className="w-full">
        <Card>
          <CardHeader className="gap-4 border-b border-(--rule)">
            <CardTitle>Employee directory</CardTitle>
            {employees.isSuccess && (
              <p className="text-sm text-(--ink-soft)">
                {employees.data.length} {employees.data.length === 1 ? 'employee' : 'employees'}
              </p>
            )}
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, employee number, or email"
              aria-label="Search employees"
              className="max-w-md"
            />
          </CardHeader>
          <CardContent className="p-0">
            {employees.isPending ? (
              <div
                className="flex items-center gap-2 p-6 text-sm text-(--muted)"
                aria-live="polite"
              >
                <Spinner className="size-4" aria-label="Loading employees" />
                Loading employees…
              </div>
            ) : employees.isError ? (
              <div className="p-6 text-sm text-(--accent-deep)" role="alert">
                {getApiErrorMessage(employees.error, 'Employees could not be loaded.')}
              </div>
            ) : visibleEmployees.length === 0 ? (
              <p className="p-8 text-center text-sm text-(--muted)">
                {employees.data?.length
                  ? 'No employees match your search.'
                  : 'No employees have been added yet.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-(--rule) font-mono text-[10px] tracking-[0.12em] text-(--muted) uppercase">
                    <tr>
                      <th className="px-5 py-3 font-normal">Employee</th>
                      <th className="px-5 py-3 font-normal">Role</th>
                      <th className="px-5 py-3 font-normal">Hire date</th>
                      <th className="px-5 py-3 font-normal">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleEmployees.map((employee) => (
                      <tr key={employee.id} className="border-b border-(--rule) last:border-0">
                        <td className="px-5 py-3.5">
                          <p className="font-medium">
                            {employee.firstName} {employee.lastName}
                          </p>
                          <p className="text-xs text-(--muted)">
                            {employee.email || employee.employeeNumber}
                          </p>
                        </td>
                        <td className="px-5 py-3.5">{employee.jobTitle || '—'}</td>
                        <td className="px-5 py-3.5 whitespace-nowrap">{employee.hireDate}</td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs ${statusClass(employee.status)}`}
                          >
                            {employee.status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
