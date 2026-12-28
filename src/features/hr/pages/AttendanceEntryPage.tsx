import { useState, type SubmitEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import {
  attendanceStatuses,
  type AttendanceRecord,
  type AttendanceStatus,
  useAttendanceList,
  useAttendanceRecord,
  useSaveAttendance,
} from '@/src/features/hr/api/attendance';
import { useEmployees } from '@/src/features/hr/api/employees';
import { AttendanceAccess } from '@/src/features/hr/components/AttendanceAccess';
import { AttendanceEmployeeSelect } from '@/src/features/hr/components/AttendanceEmployeeSelect';
import { attendanceEmployeeName } from '@/src/features/hr/components/AttendanceRecordValues';
import { getApiErrorMessage, toastApiError } from '@/src/lib/api-error';

function AttendanceEntryForm({
  organizationId,
  record,
}: Readonly<{ organizationId: string; record?: AttendanceRecord }>) {
  const navigate = useNavigate();
  const employees = useEmployees(organizationId);
  const save = useSaveAttendance(organizationId);
  const [employeeId, setEmployeeId] = useState(record?.employeeId ?? '');
  const [workDate, setWorkDate] = useState(
    record?.workDate ?? new Date().toISOString().slice(0, 10),
  );
  const [status, setStatus] = useState<AttendanceStatus>(record?.status ?? 'PRESENT');
  const [clockIn, setClockIn] = useState(record?.clockIn ?? '');
  const [clockOut, setClockOut] = useState(record?.clockOut ?? '');
  const [notes, setNotes] = useState(record?.notes ?? '');
  const checkingExisting = !record && Boolean(employeeId && workDate);
  const matches = useAttendanceList(
    organizationId,
    { employeeId, from: workDate, to: workDate },
    checkingExisting,
  );
  const existing = checkingExisting ? matches.data?.[0] : undefined;
  const invalidTimes = Boolean(
    clockOut && (!clockIn || new Date(clockOut + 'Z') < new Date(clockIn + 'Z')),
  );
  const canSave =
    !save.isPending &&
    Boolean(employeeId && workDate) &&
    !invalidTimes &&
    (Boolean(record) ||
      (employees.isSuccess && matches.isSuccess && !existing && !matches.isFetching));

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    save.mutate(
      {
        action: 'record',
        record: {
          employeeId,
          workDate,
          status,
          clockIn: clockIn || null,
          clockOut: clockOut || null,
          notes: notes.trim() || null,
        },
      },
      {
        onSuccess: (saved) => {
          toast.success(record ? 'Attendance corrected' : 'Attendance recorded');
          void navigate({ to: '/hr/attendance/$attendanceId', params: { attendanceId: saved.id } });
        },
        onError: (error) => toastApiError(error, 'Could not save attendance.'),
      },
    );
  }

  return (
    <Card className="max-w-3xl">
      <CardContent>
        <form onSubmit={submit} className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {record ? (
              <>
                <div>
                  <p className="text-sm text-(--muted)">Employee</p>
                  <p>{attendanceEmployeeName(employees.data ?? [], employeeId)}</p>
                </div>
                <div>
                  <p className="text-sm text-(--muted)">Work date</p>
                  <p>{workDate}</p>
                </div>
              </>
            ) : (
              <>
                <AttendanceEmployeeSelect
                  id="entry-employee"
                  employees={employees.data ?? []}
                  value={employeeId}
                  onChange={setEmployeeId}
                  disabled={!employees.isSuccess || save.isPending}
                />
                <div className="grid gap-1.5">
                  <Label htmlFor="entry-date">Work date (UTC)</Label>
                  <DatePicker
                    id="entry-date"
                    value={workDate}
                    onChange={setWorkDate}
                    disabled={save.isPending}
                  />
                </div>
              </>
            )}
          </div>
          {!record && employees.isError && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
              Could not load employees.
              <Button type="button" variant="pill-ghost" onClick={() => void employees.refetch()}>
                Retry
              </Button>
            </div>
          )}
          {!record && employees.isSuccess && !employees.data.length && (
            <p className="text-sm text-(--muted)">No employees are available for manual entry.</p>
          )}
          {checkingExisting && matches.isError && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
              Could not check for an existing record.
              <Button type="button" variant="pill-ghost" onClick={() => void matches.refetch()}>
                Retry
              </Button>
            </div>
          )}
          {existing && (
            <p role="status" className="text-sm">
              Attendance is already recorded for this employee on that date.{' '}
              <Link
                to="/hr/attendance/new"
                search={{ recordId: existing.id }}
                className="underline underline-offset-4"
              >
                Correct the existing record
              </Link>
            </p>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="entry-status">Status</Label>
            <Select
              value={status}
              onValueChange={(value) => setStatus(value as AttendanceStatus)}
              disabled={save.isPending}
            >
              <SelectTrigger id="entry-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(attendanceStatuses).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor="entry-clock-in">Clock in (UTC)</Label>
              <Input
                id="entry-clock-in"
                type="datetime-local"
                step="any"
                value={clockIn.slice(0, 23)}
                onChange={(event) => setClockIn(event.target.value)}
                disabled={save.isPending}
              />
            </div>
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor="entry-clock-out">Clock out (UTC)</Label>
              <Input
                id="entry-clock-out"
                type="datetime-local"
                step="any"
                value={clockOut.slice(0, 23)}
                onChange={(event) => setClockOut(event.target.value)}
                disabled={save.isPending}
                aria-invalid={invalidTimes}
              />
            </div>
          </div>
          {invalidTimes && (
            <p role="alert" className="text-sm text-(--accent-deep)">
              Enter a clock-in time on or before the clock-out time.
            </p>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="entry-notes">Notes</Label>
            <Textarea
              id="entry-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={save.isPending}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button asChild variant="pill-ghost" className="border border-(--rule)">
              <Link to="/hr/attendance">Cancel</Link>
            </Button>
            <Button
              type="submit"
              variant="pill-ghost"
              className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
              disabled={!canSave}
            >
              {save.isPending && <Spinner className="size-4" />}
              {record ? 'Save correction' : 'Record attendance'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function AttendanceCorrection({
  organizationId,
  recordId,
}: Readonly<{ organizationId: string; recordId: string }>) {
  const query = useAttendanceRecord(organizationId, recordId);
  if (query.isPending)
    return (
      <p role="status" className="flex items-center gap-2 text-sm">
        <Spinner className="size-4" /> Loading attendance record…
      </p>
    );
  if (query.isError) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
        {getApiErrorMessage(query.error, 'Could not load the record to correct.')}
        <Button type="button" variant="pill-ghost" onClick={() => void query.refetch()}>
          Retry
        </Button>
      </div>
    );
  }
  return (
    <AttendanceEntryForm key={query.data.id} organizationId={organizationId} record={query.data} />
  );
}

export function AttendanceEntryPage({ recordId }: Readonly<{ recordId?: string }>) {
  return (
    <AttendanceAccess
      title={recordId ? 'Correct attendance' : 'Record attendance'}
      description={
        recordId
          ? 'Update the clock times, status, or notes for this record.'
          : 'Manually record attendance for an employee on a specific date.'
      }
      requireWrite
    >
      {({ organizationId }) =>
        recordId ? (
          <AttendanceCorrection organizationId={organizationId} recordId={recordId} />
        ) : (
          <AttendanceEntryForm key={organizationId} organizationId={organizationId} />
        )
      }
    </AttendanceAccess>
  );
}
