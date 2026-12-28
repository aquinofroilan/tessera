import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { axios } from '@/src/lib/axios';

const endpoint = '/api/v1/hr/attendance';

export const attendanceStatuses = {
  PRESENT: 'Present',
  ABSENT: 'Absent',
  ON_LEAVE: 'On leave',
} as const;

export type AttendanceStatus = keyof typeof attendanceStatuses;

export type AttendanceRecord = Readonly<{
  id: string;
  employeeId: string;
  workDate: string;
  clockIn: string | null;
  clockOut: string | null;
  workedMinutes: number | null;
  status: AttendanceStatus;
  notes: string | null;
}>;

type AttendanceFilters = Readonly<{ employeeId?: string; from?: string; to?: string }>;
type ManualAttendance = Omit<AttendanceRecord, 'id' | 'workedMinutes'>;
type AttendanceAction =
  | { action: 'clock-in' | 'clock-out'; employeeId: string }
  | { action: 'record'; record: ManualAttendance };

export const useAttendanceList = (
  organizationId: string,
  filters: AttendanceFilters,
  enabled: boolean,
) => {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: ['hr', 'attendance', session, organizationId, 'list', filters],
    queryFn: ({ signal }) =>
      axios.get<AttendanceRecord[], AttendanceRecord[]>(endpoint, { params: filters, signal }),
    enabled,
  });
};

export const useAttendanceRecord = (organizationId: string, id: string) => {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: ['hr', 'attendance', session, organizationId, 'detail', id],
    queryFn: ({ signal }) =>
      axios.get<AttendanceRecord, AttendanceRecord>(endpoint + '/' + encodeURIComponent(id), {
        signal,
      }),
    enabled: Boolean(id),
  });
};

export const useSaveAttendance = (organizationId: string) => {
  const session = useAuthStore((state) => state.sessionVersion);
  const client = useQueryClient();
  return useMutation({
    mutationFn: (request: AttendanceAction): Promise<AttendanceRecord> =>
      request.action === 'record'
        ? axios.post(endpoint, request.record)
        : axios.post(endpoint + '/' + request.action, { employeeId: request.employeeId }),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ['hr', 'attendance', session, organizationId] }),
  });
};
