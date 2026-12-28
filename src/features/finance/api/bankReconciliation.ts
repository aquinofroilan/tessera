import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { axios } from '@/src/lib/axios';

type BankAccount = {
  id: string;
  name: string;
  code: string;
  glAccountId: string;
};

export type BankStatementLine = {
  id: string;
  postedDate: string;
  description: string;
  reference: string | null;
  amount: number;
  reconciled: boolean;
  reconciledJournalEntryId: string | null;
};

type BankStatement = {
  id: string;
  bankAccountId: string;
  statementDate: string;
  currency: string;
  lines: BankStatementLine[];
};

const statementsKey = (session: number) => ['finance', 'bank-statements', session] as const;

export function useBankAccounts(enabled: boolean) {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: ['finance', 'bank-accounts', session],
    queryFn: ({ signal }): Promise<BankAccount[]> =>
      axios.get('/api/v1/finance/bank-accounts', { params: { activeOnly: false }, signal }),
    enabled,
  });
}

export function useBankStatements(enabled: boolean) {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: statementsKey(session),
    queryFn: ({ signal }): Promise<BankStatement[]> =>
      axios.get('/api/v1/finance/bank-statements', { signal }),
    enabled,
  });
}

type MatchRequest = { statementId: string; lineId: string; journalEntryId: string };

export function useMatchBankStatementLine() {
  const session = useAuthStore((state) => state.sessionVersion);
  const client = useQueryClient();
  const key = statementsKey(session);
  return useMutation({
    mutationFn: ({ statementId, lineId, journalEntryId }: MatchRequest): Promise<BankStatement> => {
      if (session !== useAuthStore.getState().sessionVersion) throw new Error('Session changed');
      return axios.post(
        `/api/v1/finance/reconciliation/statements/${encodeURIComponent(statementId)}/lines/${encodeURIComponent(lineId)}/match`,
        { journalEntryId },
      );
    },
    retry: false,
    onSuccess: async (updated) => {
      if (session !== useAuthStore.getState().sessionVersion) return;
      await client.cancelQueries({ queryKey: key });
      if (session !== useAuthStore.getState().sessionVersion) return;
      client.setQueryData<BankStatement[]>(key, (statements) =>
        statements?.map((statement) => (statement.id === updated.id ? updated : statement)),
      );
      await client.invalidateQueries({ queryKey: key });
    },
  });
}
