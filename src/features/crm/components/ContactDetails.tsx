import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { type Contact, type CrmScope, useContactOpportunities } from '@/src/features/crm/api/crm';
import { getApiErrorMessage } from '@/src/lib/api-error';

export const ContactDetails = ({
  scope,
  contact,
  customerName,
}: Readonly<{ scope: CrmScope; contact: Contact; customerName?: string }>) => {
  const opportunities = useContactOpportunities(scope, contact);
  const fields = [
    ['Customer', contact.customerId ? (customerName ?? 'Customer linked') : 'None (prospect)'],
    ['Status', contact.isActive ? 'Active' : 'Inactive'],
    ['Email', contact.email],
    ['Phone', contact.phone],
    ['Job title', contact.jobTitle],
    ['Department', contact.department],
    ['Notes', contact.notes],
  ];

  return (
    <>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label} className={label === 'Notes' ? 'sm:col-span-2' : undefined}>
            <dt className="text-(--muted)">{label}</dt>
            <dd className="mt-1 wrap-break-word whitespace-pre-wrap">{value || '—'}</dd>
          </div>
        ))}
      </dl>
      <section className="grid gap-2 border-t border-(--rule) pt-4">
        <h2 className="font-display text-lg">Related opportunities</h2>
        {opportunities.isPending && (
          <p role="status" className="flex items-center gap-2 text-sm">
            <Spinner className="size-4" aria-hidden="true" /> Loading opportunities…
          </p>
        )}
        {opportunities.isError && (
          <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
            {getApiErrorMessage(opportunities.error, 'Could not load related opportunities.')}
            <Button type="button" variant="pill-ghost" onClick={() => void opportunities.refetch()}>
              Retry
            </Button>
          </div>
        )}
        {opportunities.data?.length === 0 && (
          <p className="text-sm text-(--muted)">No related opportunities.</p>
        )}
        {opportunities.data && opportunities.data.length > 0 && (
          <ul className="grid gap-1 text-sm">
            {opportunities.data.map(({ id, name }) => (
              <li key={id}>
                <Link
                  to="/crm/opportunities"
                  search={{ opportunityId: id }}
                  className="underline underline-offset-4"
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
};
