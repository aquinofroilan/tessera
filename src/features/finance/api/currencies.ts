import { useQuery } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import type { CurrencyResponse } from '@/src/features/finance/types/currencies';

const CURRENCIES_ENDPOINT = '/api/v1/finance/currencies';
const CURRENCIES_QUERY_KEY = ['finance', 'currencies'] as const;

export const getCurrencies = (): Promise<CurrencyResponse[]> => axios.get(CURRENCIES_ENDPOINT);

export const useCurrencies = (enabled = true) =>
  useQuery({
    enabled,
    queryKey: CURRENCIES_QUERY_KEY,
    queryFn: getCurrencies,
    retry: false,
  });
