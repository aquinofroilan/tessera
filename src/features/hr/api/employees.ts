import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { axios } from '@/src/lib/axios';
import type { Employee } from '@/src/features/hr/types/employees';

export const useEmployees = (organizationId?: string) => {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: ['hr', 'employees', session, organizationId],
    queryFn: ({ signal }) => axios.get<Employee[], Employee[]>('/api/v1/hr/employees', { signal }),
  });
};
