import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { IconBell } from '@/components/ui/hugeicons';
import {
  useNotificationAccess,
  useNotificationStream,
  useUnreadNotifications,
} from '@/src/features/notifications/api/notifications';

export function NotificationBell() {
  const { session, organizationId } = useNotificationAccess();
  const count = useUnreadNotifications(session, organizationId);
  useNotificationStream(session, organizationId);
  const unread = count.data?.unread ?? 0;

  return (
    <Button
      asChild
      variant="pill-ghost"
      size="icon-sm"
      className="relative shrink-0 rounded-lg text-(--ink-soft)"
    >
      <Link
        to="/notifications"
        aria-label={unread > 0 ? 'Notifications, ' + unread + ' unread' : 'Notifications'}
        activeProps={{ 'aria-current': 'page' }}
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
      </Link>
    </Button>
  );
}
