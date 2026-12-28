import { AttendanceEntryDialog } from '@/src/features/hr/components/AttendanceEntryDialog';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useAttendanceRecord } from '@/src/features/hr/api/attendance';
import { useEmployees } from '@/src/features/hr/api/employees';
import { AttendanceAccess } from '@/src/features/hr/components/AttendanceAccess';
import {
  attendanceClockTime,
  attendanceDuration,
  attendanceEmployeeName,
} from '@/src/features/hr/components/AttendanceRecordValues';
import { AttendanceStatusBadge } from '@/src/features/hr/components/AttendanceStatusBadge';
import { getApiErrorMessage } from '@/src/lib/api-error';

const AttendanceDetails = ({
  organizationId,
  attendanceId,
  canWrite,
}: Readonly<{ organizationId: string; attendanceId: string; canWrite: boolean }>) => {
  const query = useAttendanceRecord(organizationId, attendanceId);
  const employees = useEmployees(organizationId);

  if (query.isPending)
    return (
      <p className="flex items-center gap-2 text-sm" role="status">
        <Spinner className="size-4" /> Loading attendance record…
      </p>
    );
  if (query.isError) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
        {getApiErrorMessage(query.error, 'Could not load this attendance record.')}
        <Button type="button" variant="pill-ghost" onClick={() => void query.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  const record = query.data;
  const fields = [
    [
      'Employee',
      employees.isPending
        ? 'Loading employee…'
        : attendanceEmployeeName(employees.data ?? [], record.employeeId),
    ],
    ['Work date', record.workDate],
    ['Clock in (UTC)', attendanceClockTime(record.clockIn)],
    ['Clock out (UTC)', attendanceClockTime(record.clockOut)],
    ['Worked', attendanceDuration(record.workedMinutes)],
    ['Status', <AttendanceStatusBadge status={record.status} />],
  ] as const;

  return (
    <Card>
      <CardContent className="grid gap-5">
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {fields.map(([label, value]) => (
            <div key={label}>
              <dt className="text-(--muted)">{label}</dt>
              <dd className="mt-1">{value}</dd>
            </div>
          ))}
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-(--muted)">Notes</dt>
            <dd className="mt-1 wrap-break-word whitespace-pre-wrap">{record.notes || '—'}</dd>
          </div>
        </dl>
        {canWrite && (
          <div>
            <AttendanceEntryDialog
              organizationId={organizationId}
              record={record}
              trigger={
                <Button type="button" variant="pill-ghost" className="border border-(--rule)">
                  Correct record
                </Button>
              }
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export const AttendanceDetailPage = ({ attendanceId }: Readonly<{ attendanceId: string }>) => {
  return (
    <AttendanceAccess
      title="Attendance record"
      description="Review the recorded clock times, status, and notes."
      actions={() => (
        <Button asChild variant="pill-ghost" className="border border-(--rule)">
          <Link to="/hr/attendance">Back to attendance</Link>
        </Button>
      )}
    >
      {({ organizationId, canWrite }) => (
        <AttendanceDetails
          organizationId={organizationId}
          attendanceId={attendanceId}
          canWrite={canWrite}
        />
      )}
    </AttendanceAccess>
  );
};
