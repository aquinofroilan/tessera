import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';
import type {
  AccountBalanceResponse,
  AccountResponse,
  AccountType,
  CreateAccountRequest,
  DeactivateAccountResponse,
  UpdateAccountRequest,
} from '@/src/features/finance/types/accounts';

const ACCOUNTS_ENDPOINT = '/api/v1/finance/accounts';
const ACCOUNTS_QUERY_KEY = ['finance', 'accounts'] as const;

export type AccountListParams = Readonly<{
  activeOnly?: boolean;
  type?: AccountType;
  parentId?: string;
}>;

export const getAccounts = (params: AccountListParams = {}): Promise<AccountResponse[]> =>
  axios.get(ACCOUNTS_ENDPOINT, { params });

export const useAccounts = (params: AccountListParams = {}, enabled = true) =>
  useQuery({
    queryKey: [...ACCOUNTS_QUERY_KEY, params],
    queryFn: () => getAccounts(params),
    enabled,
  });

export const getAccount = (id: string): Promise<AccountResponse> =>
  axios.get(`${ACCOUNTS_ENDPOINT}/${id}`);

export const useAccount = (id: string) =>
  useQuery({
    queryKey: [...ACCOUNTS_QUERY_KEY, id],
    queryFn: () => getAccount(id),
    enabled: Boolean(id),
  });

export const createAccount = (body: CreateAccountRequest): Promise<AccountResponse> =>
  axios.post(ACCOUNTS_ENDPOINT, body);

export const useCreateAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAccount,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY }),
  });
};

export const updateAccount = (id: string, body: UpdateAccountRequest): Promise<AccountResponse> =>
  axios.put(`${ACCOUNTS_ENDPOINT}/${id}`, body);

export const useUpdateAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateAccountRequest }) =>
      updateAccount(id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY }),
  });
};

export const activateAccount = (id: string): Promise<AccountResponse> =>
  axios.post(`${ACCOUNTS_ENDPOINT}/${id}/activate`);

export const useActivateAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: activateAccount,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY }),
  });
};

export const deactivateAccount = (id: string): Promise<DeactivateAccountResponse> =>
  axios.delete(`${ACCOUNTS_ENDPOINT}/${id}`);

export const useDeactivateAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deactivateAccount,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY }),
  });
};

export const getAccountBalance = (id: string, asOfDate?: string): Promise<AccountBalanceResponse> =>
  axios.get(`${ACCOUNTS_ENDPOINT}/${id}/balance`, asOfDate ? { params: { asOfDate } } : undefined);

export const useAccountBalance = (id: string, asOfDate?: string) =>
  useQuery({
    queryKey: [...ACCOUNTS_QUERY_KEY, id, 'balance', asOfDate],
    queryFn: () => getAccountBalance(id, asOfDate),
    enabled: Boolean(id),
  });
