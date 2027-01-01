import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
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
  primaryContactId?: string | null;
  stageId: string;
  pipelineId: string;
  pipelineName: string;
  sourceLeadId?: string | null;
  amount: number;
  currency: string;
  expectedCloseDate: string | null;
  ownerUserId: string | null;
  notes: string | null;
};

export type CrmRecord = Lead | Opportunity;
type CrmRecordByKind = { leads: Lead; opportunities: Opportunity };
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

export type ContactInput = {
  firstName: string;
  lastName: string;
  customerId?: string;
  email: string;
  phone: string;
  jobTitle: string;
  department: string;
  notes: string;
};

export type Contact = Omit<
  ContactInput,
  'customerId' | 'email' | 'phone' | 'jobTitle' | 'department' | 'notes'
> & {
  id: string;
  customerId: string | null;
  email: string | null;
  phone: string | null;
  jobTitle: string | null;
  department: string | null;
  notes: string | null;
  isActive: boolean;
};

const contactsEndpoint = endpoint + '/contacts';
const contactUrl = (id: string) => contactsEndpoint + '/' + encodeURIComponent(id);
type ContactResponse = Omit<Contact, 'isActive'> & { active?: boolean; isActive?: boolean };
const normalizeContact = (contact: ContactResponse): Contact => ({
  ...contact,
  isActive: contact.isActive ?? contact.active ?? false,
});

export const useCrmContacts = (scope: CrmScope) =>
  useQuery({
    queryKey: [...key(scope), 'contacts', 'list'],
    queryFn: async ({ signal }) => {
      const contacts = await axios.get<ContactResponse[], ContactResponse[]>(contactsEndpoint, {
        params: { activeOnly: false },
        signal,
      });
      return contacts.map(normalizeContact);
    },
  });

export const useCrmContact = (scope: CrmScope, id: string) =>
  useQuery({
    queryKey: [...key(scope), 'contacts', 'detail', id],
    queryFn: async ({ signal }) =>
      normalizeContact(
        await axios.get<ContactResponse, ContactResponse>(contactUrl(id), { signal }),
      ),
    enabled: Boolean(id),
  });

export const useSaveCrmContact = (scope: CrmScope) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      body,
    }: Readonly<{ id?: string; body: ContactInput }>): Promise<Contact> => {
      if (scope.session !== useAuthStore.getState().sessionVersion)
        throw new Error('Workspace changed.');
      const contact = id
        ? await axios.put<ContactResponse, ContactResponse>(contactUrl(id), body)
        : await axios.post<ContactResponse, ContactResponse>(contactsEndpoint, body);
      return normalizeContact(contact);
    },
    onSuccess: (contact) => {
      client.setQueryData([...key(scope), 'contacts', 'detail', contact.id], contact);
      return client.invalidateQueries({ queryKey: [...key(scope), 'contacts'] });
    },
  });
};

export const useContactOpportunities = (scope: CrmScope, contact: Contact) =>
  useQuery({
    queryKey: [...key(scope), 'opportunities', 'contact', contact.id, contact.customerId],
    queryFn: async ({ signal }) => {
      const opportunities = await axios.get<Opportunity[], Opportunity[]>(
        endpoint + '/opportunities',
        {
          params: { customerId: contact.customerId ?? undefined },
          signal,
        },
      );
      return opportunities.filter((opportunity) => opportunity.primaryContactId === contact.id);
    },
  });

export const recordName = (record: CrmRecord) =>
  'fullName' in record ? record.fullName : record.name;

export const useCrmList = <Kind extends CrmKind>(
  scope: CrmScope,
  kind: Kind,
  status: string,
  ownerUserId: string,
  pipelineId?: string,
  enabled = true,
) =>
  useQuery({
    queryKey: [...key(scope), kind, 'list', status, ownerUserId, pipelineId],
    enabled,
    queryFn: ({ signal }) =>
      axios.get<CrmRecordByKind[Kind][], CrmRecordByKind[Kind][]>(endpoint + '/' + kind, {
        signal,
        params: { status: status || undefined, ownerUserId: ownerUserId || undefined, pipelineId },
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

type HistoryStage = { id: string; name: string };
type StageHistoryEntry = {
  id: string;
  fromStage: HistoryStage | null;
  toStage: HistoryStage;
  changedAt: string;
  changedBy: { id: string; displayName: string | null };
};
type StageHistoryPage = {
  content: StageHistoryEntry[];
  page: number;
  totalPages: number;
};

export const useOpportunityStageHistory = (scope: CrmScope, opportunityId: string) =>
  useInfiniteQuery({
    queryKey: [...key(scope), 'opportunities', 'stage-history', opportunityId],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      axios.get<StageHistoryPage, StageHistoryPage>(
        `${endpoint}/opportunities/${encodeURIComponent(opportunityId)}/stage-history`,
        { params: { page: pageParam, size: 20 }, signal },
      ),
    getNextPageParam: ({ page, totalPages }) => {
      const next = page + 1;
      return next < totalPages ? next : undefined;
    },
  });

type NamedRecord = { id: string; name: string; isActive: boolean };
export type PipelineStage = NamedRecord & {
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

export const customerSegments = [
  'RETAIL',
  'WHOLESALE',
  'DISTRIBUTOR',
  'VIP',
  'ENTERPRISE',
  'INTERNAL',
] as const;

export type CustomerInput = {
  name: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  paymentTermDays: number;
  customerSegment: (typeof customerSegments)[number];
};

export type Customer = NamedRecord &
  Omit<CustomerInput, 'contactName' | 'contactEmail' | 'contactPhone'> & {
    contactName: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    organizationId: string;
  };

type CustomerResponse = Omit<Customer, 'isActive'> & { active?: boolean; isActive?: boolean };

const customersEndpoint = '/api/v1/sales/customers';
const customersKey = (scope: CrmScope) => [...key(scope), 'customers'] as const;
const customerUrl = (id: string) => customersEndpoint + '/' + encodeURIComponent(id);
const normalizeCustomer = (customer: CustomerResponse): Customer => ({
  ...customer,
  isActive: customer.isActive ?? customer.active ?? false,
});

export const useCrmCustomers = (scope: CrmScope, enabled: boolean) =>
  useQuery({
    queryKey: customersKey(scope),
    queryFn: async ({ signal }) => {
      const customers = await axios.get<CustomerResponse[], CustomerResponse[]>(customersEndpoint, {
        signal,
      });
      return customers
        .filter((customer) => customer.organizationId === scope.organizationId)
        .map(normalizeCustomer);
    },
    enabled,
  });

export const useCrmCustomer = (scope: CrmScope, id: string | undefined, enabled: boolean) =>
  useQuery({
    queryKey: [...customersKey(scope), id],
    queryFn: async ({ signal }) => {
      if (!id) throw new Error('Customer ID is required.');
      const customer = await axios.get<CustomerResponse, CustomerResponse>(customerUrl(id), {
        signal,
      });
      if (customer.organizationId !== scope.organizationId)
        throw new Error('Organization changed.');
      return normalizeCustomer(customer);
    },
    enabled: enabled && !!id,
  });

type CustomerChange =
  | { action: 'create'; body: CustomerInput }
  | { action: 'edit'; id: string; body: CustomerInput }
  | { action: 'deactivate'; id: string };

export const useSaveCrmCustomer = (scope: CrmScope) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (change: CustomerChange) => {
      let customer: CustomerResponse;
      if (change.action === 'create') {
        customer = await axios.post(customersEndpoint, change.body);
      } else if (change.action === 'edit') {
        customer = await axios.put(customerUrl(change.id), change.body);
      } else {
        customer = await axios.delete(customerUrl(change.id));
      }
      if (customer.organizationId !== scope.organizationId)
        throw new Error('Organization changed.');
      return normalizeCustomer(customer);
    },
    onSuccess: async (customer) => {
      const queryKey = customersKey(scope);
      await client.cancelQueries({ queryKey });
      client.setQueryData<Customer[]>(queryKey, (current) => {
        const others = (current ?? []).filter(({ id }) => id !== customer.id);
        return customer.isActive ? [...others, customer] : others;
      });
      client.setQueryData([...queryKey, customer.id], customer);
      void client.invalidateQueries({ queryKey });
    },
  });
};

export type Pipeline = Readonly<{
  id: string;
  name: string;
  isDefault: boolean;
  isActive: boolean;
}>;

export const useCrmPipelines = (scope: CrmScope, enabled = true) =>
  useQuery({
    queryKey: [...key(scope), 'pipelines'],
    queryFn: ({ signal }) =>
      axios.get<Pipeline[], Pipeline[]>(endpoint + '/pipelines', {
        signal,
        params: { activeOnly: false },
      }),
    enabled,
  });

export const useSavePipeline = (scope: CrmScope) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id?: string;
      name: string;
      isActive?: boolean;
    }): Promise<Pipeline> => {
      if (scope.session !== useAuthStore.getState().sessionVersion)
        throw new Error('Workspace changed.');
      const path = endpoint + '/pipelines';
      return id ? axios.put(path + '/' + encodeURIComponent(id), body) : axios.post(path, body);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key(scope) }),
  });
};

export const useTransferOpportunity = (scope: CrmScope) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      pipelineId: string;
      stageId: string;
    }): Promise<Opportunity> => {
      if (scope.session !== useAuthStore.getState().sessionVersion)
        throw new Error('Workspace changed.');
      return axios.post(
        endpoint + '/opportunities/' + encodeURIComponent(id) + '/move-pipeline',
        body,
      );
    },
    onSuccess: () => client.invalidateQueries({ queryKey: [...key(scope), 'opportunities'] }),
  });
};

export const useCrmStages = (scope: CrmScope, enabled: boolean, pipelineId?: string) =>
  useQuery({
    queryKey: [...key(scope), 'stages', pipelineId],
    queryFn: ({ signal }) =>
      axios.get<PipelineStage[], PipelineStage[]>(endpoint + '/pipeline-stages', {
        signal,
        params: { activeOnly: false, pipelineId },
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

export const useSavePipelineStage = (scope: CrmScope, pipelineId?: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: Readonly<{ id?: string; body: PipelineStageInput }>): Promise<PipelineStage> => {
      const path = endpoint + '/pipeline-stages';
      if (scope.session !== useAuthStore.getState().sessionVersion)
        throw new Error('Workspace changed.');
      const config = { params: { pipelineId } };
      return id
        ? axios.put(path + '/' + encodeURIComponent(id), body, config)
        : axios.post(path, body, config);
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

export const useMoveOpportunity = (scope: CrmScope) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      opportunityId,
      stage,
    }: Readonly<{ opportunityId: string; stage: PipelineStage }>) => {
      if (scope.session !== useAuthStore.getState().sessionVersion)
        throw new Error('Session changed');
      const path = endpoint + '/opportunities/' + encodeURIComponent(opportunityId);
      const body = { stageId: stage.id };
      if (stage.isWon || stage.isLost) {
        return axios.post<Opportunity, Opportunity>(path + '/close', body);
      }
      return axios.put<Opportunity, Opportunity>(path, body, { timeout: 30_000 });
    },
    onSuccess: () => client.invalidateQueries({ queryKey: [...key(scope), 'opportunities'] }),
  });
};
