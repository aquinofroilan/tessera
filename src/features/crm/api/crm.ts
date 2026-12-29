import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';

export const leadStatuses = ['NEW', 'QUALIFIED', 'CONVERTED', 'DISQUALIFIED'] as const;
export const opportunityStatuses = ['OPEN', 'WON', 'LOST', 'ABANDONED'] as const;
export type CrmKind = 'leads' | 'opportunities';

export type Lead = {
  id: string;
  fullName: string;
  status: (typeof leadStatuses)[number];
  company: string | null;
  email: string | null;
  phone: string | null;
  sourceId: string | null;
  sourceName: string | null;
  ownerUserId: string | null;
  notes: string | null;
  convertedToOpportunityId: string | null;
};

export type Opportunity = {
  id: string;
  name: string;
  status: (typeof opportunityStatuses)[number];
  customerId: string;
  stageId: string;
  amount: number;
  currency: string;
  expectedCloseDate: string | null;
  ownerUserId: string | null;
  notes: string | null;
};

export type CrmRecord = Lead | Opportunity;
export type CrmScope = Readonly<{ session: number; organizationId: string }>;
type CrmSave = Readonly<{
  kind: CrmKind;
  id?: string;
  convert?: boolean;
  body: Record<string, string | number | boolean | undefined>;
}>;

const endpoint = '/api/v1/crm';
const leadSourcesEndpoint = endpoint + '/lead-sources';
const key = ({ session, organizationId }: CrmScope) => ['crm', session, organizationId] as const;

export const recordName = (record: CrmRecord) =>
  'fullName' in record ? record.fullName : record.name;

export const useCrmList = (scope: CrmScope, kind: CrmKind, status: string, ownerUserId: string) =>
  useQuery({
    queryKey: [...key(scope), kind, 'list', status, ownerUserId],
    queryFn: ({ signal }) =>
      axios.get<CrmRecord[], CrmRecord[]>(endpoint + '/' + kind, {
        signal,
        params: { status: status || undefined, ownerUserId: ownerUserId || undefined },
      }),
  });

export const useCrmRecord = (scope: CrmScope, kind: CrmKind, id: string) =>
  useQuery({
    queryKey: [...key(scope), kind, 'detail', id],
    queryFn: ({ signal }) =>
      axios.get<CrmRecord, CrmRecord>(endpoint + '/' + kind + '/' + encodeURIComponent(id), {
        signal,
      }),
    enabled: Boolean(id),
  });

type Customer = { id: string; name: string; isActive: boolean };
export type PipelineStage = Customer & {
  code: string;
  description: string | null;
  sortOrder: number;
  probabilityPct: number;
  isWon: boolean;
  isLost: boolean;
};

type PipelineStageInput = Readonly<{
  code?: string;
  name: string;
  description: string;
  sortOrder?: number;
  probabilityPct?: number;
  isActive?: boolean;
  isWon: boolean;
  isLost: boolean;
}>;

export const useCrmCustomers = (scope: CrmScope, enabled: boolean) =>
  useQuery({
    queryKey: [...key(scope), 'customers'],
    queryFn: ({ signal }) =>
      axios.get<Customer[], Customer[]>('/api/v1/sales/customers', { signal }),
    enabled,
  });

export const useCrmStages = (scope: CrmScope, enabled: boolean) =>
  useQuery({
    queryKey: [...key(scope), 'stages'],
    queryFn: ({ signal }) =>
      axios.get<PipelineStage[], PipelineStage[]>(endpoint + '/pipeline-stages', {
        signal,
        params: { activeOnly: false },
      }),
    enabled,
  });

export type LeadSource = Readonly<{ id: string; name: string; isActive: boolean }>;

type LeadSourceChange =
  | Readonly<{ action: 'create'; name: string }>
  | Readonly<{ action: 'rename'; id: string; name: string }>
  | Readonly<{ action: 'deactivate'; id: string }>;

export const useLeadSources = (scope: CrmScope, enabled = true) =>
  useQuery({
    queryKey: [...key(scope), 'lead-sources'],
    queryFn: ({ signal }) =>
      axios.get<LeadSource[], LeadSource[]>(leadSourcesEndpoint, {
        signal,
        params: { activeOnly: false },
      }),
    enabled,
  });

export const useSaveLeadSource = (scope: CrmScope) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: LeadSourceChange): Promise<LeadSource> => {
      if (change.action === 'create') {
        return axios.post(leadSourcesEndpoint, { name: change.name });
      }
      const path = leadSourcesEndpoint + '/' + encodeURIComponent(change.id);
      if (change.action === 'deactivate') {
        return axios.delete(path);
      }
      return axios.put(path, { name: change.name });
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: [...key(scope), 'lead-sources'] }),
        client.invalidateQueries({ queryKey: [...key(scope), 'leads'] }),
      ]),
  });
};

export const useSavePipelineStage = (scope: CrmScope) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: Readonly<{ id?: string; body: PipelineStageInput }>): Promise<PipelineStage> => {
      const path = endpoint + '/pipeline-stages';
      return id ? axios.put(path + '/' + encodeURIComponent(id), body) : axios.post(path, body);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: [...key(scope), 'stages'] }),
  });
};

export const useSaveCrmRecord = (scope: CrmScope) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ kind, id, convert, body }: CrmSave): Promise<CrmRecord> => {
      const collection = endpoint + '/' + kind;
      const path = id ? collection + '/' + encodeURIComponent(id) : collection;
      if (convert) {
        const result: { opportunity: Opportunity } = await axios.post(path + '/convert', body);
        return result.opportunity;
      }
      return id ? axios.put(path, body) : axios.post(path, body);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key(scope) }),
  });
};
