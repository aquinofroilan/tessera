import { useQuery } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import type {
  ExpiryReport,
  InventoryMovementReport,
  InventoryValuationReport,
  LowStockReport,
  MovementReportParams,
  StockOnHandReport,
  StockOnHandReportParams,
} from '@/src/features/inventory/types/reports';

const REPORTS_ENDPOINT = '/api/v1/inventory/reports';
export const REPORTS_QUERY_KEY = ['inventory', 'reports'] as const;

export const getInventoryValuation = (): Promise<InventoryValuationReport> =>
  axios.get(`${REPORTS_ENDPOINT}/valuation`);

export const getStockOnHandReport = (
  params: StockOnHandReportParams = {},
): Promise<StockOnHandReport> =>
  axios.get(`${REPORTS_ENDPOINT}/stock-on-hand`, {
    params: {
      productId: params.productId || undefined,
      warehouseId: params.warehouseId || undefined,
      asOfDate: params.asOfDate || undefined,
    },
  });

export const getMovementReport = (
  params: MovementReportParams = {},
): Promise<InventoryMovementReport> =>
  axios.get(`${REPORTS_ENDPOINT}/movements`, {
    params: {
      productId: params.productId || undefined,
      warehouseId: params.warehouseId || undefined,
      from: params.from || undefined,
      to: params.to || undefined,
    },
  });

export const getLowStockReport = (): Promise<LowStockReport> =>
  axios.get(`${REPORTS_ENDPOINT}/low-stock`);

export const getExpiryReport = (daysUntilExpiry = 30): Promise<ExpiryReport> =>
  axios.get(`${REPORTS_ENDPOINT}/expiry`, { params: { daysUntilExpiry } });

export const useInventoryValuation = () =>
  useQuery({
    queryKey: [...REPORTS_QUERY_KEY, 'valuation'],
    queryFn: getInventoryValuation,
  });

export const useStockOnHandReport = (params: StockOnHandReportParams) =>
  useQuery({
    queryKey: [...REPORTS_QUERY_KEY, 'stock-on-hand', params],
    queryFn: () => getStockOnHandReport(params),
  });

export const useMovementReport = (params: MovementReportParams) =>
  useQuery({
    queryKey: [...REPORTS_QUERY_KEY, 'movements', params],
    queryFn: () => getMovementReport(params),
  });

export const useLowStockReport = () =>
  useQuery({
    queryKey: [...REPORTS_QUERY_KEY, 'low-stock'],
    queryFn: getLowStockReport,
  });

export const useExpiryReport = (daysUntilExpiry: number) =>
  useQuery({
    queryKey: [...REPORTS_QUERY_KEY, 'expiry', daysUntilExpiry],
    queryFn: () => getExpiryReport(daysUntilExpiry),
  });
