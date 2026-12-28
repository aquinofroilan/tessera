import { attendanceStatuses, type AttendanceStatus } from '@/src/features/hr/api/attendance';

const colors: Record<AttendanceStatus, string> = {
  PRESENT: 'bg-(--moss-soft) text-(--moss)',
  ABSENT: 'bg-(--paper-2) text-(--ink-soft)',
  ON_LEAVE: 'bg-(--ochre-soft) text-(--ochre)',
};

export const AttendanceStatusBadge = ({ status }: Readonly<{ status: AttendanceStatus }>) => {
  return (
    <span
      className={
        'inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ' +
        colors[status]
      }
    >
      {attendanceStatuses[status]}
    </span>
  );
};
