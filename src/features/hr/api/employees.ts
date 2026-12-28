import { useQuery } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import type { Employee } from '@/src/features/hr/types/employees';

export function useEmployees() {
  return useQuery({
    queryKey: ['hr', 'employees'],
    queryFn: () => axios.get<Employee[], Employee[]>('/api/v1/hr/employees'),
  });
}
