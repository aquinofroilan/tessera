import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';

type DepartmentIdentity = Readonly<{
  id: string;
  code: string;
  name: string;
  isActive?: boolean;
  active?: boolean;
}>;

export type Department = DepartmentIdentity &
  Readonly<{
    description: string | null;
    parentId: string | null;
  }>;

export type DepartmentNode = DepartmentIdentity & Readonly<{ children: readonly DepartmentNode[] }>;

type CreateDepartment = Readonly<{
  code: string;
  name: string;
  description?: string;
  parentId: string | null;
}>;

const endpoint = '/api/v1/hr/departments';
const key = (organizationId: string) => ['hr', 'departments', organizationId] as const;
const departmentUrl = (id: string) => `${endpoint}/${encodeURIComponent(id)}`;

export const departmentIsActive = (department: DepartmentIdentity) =>
  department.isActive ?? department.active;

export const useDepartments = (organizationId: string) =>
  useQuery({
    queryKey: [...key(organizationId), 'list'],
    queryFn: ({ signal }): Promise<Department[]> => axios.get(endpoint, { signal }),
    retry: false,
  });

export const useDepartment = (organizationId: string, id: string) =>
  useQuery({
    queryKey: [...key(organizationId), 'detail', id],
    queryFn: ({ signal }): Promise<Department> => axios.get(departmentUrl(id), { signal }),
    retry: false,
  });

export const useDepartmentChart = (organizationId: string) =>
  useQuery({
    queryKey: [...key(organizationId), 'chart'],
    queryFn: ({ signal }): Promise<DepartmentNode[]> =>
      axios.get(`${endpoint}/org-chart`, { signal }),
    retry: false,
  });

export const useSaveDepartment = (organizationId: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (
      request: CreateDepartment | Readonly<{ id: string; parentId: string | null }>,
    ): Promise<Department> => {
      if ('id' in request)
        return axios.put(`${departmentUrl(request.id)}/parent`, { parentId: request.parentId });
      return axios.post(endpoint, request);
    },
    onSuccess: (department) => {
      client.setQueryData([...key(organizationId), 'detail', department.id], department);
      void client.invalidateQueries({ queryKey: key(organizationId) });
    },
  });
};
