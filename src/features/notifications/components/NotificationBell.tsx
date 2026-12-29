import { EmptyMessage } from '@/components/ui/empty';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { IconBell, IconChevronRight } from '@/components/ui/hugeicons';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { Spinner } from '@/components/ui/spinner';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  useNotificationAccess,
  useNotificationInbox,
  useNotificationStream,
  useUnreadNotifications,
} from '@/src/features/notifications/api/notifications';

function NotificationPreview({
  session,
  organizationId,
}: Readonly<{ session: number; organizationId: string }>) {
  const inbox = useNotificationInbox(session, organizationId);

  if (inbox.isPending) {
    return (
      <p role="status" className="flex items-center gap-2 p-4 text-(--muted)">
        <Spinner className="size-4" /> Loading notifications…
      </p>
    );
  }

  if (inbox.isError) {
    return (
      <div role="alert" className="flex items-center justify-between gap-2 px-4 py-3">
        <p>Could not load notifications.</p>
        <Button type="button" variant="pill-ghost" size="sm" onClick={() => void inbox.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (inbox.data.length === 0) {
    return <EmptyMessage className="p-4">No notifications yet.</EmptyMessage>;
  }

  return (
    <ul className="min-h-0 divide-y divide-(--rule) overflow-y-auto">
      {inbox.data.slice(0, 5).map((notification) => (
        <li key={notification.id} className="space-y-1 px-4 py-3">
          <p className="line-clamp-2 font-medium wrap-break-word">{notification.title}</p>
          {notification.body && (
            <p className="line-clamp-2 text-xs wrap-break-word text-(--ink-soft)">
              {notification.body}
            </p>
          )}
          {!notification.readAt && <p className="text-xs text-(--accent-deep)">Unread</p>}
        </li>
      ))}
    </ul>
  );
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { access, session, organizationId } = useNotificationAccess();
  const count = useUnreadNotifications(session, organizationId);
  useNotificationStream(session, organizationId);
  const unread = count.data?.unread ?? 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="pill-ghost"
          size="icon-sm"
          className="relative shrink-0 rounded-lg text-(--ink-soft)"
          aria-label={unread > 0 ? 'Notifications, ' + unread + ' unread' : 'Notifications'}
        >
          <IconBell size={18} aria-hidden="true" />
          {unread > 0 && (
            <span
              className="absolute -top-1 -right-1 min-w-4 rounded-full bg-(--accent) px-1 text-center text-[10px] leading-4 font-medium text-white"
              aria-hidden="true"
            >
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label="Recent notifications"
        className="max-h-[min(30rem,var(--radix-popover-content-available-height))] w-[min(22rem,calc(100vw-1rem))] gap-0 border border-(--rule) bg-(--card) p-0 text-(--ink)"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-(--rule) py-2 pr-2 pl-4">
          <PopoverTitle>Notifications</PopoverTitle>
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild variant="ghost" size="icon-sm">
                  <Link
                    to="/notifications"
                    aria-label="View all notifications"
                    onClick={() => setOpen(false)}
                  >
                    <IconChevronRight size={16} aria-hidden="true" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>View all notifications</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        {organizationId ? (
          <NotificationPreview session={session} organizationId={organizationId} />
        ) : (
          <p className="p-4 text-(--muted)">
            {access.isPending
              ? 'Loading workspace…'
              : access.isError
                ? 'Could not load workspace notifications.'
                : 'Select a workspace to view notifications.'}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
