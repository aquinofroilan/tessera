import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import { assetsKey } from './assets';

export type RunPeriod = Readonly<{ periodYear: number; periodMonth: number }>;

export type DepreciationLine = Readonly<{
  id: string;
  assetId: string;
  depreciationAmount: number;
  debitAccountId: string | null;
  creditAccountId: string | null;
}>;

export type DepreciationRun = RunPeriod &
  Readonly<{
    id: string;
    status: 'DRAFT' | 'POSTED' | 'CANCELLED';
    totalDepreciation: number;
    journalEntryId: string | null;
    postedAt: string | null;
    postedBy: string | null;
    lines: readonly DepreciationLine[] | null;
  }>;

const endpoint = '/api/v1/assets/depreciation-runs';
const key = ['assets', 'depreciation-runs'] as const;
const runUrl = (id: string) => `${endpoint}/${encodeURIComponent(id)}`;

export const useDepreciationRuns = () =>
  useQuery({
    queryKey: [...key, 'list'],
    queryFn: ({ signal }): Promise<DepreciationRun[]> => axios.get(endpoint, { signal }),
    retry: false,
  });

export const useDepreciationRun = (id: string) =>
  useQuery({
    queryKey: [...key, 'detail', id],
    queryFn: ({ signal }): Promise<DepreciationRun> => axios.get(runUrl(id), { signal }),
    retry: false,
  });

export const useSaveDepreciationRun = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (request: RunPeriod | Readonly<{ id: string }>): Promise<DepreciationRun> => {
      if ('id' in request) return axios.post(`${runUrl(request.id)}/post`);
      return axios.post(endpoint, request);
    },
    onSuccess: (run, request) => {
      client.setQueryData([...key, 'detail', run.id], run);
      void client.invalidateQueries({ queryKey: key });
      if ('id' in request) void client.invalidateQueries({ queryKey: assetsKey });
    },
  });
};
