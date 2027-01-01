import { EmptyMessage } from '@/components/ui/empty';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import {
  leadStatuses,
  opportunityStatuses,
  recordName,
  type CrmKind,
  type CrmRecord,
  type CrmScope,
  useCrmCustomer,
  useCrmCustomers,
  useCrmList,
  useCrmRecord,
  useCrmStages,
  useCrmPipelines,
  useSaveCrmRecord,
} from '@/src/features/crm/api/crm';
import {
  CrmRecordForm,
  CrmSelect,
  type CrmOption,
} from '@/src/features/crm/components/CrmRecordForm';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { OpportunityStageHistory } from '@/src/features/crm/components/OpportunityStageHistory';
import { OpportunityPipelineTransfer } from '@/src/features/crm/components/OpportunityPipelineTransfer';
import { SalesActivities } from '@/src/features/crm/components/SalesActivities';
import {
  useAssignableOrganizationRoles,
  useOrganizationMembers,
} from '@/src/features/organization/api/members';
import { isSalesRepRole, memberDisplayName } from '@/src/features/crm/salesReps';
import { formatCurrencyAmount } from '@/src/lib/format-currency';

const titles = { leads: 'Leads', opportunities: 'Opportunities' };
const descriptions = {
  leads: 'Track prospects and qualify leads for conversion.',
  opportunities: 'Track potential deals, their value, and expected close dates.',
};

type DialogState = { mode: 'create' } | { mode: 'detail' | 'edit' | 'convert'; id: string };
const statusLabel = (status: string) => status.slice(0, 1) + status.slice(1).toLowerCase();
const findName = (options: readonly CrmOption[], id: string | null) =>
  options.find((option) => option.id === id)?.name;

const LoadState = ({
  pending,
  message,
  retry,
}: Readonly<{
  pending: boolean;
  message: string;
  retry?: () => void;
}>) => (
  <div className="flex flex-wrap items-center gap-3 text-sm" role={pending ? 'status' : 'alert'}>
    {pending && <Spinner className="size-4" />}
    <span>{message}</span>
    {retry && (
      <Button type="button" variant="pill-ghost" onClick={retry}>
        Retry
      </Button>
    )}
  </div>
);

const RecordDetails = ({
  record,
  owners,
  customers,
  stages,
}: Readonly<{
  record: CrmRecord;
  owners: readonly CrmOption[];
  customers: readonly CrmOption[];
  stages: readonly CrmOption[];
}>) => {
  const fields =
    'fullName' in record
      ? [
          ['Company', record.company],
          ['Email', record.email],
          ['Phone', record.phone],
          ['Lead source', record.sourceName],
        ]
      : [
          ['Customer', findName(customers, record.customerId) ?? 'Unavailable'],
          ['Pipeline', record.pipelineName],
          ['Pipeline stage', findName(stages, record.stageId) ?? 'Unavailable'],
          ['Estimated value', formatCurrencyAmount(record.amount, record.currency)],
          ['Expected close date', record.expectedCloseDate],
        ];
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      {[
        ['Status', statusLabel(record.status)],
        ...fields,
        [
          'Owner',
          record.ownerUserId
            ? (findName(owners, record.ownerUserId) ?? 'Unavailable')
            : 'Unassigned',
        ],
        ['Notes', record.notes],
      ].map(([label, value]) => (
        <div key={label} className={label === 'Notes' ? 'sm:col-span-2' : undefined}>
          <dt className="text-(--muted)">{label}</dt>
          <dd className="mt-1 wrap-break-word whitespace-pre-wrap">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
};

const CrmRecords = ({
  kind,
  scope,
  initialRecordId,
  canWrite,
  canReadCustomers,
  canCreateCustomers,
  canReadMembers,
}: Readonly<{
  kind: CrmKind;
  scope: CrmScope;
  initialRecordId?: string;
  canWrite: boolean;
  canReadCustomers: boolean;
  canCreateCustomers: boolean;
  canReadMembers: boolean;
}>) => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [owner, setOwner] = useState('');
  const [dialog, setDialog] = useState<DialogState | null>(
    initialRecordId ? { mode: 'detail', id: initialRecordId } : null,
  );
  const pipelines = useCrmPipelines(scope, kind === 'opportunities');
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>();
  const pipelineOptions = pipelines.data ?? [];
  const pipelineId = (
    pipelineOptions.find(({ id }) => id === selectedPipelineId) ??
    pipelineOptions.find(({ isDefault }) => isDefault) ??
    pipelineOptions[0]
  )?.id;
  const list = useCrmList(
    scope,
    kind,
    status,
    owner,
    pipelineId,
    kind === 'leads' || Boolean(pipelineId),
  );
  const detail = useCrmRecord(scope, kind, dialog && 'id' in dialog ? dialog.id : '');
  const members = useOrganizationMembers(canReadMembers, scope.session, scope.organizationId);
  const roles = useAssignableOrganizationRoles(
    canReadMembers && canWrite,
    scope.session,
    scope.organizationId,
  );
  const customers = useCrmCustomers(scope, kind === 'opportunities' && canReadCustomers);
  const stages = useCrmStages(scope, kind === 'opportunities' && Boolean(pipelineId), pipelineId);
  const save = useSaveCrmRecord(scope);
  const owners = (members.data ?? []).map((member) => ({
    id: member.id,
    name: memberDisplayName(member),
  }));
  const eligibleOwners = (members.data ?? [])
    .filter(
      (member) =>
        member.status === 'ACTIVE' &&
        member.roles.some((role) => isSalesRepRole(role, roles.data ?? [])),
    )
    .map((member) => ({ id: member.id, name: memberDisplayName(member) }));
  const statuses = kind === 'leads' ? leadStatuses : opportunityStatuses;
  const title = titles[kind];
  const singular = kind === 'leads' ? 'lead' : 'opportunity';
  const term = search.trim().toLocaleLowerCase();
  const records = (list.data ?? []).filter((record) => {
    const fields =
      'fullName' in record
        ? [record.fullName, record.company, record.email, record.sourceName]
        : [
            record.name,
            findName(customers.data ?? [], record.customerId),
            findName(stages.data ?? [], record.stageId),
          ];
    return fields.some((field) => field?.toLocaleLowerCase().includes(term));
  });
  const selected = dialog?.mode !== 'create' ? detail.data : undefined;
  const selectedPipeline = selected && 'pipelineId' in selected ? selected.pipelineId : undefined;
  const detailStages = useCrmStages(scope, Boolean(selectedPipeline), selectedPipeline);
  const selectedCustomerId = selected && 'customerId' in selected ? selected.customerId : undefined;
  const selectedCustomer = useCrmCustomer(
    scope,
    selectedCustomerId,
    canReadCustomers && !customers.data?.some(({ id }) => id === selectedCustomerId),
  );
  let detailCustomers;
  if (selectedCustomer.data) {
    detailCustomers = [selectedCustomer.data];
  } else {
    detailCustomers = customers.data ?? [];
  }
  const editing = dialog?.mode === 'edit';
  const converting = dialog?.mode === 'convert';
  const canEdit =
    selected &&
    ('fullName' in selected ? selected.status !== 'CONVERTED' : selected.status === 'OPEN');
  const canConvert =
    selected &&
    'fullName' in selected &&
    (selected.status === 'NEW' || selected.status === 'QUALIFIED');
  let dialogTitle = 'Record details';
  if (converting) {
    dialogTitle = 'Convert lead to opportunity';
  } else if (editing) {
    dialogTitle = 'Edit ' + singular;
  } else if (dialog?.mode === 'create') {
    dialogTitle = 'Create ' + singular;
  } else if (selected) {
    dialogTitle = recordName(selected);
  }

  return (
    <DashboardShell
      pageHeader={{
        title,
        description: descriptions[kind],
        actions: canWrite && (
          <Button type="button" onClick={() => setDialog({ mode: 'create' })}>
            Create {singular}
          </Button>
        ),
      }}
    >
      <Card className="min-w-0 overflow-hidden">
        <CardHeader className="grid gap-3 sm:grid-cols-3">
          <div className="grid gap-1.5">
            <Label htmlFor="crm-search">Search {title.toLowerCase()}</Label>
            <Input
              id="crm-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <CrmSelect
            id="crm-status-filter"
            label="Status"
            emptyLabel="All statuses"
            value={status}
            onChange={setStatus}
            options={statuses.map((value) => ({ id: value, name: statusLabel(value) }))}
          />
          {kind === 'opportunities' && (
            <CrmSelect
              id="crm-pipeline-filter"
              label="Sales pipeline"
              value={pipelineId ?? ''}
              onChange={setSelectedPipelineId}
              options={pipelineOptions.map(({ id, name, isActive }) => ({
                id,
                name: isActive ? name : name + ' (inactive)',
              }))}
              disabled={!pipelineOptions.length}
            />
          )}
          {!!owners.length && (
            <CrmSelect
              id="crm-owner-filter"
              label="Owner"
              emptyLabel="All owners"
              value={owner}
              onChange={setOwner}
              options={owners}
            />
          )}
        </CardHeader>
        {kind === 'opportunities' && pipelines.isError ? (
          <CardContent>
            <LoadState
              pending={false}
              message="Could not load pipelines."
              retry={() => void pipelines.refetch()}
            />
          </CardContent>
        ) : list.isPending ? (
          <CardContent>
            <LoadState pending message={'Loading ' + title.toLowerCase() + '…'} />
          </CardContent>
        ) : list.isError ? (
          <CardContent>
            <LoadState
              pending={false}
              message={'Could not load ' + title.toLowerCase() + '.'}
              retry={() => void list.refetch()}
            />
          </CardContent>
        ) : records.length === 0 ? (
          <CardContent>
            <EmptyMessage>No {title.toLowerCase()} match your search or filters.</EmptyMessage>
          </CardContent>
        ) : (
          <CardContent className="p-0">
            <Table className="min-w-[620px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>{kind === 'leads' ? 'Company' : 'Pipeline stage'}</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>{kind === 'leads' ? 'Source' : 'Estimated value'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>
                      <button
                        type="button"
                        className="font-medium underline underline-offset-4"
                        onClick={() => setDialog({ mode: 'detail', id: record.id })}
                      >
                        {recordName(record)}
                      </button>
                    </TableCell>
                    <TableCell>
                      {'fullName' in record
                        ? record.company || '—'
                        : (findName(stages.data ?? [], record.stageId) ?? '—')}
                    </TableCell>
                    <TableCell>{statusLabel(record.status)}</TableCell>
                    <TableCell>
                      {'fullName' in record
                        ? record.sourceName || '—'
                        : formatCurrencyAmount(record.amount, record.currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open && !save.isPending) setDialog(null);
        }}
      >
        {dialog && (
          <DialogContent
            className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl"
            showCloseButton={!save.isPending}
          >
            <div className="grid gap-1.5">
              <DialogTitle>{dialogTitle}</DialogTitle>
              <DialogDescription>
                {converting
                  ? 'Choose a customer and pipeline stage for the new opportunity.'
                  : 'Review or update CRM information for this workspace.'}
              </DialogDescription>
            </div>
            {dialog.mode === 'create' || ((editing || converting) && selected) ? (
              <CrmRecordForm
                key={dialog.mode}
                scope={scope}
                kind={kind}
                record={selected}
                convert={converting}
                save={save}
                canReadCustomers={canReadCustomers}
                canCreateCustomers={canCreateCustomers}
                owners={eligibleOwners}
                onCancel={() => setDialog(selected ? { mode: 'detail', id: selected.id } : null)}
                onSaved={(record) => {
                  toast.success(converting ? 'Lead converted' : 'CRM record saved');
                  if (!converting && 'pipelineId' in record)
                    setSelectedPipelineId(record.pipelineId);
                  setDialog(converting ? null : { mode: 'detail', id: record.id });
                }}
              />
            ) : detail.isPending ? (
              <LoadState pending message="Loading record…" />
            ) : detail.isError ? (
              <LoadState
                pending={false}
                message="Could not load this record."
                retry={() => void detail.refetch()}
              />
            ) : (
              selected && (
                <>
                  <RecordDetails
                    record={selected}
                    owners={owners}
                    customers={detailCustomers}
                    stages={detailStages.data ?? []}
                  />
                  {!('fullName' in selected) && (
                    <>
                      <OpportunityStageHistory scope={scope} opportunity={selected} />
                      <SalesActivities
                        key={selected.id}
                        scope={scope}
                        target={{ kind: 'opportunity', id: selected.id }}
                        canWrite={canWrite}
                        canReadMembers={canReadMembers}
                      />
                      {canWrite && selected.status === 'OPEN' && (
                        <OpportunityPipelineTransfer
                          key={selected.id}
                          scope={scope}
                          opportunity={selected}
                          pipelines={pipelineOptions}
                          onTransferred={(record) => setSelectedPipelineId(record.pipelineId)}
                        />
                      )}
                    </>
                  )}
                  {canWrite && canEdit && (
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        type="button"
                        variant="pill-ghost"
                        onClick={() => setDialog({ mode: 'edit', id: selected.id })}
                      >
                        Edit {singular}
                      </Button>
                      {canConvert && (
                        <Button
                          type="button"
                          onClick={() => setDialog({ mode: 'convert', id: selected.id })}
                        >
                          Convert lead
                        </Button>
                      )}
                    </div>
                  )}
                </>
              )
            )}
          </DialogContent>
        )}
      </Dialog>
    </DashboardShell>
  );
};

export const CrmRecordsPage = ({
  kind,
  initialRecordId,
}: Readonly<{ kind: CrmKind; initialRecordId?: string }>) => {
  const access = usePermissions();
  const session = useAuthStore((state) => state.sessionVersion);
  const organizationId = access.data?.organizationId;
  const permissions = access.data?.permissions ?? [];
  if (organizationId && permissions.includes('crm:read')) {
    return (
      <CrmRecords
        key={session + ':' + organizationId + ':' + kind}
        kind={kind}
        initialRecordId={initialRecordId}
        scope={{ session, organizationId }}
        canWrite={permissions.includes('crm:write')}
        canReadCustomers={permissions.includes('ar:read')}
        canCreateCustomers={permissions.includes('ar:create')}
        canReadMembers={permissions.includes('user:read')}
      />
    );
  }
  return (
    <DashboardShell pageHeader={{ title: titles[kind], description: descriptions[kind] }}>
      {access.isPending ? (
        <LoadState pending message="Checking CRM access…" />
      ) : access.isError ? (
        <LoadState
          pending={false}
          message="Could not check CRM access."
          retry={() => void access.refetch()}
        />
      ) : (
        <p role="alert" className="text-sm">
          CRM read access is required for this workspace.
        </p>
      )}
    </DashboardShell>
  );
};
