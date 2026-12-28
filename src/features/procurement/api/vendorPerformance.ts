import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { axios } from '@/src/lib/axios';

export type PerformanceDates = { fromDate?: string; toDate?: string };

type EvaluationScores = {
  deliveryScore: number;
  qualityScore: number;
  priceAccuracyScore: number;
};

export type VendorPerformance = EvaluationScores & {
  vendorId: string;
  vendorName: string;
  totalOrders: number;
  completedOrders: number;
  onTimeDeliveryRate: number;
  averageDeliveryDelayDays: number;
  qualityFulfillmentRate: number;
  priceAccuracyRate: number;
  overallScore: number;
  ratingTier: string;
  totalEvaluations: number;
  evaluationAverageScore: number | null;
};

export type VendorEvaluation = EvaluationScores & {
  id: string;
  evaluationDate: string;
  purchaseOrderId: string | null;
  comments: string | null;
  overallScore: number;
};

export type CreateEvaluationRequest = EvaluationScores & {
  evaluationDate: string;
  purchaseOrderId?: string;
  comments?: string;
};

const vendors = '/api/v1/procurement/vendors';
const vendorPath = (vendorId: string) => `${vendors}/${encodeURIComponent(vendorId)}`;
const rootKey = (session: number) => ['procurement', 'vendor-performance', session] as const;

export function useVendorPerformanceList(dates: PerformanceDates, enabled: boolean) {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: [...rootKey(session), 'list', dates],
    queryFn: ({ signal }): Promise<VendorPerformance[]> =>
      axios.get(`${vendors}/performance`, { params: dates, signal }),
    enabled,
  });
}

export function useVendorPerformance(vendorId: string, dates: PerformanceDates) {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: [...rootKey(session), vendorId, 'summary', dates],
    queryFn: ({ signal }): Promise<VendorPerformance> =>
      axios.get(`${vendorPath(vendorId)}/performance`, { params: dates, signal }),
  });
}

export function useVendorEvaluations(vendorId: string) {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: [...rootKey(session), vendorId, 'evaluations'],
    queryFn: ({ signal }): Promise<VendorEvaluation[]> =>
      axios.get(`${vendorPath(vendorId)}/evaluations`, { signal }),
  });
}

export function useCreateVendorEvaluation(vendorId: string) {
  return useEvaluationMutation(
    (body: CreateEvaluationRequest): Promise<VendorEvaluation> =>
      axios.post(`${vendorPath(vendorId)}/evaluations`, body),
  );
}

export function useDeleteVendorEvaluation(vendorId: string) {
  return useEvaluationMutation(
    (id: string): Promise<void> =>
      axios.delete(`${vendorPath(vendorId)}/evaluations/${encodeURIComponent(id)}`),
  );
}

function useEvaluationMutation<T, R>(request: (value: T) => Promise<R>) {
  const session = useAuthStore((state) => state.sessionVersion);
  const client = useQueryClient();
  return useMutation({
    mutationFn: (value: T) => {
      if (useAuthStore.getState().sessionVersion !== session) throw new Error('Session changed');
      return request(value);
    },
    retry: false,
    onSuccess: () => client.invalidateQueries({ queryKey: rootKey(session) }),
  });
}
