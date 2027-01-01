import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import { invalidateStockQueries } from './stockMovements';

type Serial = Readonly<{
  id: string;
  productId: string;
  serialNumber: string;
  status: string;
  currentWarehouseId: string | null;
  lotNumber: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}>;

export type PlaceHoldRequest = Readonly<{
  productId: string;
  warehouseId: string;
  lotNumber?: string;
  serialNumbers?: string[];
  quantity?: number;
  reference?: string;
  notes?: string;
}>;

export type Hold = Readonly<{
  id: string;
  productId: string;
  warehouseId: string;
  organizationId: string;
  lotNumber: string | null;
  serialNumbers: string[] | null;
  quantity: number;
  reference: string | null;
  notes: string | null;
  status: 'ACTIVE' | 'RELEASED';
  createdAt: string | null;
  createdBy: string | null;
  releasedAt: string | null;
  releasedBy: string | null;
}>;

type HoldPage = Readonly<{ content: Hold[]; totalPages: number }>;

const serialsEndpoint = '/api/v1/inventory/serials';
const holdsEndpoint = '/api/v1/inventory/holds';
const serialsKey = ['inventory', 'serials'] as const;
const holdsKey = ['inventory', 'holds'] as const;

export const useSerials = (productId: string, warehouseId: string) =>
  useQuery({
    queryKey: [...serialsKey, productId, warehouseId],
    queryFn: (): Promise<Serial[]> =>
      axios.get(serialsEndpoint, { params: { productId, warehouseId } }),
    enabled: Boolean(productId && warehouseId),
    retry: false,
  });

export const useSerial = (productId: string, serialNumber: string) =>
  useQuery({
    queryKey: [...serialsKey, 'detail', productId, serialNumber],
    queryFn: (): Promise<Serial> =>
      axios.get(`${serialsEndpoint}/${encodeURIComponent(serialNumber)}`, {
        params: { productId },
      }),
    enabled: Boolean(productId && serialNumber),
    retry: false,
  });

export const useHolds = (productId: string, page: number) =>
  useQuery({
    queryKey: [...holdsKey, productId, page],
    queryFn: (): Promise<HoldPage> =>
      axios.get(holdsEndpoint, {
        params: new URLSearchParams([
          ['page', String(page)],
          ['size', '20'],
          ['sort', 'createdAt,desc'],
          ['sort', 'id,desc'],
          ...(productId ? [['productId', productId]] : []),
        ]),
      }),
    retry: false,
  });

export const useSaveHold = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (request: PlaceHoldRequest | string): Promise<Hold> => {
      if (typeof request === 'string') {
        return axios.post(`${holdsEndpoint}/${encodeURIComponent(request)}/release`);
      }
      return axios.post(holdsEndpoint, request);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: holdsKey });
      void client.invalidateQueries({ queryKey: serialsKey });
      void invalidateStockQueries(client);
    },
  });
};
