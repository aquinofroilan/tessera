import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { axios } from '@/src/lib/axios';

export type CsvEntity = 'products' | 'customers' | 'vendors';
export type ImportableCsvEntity = Exclude<CsvEntity, 'vendors'>;
export type CsvImportResult = {
  rowsParsed: number;
  rowsCreated: number;
  errors: { rowNumber: number; error: string }[];
};

const endpoint = '/api/v1/io/csv';

const assertSession = (session: number) => {
  if (useAuthStore.getState().sessionVersion !== session) throw new Error('Workspace changed.');
};

export const useExportCsv = (entity: CsvEntity, session: number) =>
  useMutation({
    mutationFn: async () => {
      assertSession(session);
      const csv = await axios.get<Blob, Blob>(`${endpoint}/${entity}/export`, {
        responseType: 'blob',
        headers: { Accept: 'text/csv' },
      });
      assertSession(session);

      const url = URL.createObjectURL(csv);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${entity}.csv`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    },
  });

export const useImportCsv = (
  entity: ImportableCsvEntity,
  session: number,
  organizationId: string,
) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File): Promise<CsvImportResult> => {
      assertSession(session);
      const form = new FormData();
      form.append('file', file);
      return axios.post(`${endpoint}/${entity}/import`, form);
    },
    onSuccess: (result) => {
      if (!result.rowsCreated || useAuthStore.getState().sessionVersion !== session) return;
      const queryKey =
        entity === 'products'
          ? ['inventory', 'products']
          : ['crm', session, organizationId, 'customers'];
      return client.invalidateQueries({ queryKey });
    },
  });
};
