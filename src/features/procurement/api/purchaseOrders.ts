import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { invalidateStockQueries } from '@/src/features/inventory/api/stockMovements';
import { REPORTS_QUERY_KEY } from '@/src/features/inventory/api/reports';
import { axios } from '@/src/lib/axios';
import type {
  ConvertPurchaseRequestRequest,
  BillMatchLineRequest,
  BillMatchResponse,
  CreatePurchaseOrderRequest,
  GeneratePurchaseOrderBillRequest,
  GeneratePurchaseOrderBillResponse,
  PurchaseOrderResponse,
  PurchaseOrderStatus,
  ReceivePurchaseOrderRequest,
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

type CreatePurchaseRequest = Readonly<{
  suggestedVendorId?: string;
  warehouseId?: string;
  justification?: string;
  lines: ReadonlyArray<{
    productId: string;
    quantity: number;
    estimatedUnitCost?: number;
    description?: string;
  }>;
}>;

export type RequestAction = 'submit' | 'approve' | 'reject' | 'cancel';

export const usePurchaseRequest = (id: string) =>
  useQuery({
    queryKey: [...PURCHASE_REQUESTS_QUERY_KEY, id],
    queryFn: (): Promise<PurchaseRequestResponse> =>
      axios.get(`${PURCHASE_REQUESTS_ENDPOINT}/${encodeURIComponent(id)}`),
    retry: false,
  });

export const useCreatePurchaseRequest = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: CreatePurchaseRequest): Promise<PurchaseRequestResponse> =>
      axios.post(PURCHASE_REQUESTS_ENDPOINT, body),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: PURCHASE_REQUESTS_QUERY_KEY });
    },
  });
};

export const usePurchaseRequestAction = (id: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      action,
      reason,
    }: Readonly<{ action: RequestAction; reason?: string }>): Promise<PurchaseRequestResponse> =>
      axios.post(
        `${PURCHASE_REQUESTS_ENDPOINT}/${encodeURIComponent(id)}/${action}`,
        action === 'reject' ? { reason } : undefined,
      ),
    onSuccess: (request) => {
      client.setQueryData([...PURCHASE_REQUESTS_QUERY_KEY, id], request);
      void client.invalidateQueries({ queryKey: PURCHASE_REQUESTS_QUERY_KEY });
    },
  });
};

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

export const getReceiptLot = (
  id: string,
  lineId: string,
  lotNumber: string,
): Promise<{ expiryDate?: string | null }> =>
  axios.get(
    `${PURCHASE_ORDERS_ENDPOINT}/${encodeURIComponent(id)}/lines/${encodeURIComponent(lineId)}/lot-expiry`,
    { params: { lotNumber } },
  );

export const useReceiptLots = (id: string, lots: { lineId: string; lotNumber: string }[]) =>
  useQueries({
    queries: lots.map(({ lineId, lotNumber }) => ({
      queryKey: [...PURCHASE_ORDERS_QUERY_KEY, id, 'lot-expiry', lineId, lotNumber],
      queryFn: () => getReceiptLot(id, lineId, lotNumber),
      enabled: Boolean(lotNumber),
      retry: false,
    })),
  });

export const receivePurchaseOrder = (
  id: string,
  body: ReceivePurchaseOrderRequest,
): Promise<PurchaseOrderResponse> =>
  axios.post(`${PURCHASE_ORDERS_ENDPOINT}/${encodeURIComponent(id)}/receive`, body);

export const matchPurchaseOrderBill = (
  id: string,
  lines: ReadonlyArray<BillMatchLineRequest>,
): Promise<BillMatchResponse> =>
  axios.post(`${PURCHASE_ORDERS_ENDPOINT}/${encodeURIComponent(id)}/match-bill`, { lines });

export const generatePurchaseOrderBill = (
  id: string,
  body: GeneratePurchaseOrderBillRequest,
): Promise<GeneratePurchaseOrderBillResponse> =>
  axios.post(`${PURCHASE_ORDERS_ENDPOINT}/${encodeURIComponent(id)}/generate-bill`, body);

export const usePurchaseOrders = (params: PurchaseOrderListParams = {}, enabled = true) =>
  useQuery({
    queryKey: [...PURCHASE_ORDERS_QUERY_KEY, params],
    queryFn: () => getPurchaseOrders(params),
    enabled,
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

export const useReceivePurchaseOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ReceivePurchaseOrderRequest }) =>
      receivePurchaseOrder(id, body),
    retry: false,
    onSuccess: async (order) => {
      queryClient.setQueryData([...PURCHASE_ORDERS_QUERY_KEY, order.id], order);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PURCHASE_ORDERS_QUERY_KEY }),
        invalidateStockQueries(queryClient),
        queryClient.invalidateQueries({ queryKey: REPORTS_QUERY_KEY }),
      ]);
    },
  });
};

export const useMatchPurchaseOrderBill = () =>
  useMutation({
    mutationFn: ({ id, lines }: { id: string; lines: ReadonlyArray<BillMatchLineRequest> }) =>
      matchPurchaseOrderBill(id, lines),
    retry: false,
  });

export const useGeneratePurchaseOrderBill = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: GeneratePurchaseOrderBillRequest }) =>
      generatePurchaseOrderBill(id, body),
    retry: false,
    onSuccess: async (_bill, { id }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [...PURCHASE_ORDERS_QUERY_KEY, id] }),
        queryClient.invalidateQueries({ queryKey: PURCHASE_ORDERS_QUERY_KEY }),
      ]);
    },
  });
};
