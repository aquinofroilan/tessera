import { useId, useState, type SubmitEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import {
  activityTypeLabels,
  type ActivityInput,
  useRecordSalesActivity,
} from '@/src/features/crm/api/activities';
import { CrmSelect } from '@/src/features/crm/components/CrmRecordForm';
import { getApiErrorMessage } from '@/src/lib/api-error';

const localNow = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export const SalesActivityForm = ({
  save,
  onClose,
}: Readonly<{ save: ReturnType<typeof useRecordSalesActivity>; onClose: () => void }>) => {
  const id = useId();
  const [type, setType] = useState<ActivityInput['type']>('CALL');
  const [occurredAt] = useState(localNow);
  const [error, setError] = useState('');

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) return;
    const data = new FormData(event.currentTarget);
    const field = (name: string) => {
      const value = data.get(name);
      return typeof value === 'string' ? value.trim() : '';
    };
    const subject = field('subject');
    if (!subject) {
      setError('Enter a subject.');
      return;
    }
    setError('');
    save.mutate(
      {
        type,
        subject,
        body: field('body') || undefined,
        occurredAt: field('occurredAt'),
        dueAt: field('dueAt') || undefined,
      },
      {
        onSuccess: onClose,
        onError: (failure) =>
          setError(getApiErrorMessage(failure, 'Could not record this activity.')),
      },
    );
  };

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-lg border border-(--rule) p-3">
      <fieldset disabled={save.isPending} className="grid gap-3 sm:grid-cols-2">
        <CrmSelect
          id={id + '-type'}
          label="Activity type"
          options={Object.entries(activityTypeLabels).map(([key, name]) => ({ id: key, name }))}
          value={type}
          onChange={(value) => {
            if (Object.hasOwn(activityTypeLabels, value)) setType(value as ActivityInput['type']);
          }}
          disabled={save.isPending}
        />
        <div className="grid gap-1.5">
          <Label htmlFor={id + '-subject'}>Subject</Label>
          <Input id={id + '-subject'} name="subject" required />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor={id + '-occurred'}>Activity date and time</Label>
          <Input
            id={id + '-occurred'}
            name="occurredAt"
            type="datetime-local"
            defaultValue={occurredAt}
            required
          />
        </div>
        {type === 'TASK' && (
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor={id + '-due'}>Due date and time</Label>
            <Input id={id + '-due'} name="dueAt" type="datetime-local" required />
          </div>
        )}
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor={id + '-notes'}>Notes</Label>
          <Textarea id={id + '-notes'} name="body" />
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-(--accent-deep)">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="pill-ghost" disabled={save.isPending} onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Spinner className="size-4" aria-hidden="true" />}
          Record activity
        </Button>
      </div>
    </form>
  );
};
