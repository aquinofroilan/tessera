import { EmptyMessage } from '@/components/ui/empty';
import { AttendanceEntryDialog } from '@/src/features/hr/components/AttendanceEntryDialog';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAttendanceList, useSaveAttendance } from '@/src/features/hr/api/attendance';
import { useEmployees } from '@/src/features/hr/api/employees';
import { AttendanceAccess } from '@/src/features/hr/components/AttendanceAccess';
import { AttendanceEmployeeSelect } from '@/src/features/hr/components/AttendanceEmployeeSelect';
import {
  attendanceClockTime,
  attendanceDuration,
  attendanceEmployeeName,
} from '@/src/features/hr/components/AttendanceRecordValues';
import { AttendanceStatusBadge } from '@/src/features/hr/components/AttendanceStatusBadge';
import { getApiErrorMessage, toastApiError } from '@/src/lib/api-error';

const Timesheet = ({
  organizationId,
  canWrite,
}: Readonly<{ organizationId: string; canWrite: boolean }>) => {
  const employees = useEmployees(organizationId);
  const [employeeId, setEmployeeId] = useState('');
  const [clockEmployeeId, setClockEmployeeId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const invalidRange = Boolean(from && to && from > to);
  const timesheet = useAttendanceList(
    organizationId,
    { employeeId: employeeId || undefined, from: from || undefined, to: to || undefined },
    !invalidRange,
  );
  const save = useSaveAttendance(organizationId);
  const people = employees.data ?? [];
  const clockEmployees = people.filter(({ status }) => status !== 'TERMINATED');
  const canClock =
    !save.isPending &&
    employees.isSuccess &&
    clockEmployees.some(({ id }) => id === clockEmployeeId);

  const clock = (action: 'clock-in' | 'clock-out') => {
    if (!canClock) return;
    save.mutate(
      { action, employeeId: clockEmployeeId },
      {
        onSuccess: () =>
          toast.success(action === 'clock-in' ? 'Clock-in recorded' : 'Clock-out recorded'),
        onError: (error) => toastApiError(error, 'Could not record attendance.'),
      },
    );
  };

  return (
    <div className="grid min-w-0 gap-5">
      {employees.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          <span>Employee names and selectors could not be loaded.</span>
          <Button type="button" variant="pill-ghost" onClick={() => void employees.refetch()}>
            Retry
          </Button>
        </div>
      )}
      {canWrite && (
        <Card>
          <CardHeader>
            <CardTitle>Clock in or out</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3">
            <div className="w-full sm:max-w-80">
              <AttendanceEmployeeSelect
                id="clock-employee"
                employees={clockEmployees}
                value={clockEmployeeId}
                onChange={setClockEmployeeId}
                disabled={!employees.isSuccess || !clockEmployees.length || save.isPending}
              />
            </div>
            <Button
              type="button"
              variant="pill-ghost"
              className="border border-(--rule)"
              disabled={!canClock}
              onClick={() => clock('clock-in')}
            >
              {save.isPending && save.variables?.action === 'clock-in' && (
                <Spinner className="size-4" />
              )}
              Clock in
            </Button>
            <Button
              type="button"
              variant="pill-ghost"
              className="border border-(--rule)"
              disabled={!canClock}
              onClick={() => clock('clock-out')}
            >
              {save.isPending && save.variables?.action === 'clock-out' && (
                <Spinner className="size-4" />
              )}
              Clock out
            </Button>
            {employees.isSuccess && !clockEmployees.length && (
              <EmptyMessage className="items-start p-0 text-left">
                No employees are available to clock in or out.
              </EmptyMessage>
            )}
          </CardContent>
        </Card>
      )}
      <Card className="min-w-0 overflow-hidden">
        <CardHeader className="gap-4">
          <CardTitle>Timesheet</CardTitle>
          <div className="grid gap-3 sm:grid-cols-3">
            <AttendanceEmployeeSelect
              id="timesheet-employee"
              employees={people}
              value={employeeId}
              onChange={setEmployeeId}
              disabled={!employees.isSuccess}
              allowAll
            />
            <div className="grid gap-1.5">
              <Label htmlFor="attendance-from">From</Label>
              <DatePicker id="attendance-from" value={from} onChange={setFrom} clearable />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="attendance-to">To</Label>
              <DatePicker
                id="attendance-to"
                value={to}
                onChange={setTo}
                invalid={invalidRange}
                clearable
              />
            </div>
          </div>
        </CardHeader>
        {invalidRange ? (
          <CardContent>
            <p role="alert" className="text-sm text-(--accent-deep)">
              The end date must be on or after the start date.
            </p>
          </CardContent>
        ) : timesheet.isPending ? (
          <CardContent>
            <p role="status" className="flex items-center gap-2 text-sm">
              <Spinner className="size-4" /> Loading attendance…
            </p>
          </CardContent>
        ) : timesheet.isError ? (
          <CardContent className="flex flex-wrap items-center gap-3 text-sm" role="alert">
            {getApiErrorMessage(timesheet.error, 'Could not load the timesheet.')}
            <Button type="button" variant="pill-ghost" onClick={() => void timesheet.refetch()}>
              Retry
            </Button>
          </CardContent>
        ) : timesheet.data.length === 0 ? (
          <CardContent>
            <EmptyMessage>No attendance records match these filters.</EmptyMessage>
          </CardContent>
        ) : (
          <CardContent className="p-0">
            <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Work date</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Clock in (UTC)</TableHead>
                  <TableHead>Clock out (UTC)</TableHead>
                  <TableHead>Worked</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {timesheet.data.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>
                      <Link
                        to="/hr/attendance/$attendanceId"
                        params={{ attendanceId: record.id }}
                        className="font-medium underline underline-offset-4"
                      >
                        {record.workDate}
                      </Link>
                    </TableCell>
                    <TableCell>{attendanceEmployeeName(people, record.employeeId)}</TableCell>
                    <TableCell>{attendanceClockTime(record.clockIn)}</TableCell>
                    <TableCell>{attendanceClockTime(record.clockOut)}</TableCell>
                    <TableCell>{attendanceDuration(record.workedMinutes)}</TableCell>
                    <TableCell>
                      <AttendanceStatusBadge status={record.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>
    </div>
  );
};

export const AttendancePage = () => {
  return (
    <AttendanceAccess
      title="Attendance"
      description="Record employee clock times and review attendance by work date."
      actions={(canWrite, organizationId) =>
        canWrite && (
          <AttendanceEntryDialog
            organizationId={organizationId}
            trigger={
              <Button
                type="button"
                variant="pill-ghost"
                className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
              >
                Record attendance
              </Button>
            }
          />
        )
      }
    >
      {({ organizationId, canWrite }) => (
        <Timesheet key={organizationId} organizationId={organizationId} canWrite={canWrite} />
      )}
    </AttendanceAccess>
  );
};
