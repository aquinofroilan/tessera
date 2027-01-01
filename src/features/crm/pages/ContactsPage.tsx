import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EmptyMessage } from '@/components/ui/empty';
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
  type Contact,
  type CrmScope,
  useCrmContact,
  useCrmContacts,
  useCrmCustomers,
  useSaveCrmContact,
} from '@/src/features/crm/api/crm';
import { ContactDetails } from '@/src/features/crm/components/ContactDetails';
import { ContactForm } from '@/src/features/crm/components/ContactForm';
import { SalesActivities } from '@/src/features/crm/components/SalesActivities';
import { CrmSelect } from '@/src/features/crm/components/CrmRecordForm';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { getApiErrorMessage } from '@/src/lib/api-error';

const pageHeader = {
  title: 'Contacts',
  description: 'Keep track of the people you work with at customers and prospective accounts.',
};

const contactName = ({ firstName, lastName }: Contact) =>
  [firstName, lastName].filter(Boolean).join(' ');
type Selection = { mode: 'create' } | { mode: 'detail' | 'edit'; id: string };

const LoadContactState = ({
  pending,
  message,
  retry,
}: Readonly<{ pending?: boolean; message: string; retry?: () => void }>) => (
  <div role={pending ? 'status' : 'alert'} className="flex flex-wrap items-center gap-2 text-sm">
    {pending && <Spinner className="size-4" aria-hidden="true" />}
    {message}
    {retry && (
      <Button type="button" variant="pill-ghost" onClick={retry}>
        Retry
      </Button>
    )}
  </div>
);

const ContactDirectory = ({
  scope,
  canWrite,
  canReadCustomers,
  canReadMembers,
}: Readonly<{
  scope: CrmScope;
  canWrite: boolean;
  canReadCustomers: boolean;
  canReadMembers: boolean;
}>) => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [association, setAssociation] = useState('all');
  const [selection, setSelection] = useState<Selection | null>(null);
  const contacts = useCrmContacts(scope);
  const customers = useCrmCustomers(scope, canReadCustomers);
  const detail = useCrmContact(scope, selection && 'id' in selection ? selection.id : '');
  const save = useSaveCrmContact(scope);
  const customerNames = new Map(customers.data?.map(({ id, name }) => [id, name]));
  const searchTerm = search.trim().toLowerCase();
  const visibleContacts = (contacts.data ?? [])
    .filter((contact) => {
      if (status !== 'all' && contact.isActive !== (status === 'active')) return false;
      if (association !== 'all' && Boolean(contact.customerId) !== (association === 'customer'))
        return false;
      const customer = contact.customerId ? customerNames.get(contact.customerId) : undefined;
      return [
        contactName(contact),
        contact.email,
        contact.phone,
        contact.jobTitle,
        contact.department,
        customer,
      ].some((value) => value?.toLowerCase().includes(searchTerm));
    })
    .sort((first, second) => contactName(first).localeCompare(contactName(second)));
  const selected = detail.data;
  const forming =
    canWrite && (selection?.mode === 'create' || (selection?.mode === 'edit' && selected));

  let title = selected ? contactName(selected) : 'Contact details';
  if (selection?.mode === 'create') title = 'Add contact';
  else if (selection?.mode === 'edit') title = 'Edit contact';

  return (
    <DashboardShell
      pageHeader={{
        ...pageHeader,
        actions: canWrite && (
          <Button type="button" onClick={() => setSelection({ mode: 'create' })}>
            Add contact
          </Button>
        ),
      }}
    >
      <Card className="min-w-0 overflow-hidden">
        <CardHeader className="grid gap-3 border-b border-(--rule) sm:grid-cols-3">
          <div className="grid gap-1.5">
            <Label htmlFor="contact-search">Search contacts</Label>
            <Input
              id="contact-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <CrmSelect
            id="contact-status"
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { id: 'active', name: 'Active' },
              { id: 'inactive', name: 'Inactive' },
              { id: 'all', name: 'All statuses' },
            ]}
          />
          <CrmSelect
            id="contact-association"
            label="Association"
            value={association}
            onChange={setAssociation}
            options={[
              { id: 'all', name: 'All contacts' },
              { id: 'customer', name: 'Linked to customer' },
              { id: 'prospect', name: 'Prospects' },
            ]}
          />
        </CardHeader>
        {contacts.isPending && (
          <CardContent className="py-4">
            <LoadContactState pending message="Loading contacts…" />
          </CardContent>
        )}
        {contacts.isError && (
          <CardContent className="py-4">
            <LoadContactState
              message={getApiErrorMessage(contacts.error, 'Could not load contacts.')}
              retry={() => void contacts.refetch()}
            />
          </CardContent>
        )}
        {contacts.isSuccess && visibleContacts.length === 0 && (
          <CardContent>
            <EmptyMessage>
              {contacts.data.length ? 'No contacts match your filters.' : 'No contacts yet.'}
            </EmptyMessage>
          </CardContent>
        )}
        {contacts.isSuccess && visibleContacts.length > 0 && (
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleContacts.map((contact) => (
                  <TableRow key={contact.id}>
                    <TableCell>
                      <button
                        type="button"
                        className="text-left font-medium underline underline-offset-4"
                        onClick={() => setSelection({ mode: 'detail', id: contact.id })}
                      >
                        {contactName(contact)}
                      </button>
                      {contact.jobTitle && (
                        <p className="text-xs text-(--muted)">{contact.jobTitle}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      {contact.customerId
                        ? (customerNames.get(contact.customerId) ?? 'Customer linked')
                        : 'Prospect'}
                    </TableCell>
                    <TableCell>{contact.email || '—'}</TableCell>
                    <TableCell>{contact.phone || '—'}</TableCell>
                    <TableCell>{contact.isActive ? 'Active' : 'Inactive'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        )}
      </Card>
      <Dialog
        open={Boolean(selection)}
        onOpenChange={(open) => {
          if (!open && !save.isPending) setSelection(null);
        }}
      >
        {selection && (
          <DialogContent
            className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl"
            showCloseButton={!save.isPending}
          >
            <div className="grid gap-1.5">
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>
                {forming
                  ? 'Enter contact details and optionally link a customer.'
                  : 'View contact information and related opportunities.'}
              </DialogDescription>
            </div>
            {forming ? (
              <ContactForm
                key={selected?.id ?? 'new'}
                contact={selected}
                customers={customers.data ?? []}
                canReadCustomers={canReadCustomers}
                customersUnavailable={!customers.isSuccess}
                save={save}
                onCancel={() => setSelection(selected ? { mode: 'detail', id: selected.id } : null)}
                onSaved={(contact) => {
                  toast.success('Contact saved');
                  setSelection({ mode: 'detail', id: contact.id });
                }}
              />
            ) : (
              <>
                {detail.isPending && <LoadContactState pending message="Loading contact…" />}
                {detail.isError && (
                  <LoadContactState
                    message={getApiErrorMessage(detail.error, 'Could not load this contact.')}
                    retry={() => void detail.refetch()}
                  />
                )}
                {detail.isSuccess && selected && (
                  <>
                    <ContactDetails
                      scope={scope}
                      contact={selected}
                      customerName={customerNames.get(selected.customerId ?? '')}
                    />
                    <SalesActivities
                      key={selected.id}
                      scope={scope}
                      target={{ kind: 'contact', id: selected.id }}
                      canWrite={canWrite}
                      canReadMembers={canReadMembers}
                    />
                    {canWrite && (
                      <Button
                        type="button"
                        variant="pill-ghost"
                        className="justify-self-end"
                        onClick={() => setSelection({ mode: 'edit', id: selected.id })}
                      >
                        Edit contact
                      </Button>
                    )}
                  </>
                )}
              </>
            )}
          </DialogContent>
        )}
      </Dialog>
    </DashboardShell>
  );
};

export const ContactsPage = () => {
  const access = usePermissions();
  const session = useAuthStore((state) => state.sessionVersion);
  const organizationId = access.data?.organizationId;
  const permissions = access.data?.permissions ?? [];
  if (organizationId && permissions.includes('crm:read')) {
    return (
      <ContactDirectory
        key={session + ':' + organizationId}
        scope={{ session, organizationId }}
        canWrite={permissions.includes('crm:write')}
        canReadCustomers={permissions.includes('ar:read')}
        canReadMembers={permissions.includes('user:read')}
      />
    );
  }

  return (
    <DashboardShell pageHeader={pageHeader}>
      {access.isPending && <LoadContactState pending message="Checking CRM access…" />}
      {access.isError && (
        <LoadContactState
          message="Could not check CRM access."
          retry={() => void access.refetch()}
        />
      )}
      {access.isSuccess && (
        <LoadContactState message="CRM read access is required to view contacts." />
      )}
    </DashboardShell>
  );
};
