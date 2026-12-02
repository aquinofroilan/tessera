import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import type {
  CreateVendorRequest,
  UpdateVendorRequest,
  VendorResponse,
} from '@/src/features/procurement/types/vendors';

const VENDORS_ENDPOINT = '/api/v1/procurement/vendors';
const VENDORS_QUERY_KEY = ['procurement', 'vendors'] as const;
const VENDOR_EXPORT_ENDPOINT = '/api/v1/io/csv/vendors/export';

export const getVendors = (): Promise<VendorResponse[]> => axios.get(VENDORS_ENDPOINT);

export const getVendor = (id: string): Promise<VendorResponse> =>
  axios.get(`${VENDORS_ENDPOINT}/${encodeURIComponent(id)}`);

export const createVendor = (body: CreateVendorRequest): Promise<VendorResponse> =>
  axios.post(VENDORS_ENDPOINT, body);

export const updateVendor = (id: string, body: UpdateVendorRequest): Promise<VendorResponse> =>
  axios.put(`${VENDORS_ENDPOINT}/${encodeURIComponent(id)}`, body);

export const deactivateVendor = (id: string): Promise<VendorResponse> =>
  axios.delete(`${VENDORS_ENDPOINT}/${encodeURIComponent(id)}`);

export const exportVendorsCsv = async (): Promise<void> => {
  const csvRequest: Promise<Blob> = axios.get(VENDOR_EXPORT_ENDPOINT, {
    responseType: 'blob',
    headers: { Accept: 'text/csv' },
  });
  const csv = await csvRequest;
  const downloadUrl = URL.createObjectURL(csv);
  const link = document.createElement('a');

  link.href = downloadUrl;
  link.download = 'vendors.csv';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1_000);
};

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

export const useExportVendorsCsv = () =>
  useMutation({
    mutationFn: exportVendorsCsv,
  });
