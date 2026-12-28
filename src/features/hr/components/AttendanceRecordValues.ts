import type { Employee } from '@/src/features/hr/types/employees';

export const attendanceEmployeeName = (employees: readonly Employee[], employeeId: string) => {
  const employee = employees.find(({ id }) => id === employeeId);
  return employee ? employee.firstName + ' ' + employee.lastName : 'Employee unavailable';
};

export const attendanceClockTime = (value: string | null) => {
  return value ? value.replace('T', ' ').slice(0, 19) : '—';
};

export const attendanceDuration = (minutes: number | null) => {
  return minutes === null ? '—' : Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm';
};
