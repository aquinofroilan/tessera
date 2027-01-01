import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import type {
  CreateVendorRequest,
  UpdateVendorRequest,
  VendorResponse,
} from '@/src/features/procurement/types/vendors';

const VENDORS_ENDPOINT = '/api/v1/procurement/vendors';
const VENDORS_QUERY_KEY = ['procurement', 'vendors'] as const;

export const getVendors = (): Promise<VendorResponse[]> => axios.get(VENDORS_ENDPOINT);

export const getVendor = (id: string): Promise<VendorResponse> =>
  axios.get(`${VENDORS_ENDPOINT}/${encodeURIComponent(id)}`);

export const createVendor = (body: CreateVendorRequest): Promise<VendorResponse> =>
  axios.post(VENDORS_ENDPOINT, body);

export const updateVendor = (id: string, body: UpdateVendorRequest): Promise<VendorResponse> =>
  axios.put(`${VENDORS_ENDPOINT}/${encodeURIComponent(id)}`, body);

export const deactivateVendor = (id: string): Promise<VendorResponse> =>
  axios.delete(`${VENDORS_ENDPOINT}/${encodeURIComponent(id)}`);

export const useVendors = () =>
  useQuery({
    queryKey: VENDORS_QUERY_KEY,
    queryFn: getVendors,
    retry: false,
  });

export const useVendor = (id: string) =>
  useQuery({
    queryKey: [...VENDORS_QUERY_KEY, id],
    queryFn: () => getVendor(id),
    enabled: Boolean(id),
    retry: false,
  });

export const useCreateVendor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createVendor,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: VENDORS_QUERY_KEY }),
  });
};

export const useUpdateVendor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateVendorRequest }) => updateVendor(id, body),
    onSuccess: async (vendor, variables) => {
      queryClient.setQueryData([...VENDORS_QUERY_KEY, variables.id], vendor);
      await queryClient.invalidateQueries({ queryKey: VENDORS_QUERY_KEY });
    },
  });
};

export const useDeactivateVendor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deactivateVendor,
    onSuccess: async (vendor, id) => {
      queryClient.setQueryData([...VENDORS_QUERY_KEY, id], vendor);
      await queryClient.invalidateQueries({ queryKey: VENDORS_QUERY_KEY });
    },
  });
};
