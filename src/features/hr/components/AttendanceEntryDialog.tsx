import { EmptyMessage } from '@/components/ui/empty';
import { useState, type ReactNode, type SubmitEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
  useSaveAttendance,
} from '@/src/features/hr/api/attendance';
import { useEmployees } from '@/src/features/hr/api/employees';
import { AttendanceEmployeeSelect } from '@/src/features/hr/components/AttendanceEmployeeSelect';
import { attendanceEmployeeName } from '@/src/features/hr/components/AttendanceRecordValues';
import { toastApiError } from '@/src/lib/api-error';

const AttendanceEntryForm = ({
  organizationId,
  record,
  save,
  onClose,
  onCorrect,
}: Readonly<{
  organizationId: string;
  record?: AttendanceRecord;
  save: ReturnType<typeof useSaveAttendance>;
  onClose: () => void;
  onCorrect: (record: AttendanceRecord) => void;
}>) => {
  const navigate = useNavigate();
  const employees = useEmployees(organizationId);
  const [employeeId, setEmployeeId] = useState(record?.employeeId ?? '');
  const [workDate, setWorkDate] = useState(
    record?.workDate ?? new Date().toISOString().slice(0, 10),
  );
  const [status, setStatus] = useState<AttendanceStatus>(record?.status ?? 'PRESENT');
  const [inDate, setInDate] = useState(record?.clockIn?.split('T')[0] ?? '');
  const [inTime, setInTime] = useState(record?.clockIn?.split('T')[1] ?? '');
  const [outDate, setOutDate] = useState(record?.clockOut?.split('T')[0] ?? '');
  const [outTime, setOutTime] = useState(record?.clockOut?.split('T')[1] ?? '');
  const clockIn = inDate && inTime ? inDate + 'T' + inTime : null;
  const clockOut = outDate && outTime ? outDate + 'T' + outTime : null;
  const incompleteTimes =
    Boolean(inDate) !== Boolean(inTime) || Boolean(outDate) !== Boolean(outTime);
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
    !incompleteTimes &&
    (Boolean(record) ||
      (employees.isSuccess && matches.isSuccess && !existing && !matches.isFetching));

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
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
          onClose();
          void navigate({ to: '/hr/attendance/$attendanceId', params: { attendanceId: saved.id } });
        },
        onError: (error) => toastApiError(error, 'Could not save attendance.'),
      },
    );
  };

  return (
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
        <EmptyMessage className="items-start p-0 text-left">
          No employees are available for manual entry.
        </EmptyMessage>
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
          <Button type="button" variant="pill-ghost" onClick={() => onCorrect(existing)}>
            Correct the existing record
          </Button>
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
        <ClockFields
          id="entry-clock-in"
          label="Clock in"
          date={inDate}
          time={inTime}
          onDateChange={setInDate}
          onTimeChange={setInTime}
          disabled={save.isPending}
        />
        <ClockFields
          id="entry-clock-out"
          label="Clock out"
          date={outDate}
          time={outTime}
          onDateChange={setOutDate}
          onTimeChange={setOutTime}
          disabled={save.isPending}
        />
      </div>
      {incompleteTimes && (
        <p role="alert" className="text-sm text-(--accent-deep)">
          Enter both a date and time, or leave both blank.
        </p>
      )}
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
        <Button
          type="button"
          variant="pill-ghost"
          className="border border-(--rule)"
          disabled={save.isPending}
          onClick={onClose}
        >
          Cancel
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
  );
};

const ClockFields = ({
  id,
  label,
  date,
  time,
  onDateChange,
  onTimeChange,
  disabled,
}: Readonly<{
  id: string;
  label: string;
  date: string;
  time: string;
  onDateChange: (value: string) => void;
  onTimeChange: (value: string) => void;
  disabled: boolean;
}>) => {
  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="mb-1 text-sm font-medium">{label} (UTC)</legend>
      <Label htmlFor={id + '-date'} className="sr-only">
        {label} date
      </Label>
      <DatePicker
        id={id + '-date'}
        value={date}
        onChange={onDateChange}
        clearable
        disabled={disabled}
      />
      <Label htmlFor={id + '-time'} className="sr-only">
        {label} time
      </Label>
      <Input
        id={id + '-time'}
        type="time"
        step="any"
        value={time.slice(0, 12)}
        onChange={(event) => onTimeChange(event.target.value)}
        disabled={disabled}
      />
    </fieldset>
  );
};

export const AttendanceEntryDialog = ({
  organizationId,
  record,
  trigger,
}: Readonly<{
  organizationId: string;
  record?: AttendanceRecord;
  trigger: ReactNode;
}>) => {
  const [open, setOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord>();
  const save = useSaveAttendance(organizationId);
  const entry = selectedRecord ?? record;

  const close = () => {
    setOpen(false);
    setSelectedRecord(undefined);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (save.isPending) return;
        if (nextOpen) setOpen(true);
        else close();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl"
        showCloseButton={!save.isPending}
      >
        <div className="grid gap-2">
          <DialogTitle>{entry ? 'Correct attendance' : 'Record attendance'}</DialogTitle>
          <DialogDescription>
            {entry
              ? 'Update clock times, status, or notes for this record.'
              : 'Manually record attendance for an employee on a specific date.'}
          </DialogDescription>
        </div>
        {open && (
          <AttendanceEntryForm
            key={entry?.id ?? organizationId}
            organizationId={organizationId}
            record={entry}
            save={save}
            onClose={close}
            onCorrect={setSelectedRecord}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
