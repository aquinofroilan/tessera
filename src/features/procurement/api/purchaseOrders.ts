import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import type {
  ConvertPurchaseRequestRequest,
  CreatePurchaseOrderRequest,
  PurchaseOrderResponse,
  PurchaseOrderStatus,
  PurchaseRequestResponse,
  UpdatePurchaseOrderRequest,
} from '@/src/features/procurement/types/purchaseOrders';

const PURCHASE_ORDERS_ENDPOINT = '/api/v1/procurement/purchase-orders';
const PURCHASE_REQUESTS_ENDPOINT = '/api/v1/procurement/purchase-requests';
const PURCHASE_ORDERS_QUERY_KEY = ['procurement', 'purchase-orders'] as const;
const PURCHASE_REQUESTS_QUERY_KEY = ['procurement', 'purchase-requests'] as const;

export type PurchaseOrderListParams = Readonly<{
  status?: PurchaseOrderStatus;
  vendorId?: string;
}>;

export const getPurchaseOrders = (
  params: PurchaseOrderListParams = {},
): Promise<PurchaseOrderResponse[]> =>
  axios.get(PURCHASE_ORDERS_ENDPOINT, {
    params: { status: params.status, vendorId: params.vendorId },
  });

export const getPurchaseOrder = (id: string): Promise<PurchaseOrderResponse> =>
  axios.get(`${PURCHASE_ORDERS_ENDPOINT}/${encodeURIComponent(id)}`);

export const getPurchaseRequests = (
  status?: PurchaseRequestResponse['status'],
): Promise<PurchaseRequestResponse[]> =>
  axios.get(PURCHASE_REQUESTS_ENDPOINT, { params: { status } });

export const createPurchaseOrder = (
  body: CreatePurchaseOrderRequest,
): Promise<PurchaseOrderResponse> => axios.post(PURCHASE_ORDERS_ENDPOINT, body);

export const updatePurchaseOrder = (
  id: string,
  body: UpdatePurchaseOrderRequest,
): Promise<PurchaseOrderResponse> =>
  axios.put(`${PURCHASE_ORDERS_ENDPOINT}/${encodeURIComponent(id)}`, body);

export const convertPurchaseRequest = (
  requestId: string,
  body: ConvertPurchaseRequestRequest,
): Promise<PurchaseOrderResponse> =>
  axios.post(`${PURCHASE_REQUESTS_ENDPOINT}/${encodeURIComponent(requestId)}/convert`, body);

export const performPurchaseOrderAction = (
  id: string,
  action: 'approve' | 'close' | 'cancel',
): Promise<PurchaseOrderResponse> =>
  axios.post(`${PURCHASE_ORDERS_ENDPOINT}/${encodeURIComponent(id)}/${action}`);

export const usePurchaseOrders = (params: PurchaseOrderListParams = {}) =>
  useQuery({
    queryKey: [...PURCHASE_ORDERS_QUERY_KEY, params],
    queryFn: () => getPurchaseOrders(params),
    retry: false,
  });

export const usePurchaseOrder = (id: string) =>
  useQuery({
    queryKey: [...PURCHASE_ORDERS_QUERY_KEY, id],
    queryFn: () => getPurchaseOrder(id),
    enabled: Boolean(id),
    retry: false,
  });

export const usePurchaseRequests = (status?: PurchaseRequestResponse['status']) =>
  useQuery({
    queryKey: [...PURCHASE_REQUESTS_QUERY_KEY, { status }],
    queryFn: () => getPurchaseRequests(status),
    retry: false,
  });

export const useCreatePurchaseOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPurchaseOrder,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: PURCHASE_ORDERS_QUERY_KEY });
    },
  });
};

export const useUpdatePurchaseOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdatePurchaseOrderRequest }) =>
      updatePurchaseOrder(id, body),
    onSuccess: async (purchaseOrder) => {
      queryClient.setQueryData([...PURCHASE_ORDERS_QUERY_KEY, purchaseOrder.id], purchaseOrder);
      await queryClient.invalidateQueries({ queryKey: PURCHASE_ORDERS_QUERY_KEY });
    },
  });
};

export const useConvertPurchaseRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ requestId, body }: { requestId: string; body: ConvertPurchaseRequestRequest }) =>
      convertPurchaseRequest(requestId, body),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PURCHASE_ORDERS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: PURCHASE_REQUESTS_QUERY_KEY }),
      ]);
    },
  });
};

export const usePurchaseOrderAction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'approve' | 'close' | 'cancel' }) =>
      performPurchaseOrderAction(id, action),
    onSuccess: async (purchaseOrder) => {
      queryClient.setQueryData([...PURCHASE_ORDERS_QUERY_KEY, purchaseOrder.id], purchaseOrder);
      await queryClient.invalidateQueries({ queryKey: PURCHASE_ORDERS_QUERY_KEY });
    },
  });
};
