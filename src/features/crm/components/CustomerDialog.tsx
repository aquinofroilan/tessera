import { useState, type SubmitEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import {
  customerSegments,
  type CrmScope,
  type Customer,
  type CustomerInput,
  useSaveCrmCustomer,
} from '@/src/features/crm/api/crm';
import { getApiErrorMessage } from '@/src/lib/api-error';

export type CustomerDialogSelection =
  | { mode: 'create'; defaults?: Partial<CustomerInput> }
  | { mode: 'edit' | 'deactivate'; customer: Customer };

export const customerSegmentLabel = (segment: CustomerInput['customerSegment']) =>
  segment.charAt(0) + segment.slice(1).toLowerCase();

export const CustomerDialog = ({
  scope,
  selection,
  onClose,
  onSaved,
}: Readonly<{
  scope: CrmScope;
  selection: CustomerDialogSelection;
  onClose: () => void;
  onSaved?: (customer: Customer) => void;
}>) => {
  const initial = selection.mode === 'create' ? selection.defaults : selection.customer;
  const [segment, setSegment] = useState(initial?.customerSegment ?? 'RETAIL');
  const [paymentTerms, setPaymentTerms] = useState(String(initial?.paymentTermDays ?? 30));
  const [error, setError] = useState('');
  const save = useSaveCrmCustomer(scope);
  const deactivating = selection.mode === 'deactivate';
  let title = 'Add customer';
  let description = 'Create a customer record for sales and billing.';
  let action = 'Create customer';
  if (selection.mode === 'edit') {
    title = 'Edit customer';
    description = 'Update the customer’s contact and billing details.';
    action = 'Save changes';
  } else if (selection.mode === 'deactivate') {
    title = 'Deactivate customer?';
    description = `${selection.customer.name} will no longer be available for new opportunities.`;
    action = 'Deactivate';
  }

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) return;
    const callbacks = {
      onSuccess: (customer: Customer) => {
        onSaved?.(customer);
        onClose();
      },
    };
    if (selection.mode === 'deactivate') {
      save.mutate({ action: 'deactivate', id: selection.customer.id }, callbacks);
      return;
    }

    const data = new FormData(event.currentTarget);
    const field = (key: string) => {
      const value = data.get(key);
      return typeof value === 'string' ? value.trim() : '';
    };
    const name = field('name');
    if (!name) {
      setError('Enter a customer name.');
      return;
    }
    const paymentTermDays = Number(paymentTerms);
    if (
      !paymentTerms ||
      !Number.isInteger(paymentTermDays) ||
      paymentTermDays < 0 ||
      paymentTermDays > 2147483647
    ) {
      setError('Enter a whole number of payment term days between 0 and 2147483647.');
      return;
    }
    const body = {
      name,
      contactName: field('contactName'),
      contactEmail: field('contactEmail'),
      contactPhone: field('contactPhone'),
      paymentTermDays,
      customerSegment: segment,
    };
    setError('');
    if (selection.mode === 'edit') {
      save.mutate({ action: 'edit', id: selection.customer.id, body }, callbacks);
    } else {
      save.mutate({ action: 'create', body }, callbacks);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent className="max-h-[80dvh] overflow-y-auto" showCloseButton={!save.isPending}>
        <div className="grid gap-1.5 pr-6">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </div>
        <form className="grid gap-4" onSubmit={submit}>
          {!deactivating && (
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ['name', 'Customer name', 'text'],
                  ['contactName', 'Contact name', 'text'],
                  ['contactEmail', 'Contact email', 'email'],
                  ['contactPhone', 'Contact phone', 'tel'],
                ] as const
              ).map(([field, label, type]) => (
                <div key={field} className="grid gap-1.5">
                  <Label htmlFor={'customer-' + field}>{label}</Label>
                  <Input
                    id={'customer-' + field}
                    name={field}
                    type={type}
                    defaultValue={initial?.[field] ?? ''}
                    required={field === 'name'}
                    disabled={save.isPending}
                  />
                </div>
              ))}
              <div className="grid gap-1.5">
                <Label htmlFor="customer-payment-terms">Payment term days</Label>
                <InputGroup className="h-auto rounded-[10px] border-(--rule) bg-(--card) has-[[data-slot=input-group-control]:focus-visible]:border-(--ink) has-[[data-slot=input-group-control]:focus-visible]:shadow-[0_0_0_3px_rgb(23_22_15/6%)] has-[[data-slot=input-group-control]:focus-visible]:ring-0">
                  <InputGroupInput
                    id="customer-payment-terms"
                    name="paymentTermDays"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]+"
                    value={paymentTerms}
                    onChange={(event) => {
                      if (/^\d*$/.test(event.target.value)) setPaymentTerms(event.target.value);
                    }}
                    required
                    disabled={save.isPending}
                    className="border-0 focus-visible:shadow-none"
                  />
                  <InputGroupAddon align="inline-end" className="pr-3.5">
                    <InputGroupText aria-hidden="true">days</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="customer-segment">Segment</Label>
                <Select
                  value={segment}
                  onValueChange={(value) => setSegment(value as CustomerInput['customerSegment'])}
                  disabled={save.isPending}
                >
                  <SelectTrigger id="customer-segment" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {customerSegments.map((value) => (
                      <SelectItem key={value} value={value}>
                        {customerSegmentLabel(value)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          {(error || save.isError) && (
            <p role="alert" className="text-sm text-(--accent-deep)">
              {error || getApiErrorMessage(save.error, 'Could not save the customer.')}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="pill-ghost" disabled={save.isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={deactivating ? 'destructive' : 'default'}
              disabled={save.isPending}
            >
              {save.isPending && <Spinner className="size-4" />}
              {action}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
