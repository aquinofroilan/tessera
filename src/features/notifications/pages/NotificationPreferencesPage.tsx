import { useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  KNOWN_NOTIFICATION_KINDS,
  NOTIFICATION_CHANNELS,
  type NotificationChannel,
} from '@/lib/api/notification-preferences';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { useNotificationAccess } from '@/src/features/notifications/api/notifications';
import {
  useNotificationPreferences,
  useSaveNotificationPreferences,
} from '@/src/features/notifications/api/preferences';
import { getApiErrorMessage } from '@/src/lib/api-error';

const pageHeader = {
  title: 'Notification preferences',
  description: 'Choose which notifications you receive in this workspace.',
};

const settingKey = (kind: string, channel: NotificationChannel) => kind + ':' + channel;

const LoadPreferences = ({ message, retry }: Readonly<{ message: string; retry?: () => void }>) => (
  <Card>
    <CardContent
      className="flex flex-wrap items-center gap-2 py-5 text-sm"
      role={retry ? 'alert' : 'status'}
    >
      {!retry && <Spinner className="size-4" aria-hidden="true" />}
      {message}
      {retry && (
        <Button type="button" variant="pill-ghost" onClick={retry}>
          Retry
        </Button>
      )}
    </CardContent>
  </Card>
);

const PreferencesForm = ({
  session,
  organizationId,
}: Readonly<{ session: number; organizationId: string }>) => {
  const preferences = useNotificationPreferences(session, organizationId);
  const save = useSaveNotificationPreferences(session, organizationId);
  const [draft, setDraft] = useState<ReadonlyMap<string, boolean>>(() => new Map());

  if (preferences.isPending) return <LoadPreferences message="Loading notification preferences…" />;
  if (!preferences.data) {
    return (
      <LoadPreferences
        message={getApiErrorMessage(preferences.error, 'Could not load notification preferences.')}
        retry={() => void preferences.refetch()}
      />
    );
  }

  const saved = new Map(
    preferences.data.map(({ kind, channel, enabled }) => [settingKey(kind, channel), enabled]),
  );
  const currentValue = (kind: string, channel: NotificationChannel) => {
    const key = settingKey(kind, channel);
    return draft.get(key) ?? saved.get(key) ?? true;
  };
  const changes = KNOWN_NOTIFICATION_KINDS.flatMap(({ kind }) =>
    NOTIFICATION_CHANNELS.map(({ channel }) => ({
      kind,
      channel,
      enabled: currentValue(kind, channel),
    })),
  );
  const dirty = changes.some(
    ({ kind, channel, enabled }) => enabled !== (saved.get(settingKey(kind, channel)) ?? true),
  );

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!dirty || save.isPending) return;
    save.mutate(changes, {
      onSuccess: () => {
        setDraft(new Map());
        toast.success('Notification preferences saved');
      },
    });
  };

  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-4">
      <Card className="min-w-0 overflow-hidden">
        <Table aria-label="Notification delivery preferences">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Notification</TableHead>
              {NOTIFICATION_CHANNELS.map(({ channel, label }) => (
                <TableHead key={channel} scope="col" className="text-center">
                  {label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {KNOWN_NOTIFICATION_KINDS.map(({ kind, label }) => (
              <TableRow key={kind}>
                <th scope="row" className="px-4 py-3 text-left text-sm font-medium sm:px-5">
                  {label}
                </th>
                {NOTIFICATION_CHANNELS.map(({ channel, label: channelLabel }) => (
                  <TableCell key={channel} className="text-center">
                    <Switch
                      aria-label={`${label}, ${channelLabel}`}
                      checked={currentValue(kind, channel)}
                      disabled={save.isPending}
                      onCheckedChange={(checked) => {
                        save.reset();
                        setDraft((previous) =>
                          new Map(previous).set(settingKey(kind, channel), checked),
                        );
                      }}
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      {save.isError && (
        <p role="alert" className="text-sm text-(--accent-deep)">
          {getApiErrorMessage(
            save.error,
            'Could not save your notification preferences. Try again.',
          )}
        </p>
      )}
      <Button type="submit" className="justify-self-end" disabled={!dirty || save.isPending}>
        {save.isPending && <Spinner className="size-4" aria-hidden="true" />}
        {save.isPending ? 'Saving…' : 'Save changes'}
      </Button>
    </form>
  );
};

export const NotificationPreferencesPage = () => {
  const { access, session, organizationId } = useNotificationAccess();

  return (
    <DashboardShell pageHeader={pageHeader}>
      {access.isPending && <LoadPreferences message="Loading notification preferences…" />}
      {access.isError && (
        <LoadPreferences
          message="Could not check the active workspace."
          retry={() => void access.refetch()}
        />
      )}
      {access.isSuccess && !organizationId && (
        <p className="text-sm text-(--muted)">
          Select a workspace to change your notification preferences.
        </p>
      )}
      {access.isSuccess && organizationId && (
        <PreferencesForm
          key={session + ':' + organizationId}
          session={session}
          organizationId={organizationId}
        />
      )}
    </DashboardShell>
  );
};
