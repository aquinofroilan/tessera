import { useState, type SubmitEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { type Contact, useSaveCrmContact } from '@/src/features/crm/api/crm';
import { CrmSelect, type CrmOption } from '@/src/features/crm/components/CrmRecordForm';
import { getApiErrorMessage } from '@/src/lib/api-error';

const fields = [
  { name: 'firstName', label: 'First name', type: 'text', maxLength: 128 },
  { name: 'lastName', label: 'Last name', type: 'text', maxLength: 128 },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'jobTitle', label: 'Job title', type: 'text' },
  { name: 'department', label: 'Department', type: 'text' },
] as const;

export const ContactForm = ({
  contact,
  customers,
  canReadCustomers,
  customersUnavailable,
  onSaved,
  onCancel,
  save,
}: Readonly<{
  contact?: Contact;
  customers: readonly CrmOption[];
  canReadCustomers: boolean;
  customersUnavailable: boolean;
  onSaved: (contact: Contact) => void;
  onCancel: () => void;
  save: ReturnType<typeof useSaveCrmContact>;
}>) => {
  const [customerId, setCustomerId] = useState(contact?.customerId ?? '');
  const [error, setError] = useState('');
  const pending = save.isPending;
  const options =
    contact?.customerId && !customers.some(({ id }) => id === contact.customerId)
      ? [...customers, { id: contact.customerId, name: 'Current customer' }]
      : customers;

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const field = (name: string) => {
      const value = data.get(name);
      return typeof value === 'string' ? value.trim() : '';
    };
    const firstName = field('firstName');
    const lastName = field('lastName');
    if (!firstName && !lastName) {
      setError('Enter a first or last name.');
      return;
    }
    setError('');
    save.mutate(
      {
        id: contact?.id,
        body: {
          firstName,
          lastName,
          email: field('email'),
          phone: field('phone'),
          jobTitle: field('jobTitle'),
          department: field('department'),
          notes: field('notes'),
          customerId: customerId && customerId !== contact?.customerId ? customerId : undefined,
        },
      },
      {
        onSuccess: onSaved,
        onError: (failure) => setError(getApiErrorMessage(failure, 'Could not save this contact.')),
      },
    );
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <fieldset disabled={pending} className="grid gap-4 sm:grid-cols-2">
        {fields.map(({ name, label, type, ...limits }) => (
          <div key={name} className="grid gap-1.5">
            <Label htmlFor={`contact-${name}`}>{label}</Label>
            <Input
              id={`contact-${name}`}
              name={name}
              type={type}
              defaultValue={contact?.[name] ?? ''}
              {...limits}
            />
          </div>
        ))}
        {canReadCustomers && (
          <div className="grid gap-1.5 sm:col-span-2">
            <CrmSelect
              id="contact-customer"
              label="Customer"
              options={options}
              value={customerId}
              onChange={setCustomerId}
              emptyLabel={contact?.customerId ? undefined : 'No customer (prospect)'}
              disabled={pending || customersUnavailable}
            />
            {customersUnavailable && (
              <p className="text-xs text-(--muted)">Customer choices are unavailable.</p>
            )}
          </div>
        )}
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="contact-notes">Notes</Label>
          <Textarea id="contact-notes" name="notes" defaultValue={contact?.notes ?? ''} />
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-(--accent-deep)">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="pill-ghost" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <Spinner className="size-4" aria-hidden="true" />}
          {contact ? 'Save changes' : 'Add contact'}
        </Button>
      </div>
    </form>
  );
};
