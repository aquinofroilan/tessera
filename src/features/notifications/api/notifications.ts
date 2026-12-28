import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { getSessionToken, useAuthStore } from '@/src/features/auth/stores/authStore';
import { axios } from '@/src/lib/axios';

const endpoint = '/api/v1/notifications';

export type InboxNotification = Readonly<{
  id: string;
  category: 'SYSTEM' | 'APPROVAL' | 'REMINDER' | 'EVENT' | 'INFO';
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  createdAt: string | null;
}>;

type UnreadCount = Readonly<{ unread: number }>;

const notificationKey = (session: number, organizationId: string | null) =>
  ['notifications', session, organizationId] as const;

export function useNotificationAccess() {
  const access = usePermissions();
  const session = useAuthStore((state) => state.sessionVersion);
  const organizationId = access.data?.organizationId ?? null;
  return { access, session, organizationId };
}

export function useNotificationInbox(session: number, organizationId: string | null) {
  return useQuery({
    queryKey: [...notificationKey(session, organizationId), 'inbox'],
    queryFn: ({ signal }) =>
      axios.get<InboxNotification[], InboxNotification[]>(endpoint, { signal }),
    enabled: organizationId !== null,
  });
}

export function useUnreadNotifications(session: number, organizationId: string | null) {
  return useQuery({
    queryKey: [...notificationKey(session, organizationId), 'unread'],
    queryFn: ({ signal }) =>
      axios.get<UnreadCount, UnreadCount>(endpoint + '/unread-count', { signal }),
    enabled: organizationId !== null,
    refetchInterval: 60_000,
  });
}

export function useMarkNotificationsRead(session: number, organizationId: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string | null) =>
      axios.post(id ? endpoint + '/' + encodeURIComponent(id) + '/read' : endpoint + '/read-all'),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: notificationKey(session, organizationId) }),
  });
}

export function useNotificationStream(session: number, organizationId: string | null) {
  const client = useQueryClient();

  useEffect(() => {
    const token = getSessionToken();
    if (!organizationId || !token) return;

    const controller = new AbortController();
    const key = notificationKey(session, organizationId);
    let retry: ReturnType<typeof setTimeout> | undefined;
    let retryDelay = 5_000;

    async function connect() {
      try {
        const response = await fetch(axios.getUri({ url: endpoint + '/stream' }), {
          headers: { Accept: 'text/event-stream', Authorization: 'Bearer ' + token },
          signal: controller.signal,
        });
        if (response.status === 401 || response.status === 403) return;
        if (!response.ok || !response.body) throw new Error('Notification stream unavailable');

        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = '';
        let eventName = '';

        try {
          while (!controller.signal.aborted) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += value;
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            for (const rawLine of lines) {
              const line = rawLine.replace(/\r$/, '');
              if (line.startsWith('event:')) eventName = line.slice(6).trim();
              if (line === '') {
                if (eventName === 'unread' || eventName === 'notification') {
                  retryDelay = 5_000;
                  void client.invalidateQueries({ queryKey: key }, { cancelRefetch: false });
                }
                eventName = '';
              }
            }
          }
        } finally {
          reader.releaseLock();
        }
      } catch {
        // The unread query keeps polling while the stream reconnects.
      }

      if (!controller.signal.aborted) {
        retry = setTimeout(() => void connect(), retryDelay);
        retryDelay = Math.min(retryDelay * 2, 60_000);
      }
    }

    void connect();
    return () => {
      controller.abort();
      clearTimeout(retry);
    };
  }, [client, session, organizationId]);
}
