import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { axios } from '@/src/lib/axios';

const endpoint = '/api/v1/finance/ap/bills';
export const vendorBillsQueryKey = ['finance', 'vendor-bills'] as const;

export const billStatusLabels = {
  DRAFT: 'Draft',
  APPROVED: 'Approved',
  PARTIALLY_PAID: 'Partially paid',
  PAID: 'Paid',
  VOID: 'Void',
} as const;

export type VendorBillSummary = Readonly<{
  id: string;
  billNumber: string;
  vendorName: string;
  date: string;
  dueDate: string;
  status: keyof typeof billStatusLabels;
  totalAmount: number;
  taxAmount: number;
  amountPaid: number;
  currencyCode: string;
}>;

type VendorBill = VendorBillSummary &
  Readonly<{
    referenceNumber: string | null;
    supplierInvoiceNumber: string | null;
    taxGroupId: string | null;
    journalEntryId: string | null;
    lines: ReadonlyArray<{
      id?: string;
      accountId: string;
      accountCode: string;
      accountName: string;
      description: string | null;
      amount: number;
      taxGroupId?: string | null;
      taxAmount?: number | null;
    }>;
  }>;

type VendorBillPayment = Readonly<{
  id: string;
  paymentDate: string;
  amount: number;
  baseCurrencyAmount: number;
  journalEntryId: string | null;
  paymentMethod: string;
  referenceNumber: string | null;
  fundingAccountId?: string | null;
}>;

type FundingAccount = Readonly<{ id: string; code: string; name: string }>;

export const paymentMethodLabels = {
  BANK_TRANSFER: 'Bank transfer',
  CASH: 'Cash',
  CHECK: 'Check',
  CREDIT_CARD: 'Credit card',
  OTHER: 'Other',
} as const;

type RecordPaymentRequest = Readonly<{
  paymentDate: string;
  amount: number;
  paymentMethod: keyof typeof paymentMethodLabels;
  referenceNumber?: string;
  fundingAccountId: string;
}>;

export function useBillFundingAccounts(enabled: boolean) {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: ['finance', 'bill-funding-accounts', session],
    queryFn: (): Promise<FundingAccount[]> => axios.get(`${endpoint}/funding-accounts`),
    enabled,
    retry: false,
  });
}

export function useRecordVendorBillPayment(billId: string) {
  const session = useAuthStore((state) => state.sessionVersion);
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: RecordPaymentRequest): Promise<VendorBillPayment> =>
      axios.post(`${endpoint}/${encodeURIComponent(billId)}/payments`, body),
    retry: false,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: [...vendorBillsQueryKey, session] });
    },
  });
}

export function useApproveVendorBill(billId: string) {
  return useVendorBillMutation<void>(
    billId,
    (): Promise<VendorBill> => axios.post(`${endpoint}/${encodeURIComponent(billId)}/approve`),
  );
}

export function useUpdateVendorBillTaxGroup(billId: string) {
  return useVendorBillMutation(
    billId,
    (taxGroupId: string | null): Promise<VendorBill> =>
      axios.put(`${endpoint}/${encodeURIComponent(billId)}/tax-group`, { taxGroupId }),
  );
}

export function useUpdateSupplierInvoiceNumber(billId: string) {
  return useVendorBillMutation(
    billId,
    (supplierInvoiceNumber: string | null): Promise<VendorBill> =>
      axios.put(`${endpoint}/${encodeURIComponent(billId)}/supplier-invoice-number`, {
        supplierInvoiceNumber,
      }),
  );
}

function useVendorBillMutation<T>(billId: string, mutationFn: (value: T) => Promise<VendorBill>) {
  const session = useAuthStore((state) => state.sessionVersion);
  const client = useQueryClient();
  const billsKey = [...vendorBillsQueryKey, session] as const;
  const detailKey = [...billsKey, billId] as const;
  return useMutation({
    mutationFn,
    retry: false,
    onSuccess: async (bill) => {
      await client.cancelQueries({ queryKey: detailKey, exact: true });
      client.setQueryData(detailKey, bill);
      await client.invalidateQueries({ queryKey: billsKey });
    },
  });
}

export function useVendorBills(enabled = true) {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: [...vendorBillsQueryKey, session, 'list'],
    queryFn: (): Promise<VendorBillSummary[]> => axios.get(endpoint),
    enabled,
    retry: false,
  });
}

export function useVendorBill(billId: string) {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: [...vendorBillsQueryKey, session, billId],
    queryFn: (): Promise<VendorBill> => axios.get(`${endpoint}/${encodeURIComponent(billId)}`),
    retry: false,
  });
}

export function useVendorBillPayments(billId: string, enabled: boolean) {
  const session = useAuthStore((state) => state.sessionVersion);
  return useQuery({
    queryKey: [...vendorBillsQueryKey, session, billId, 'payments'],
    queryFn: (): Promise<VendorBillPayment[]> =>
      axios.get(`${endpoint}/${encodeURIComponent(billId)}/payments`),
    enabled,
    retry: false,
  });
}
