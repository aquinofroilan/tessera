import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Notification01Icon, RefreshIcon } from '@hugeicons/core-free-icons';
import { EmptyMessage } from '@/components/ui/empty';
import { Item, ItemContent } from '@/components/ui/item';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import {
  type InboxNotification,
  useMarkNotificationsRead,
  useNotificationAccess,
  useNotificationInbox,
} from '@/src/features/notifications/api/notifications';
import { getApiErrorMessage, toastApiError } from '@/src/lib/api-error';

const categoryLabels: Record<InboxNotification['category'], string> = {
  SYSTEM: 'System',
  APPROVAL: 'Approval',
  REMINDER: 'Reminder',
  EVENT: 'Event',
  INFO: 'Information',
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function sourcePath(link: string | null) {
  if (!link) return;
  try {
    const url = new URL(link, window.location.origin);
    if (url.protocol === window.location.protocol && url.origin === window.location.origin)
      return url.href;
  } catch {
    return;
  }
}

export function NotificationsPage() {
  const { access, session, organizationId } = useNotificationAccess();
  const inbox = useNotificationInbox(session, organizationId);
  const markRead = useMarkNotificationsRead(session, organizationId);
  const hasUnread = inbox.data?.some((notification) => !notification.readAt);

  function mark(id: string | null) {
    if (markRead.isPending) return;
    markRead.mutate(id, {
      onError: (error) => toastApiError(error, 'Could not mark notifications as read.'),
    });
  }

  return (
    <DashboardShell
      pageHeader={{
        title: 'Notifications',
        description: 'Review updates, approvals, and reminders for this workspace.',
        actions: hasUnread && (
          <Button
            type="button"
            variant="pill-ghost"
            className="border border-(--rule)"
            disabled={markRead.isPending}
            onClick={() => mark(null)}
          >
            Mark all as read
          </Button>
        ),
      }}
    >
      <Card>
        <CardContent>
          {access.isError || (organizationId && inbox.isError) ? (
            <div className="flex flex-wrap items-center gap-3 text-sm" role="alert">
              <span>
                {getApiErrorMessage(access.error ?? inbox.error, 'Could not load notifications.')}
              </span>
              <Button
                type="button"
                variant="pill-ghost"
                onClick={() => void (access.isError ? access.refetch() : inbox.refetch())}
              >
                Retry
              </Button>
            </div>
          ) : access.isPending || (organizationId && inbox.isPending) ? (
            <p className="flex items-center gap-2 text-sm" role="status">
              <Spinner className="size-4" /> Loading notifications…
            </p>
          ) : !organizationId ? (
            <p className="text-sm text-(--muted)">Select a workspace to view your notifications.</p>
          ) : !inbox.data?.length ? (
            <EmptyMessage
              heading="No notifications yet"
              icon={Notification01Icon}
              className="min-h-64 bg-linear-to-b from-(--paper-2)/55 to-transparent"
              action={{
                label: 'Refresh',
                icon: RefreshIcon,
                onClick: () => void inbox.refetch(),
                pending: inbox.isFetching,
              }}
            >
              You’re all caught up. New notifications will appear here.
            </EmptyMessage>
          ) : (
            <ul className="divide-y divide-(--rule)">
              {inbox.data.map((notification) => {
                const source = sourcePath(notification.link);
                const date = notification.createdAt ? new Date(notification.createdAt) : null;
                return (
                  <Item
                    asChild
                    key={notification.id}
                    className="items-start gap-3 rounded-none border-0 px-0 py-4"
                  >
                    <li>
                      <ItemContent className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-(--muted)">
                          <span>
                            {categoryLabels[notification.category] ?? notification.category}
                          </span>
                          {date && Number.isFinite(date.getTime()) && (
                            <time dateTime={date.toISOString()}>{dateFormatter.format(date)}</time>
                          )}
                          {!notification.readAt && (
                            <span className="text-(--accent-deep)">Unread</span>
                          )}
                        </div>
                        <h2 className="font-medium wrap-break-word">{notification.title}</h2>
                        {notification.body && (
                          <p className="text-sm wrap-break-word whitespace-pre-wrap text-(--ink-soft)">
                            {notification.body}
                          </p>
                        )}
                        {source && (
                          <a href={source} className="text-sm underline underline-offset-4">
                            Open related record
                          </a>
                        )}
                      </ItemContent>
                      {!notification.readAt && (
                        <Button
                          type="button"
                          variant="pill-ghost"
                          size="sm"
                          disabled={markRead.isPending}
                          onClick={() => mark(notification.id)}
                          aria-label={'Mark as read: ' + notification.title}
                        >
                          Mark as read
                        </Button>
                      )}
                    </li>
                  </Item>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
