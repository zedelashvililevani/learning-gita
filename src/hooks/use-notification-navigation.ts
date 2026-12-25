import { notificationEntryId } from '@/lib/notification-entry';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { router, useRootNavigationState } from 'expo-router';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { NotificationResponse } from 'expo-notifications';
import { apiUrl, authenticatedFetch } from '@/lib/auth';

const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

export function useNotificationNavigation(accountId?: string) {
  const navigationKey = useRootNavigationState()?.key;
  useEffect(() => {
    if (!accountId || !navigationKey || Platform.OS === 'web' ||
        Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return;
    let active = true;
    let subscription: { remove(): void } | undefined;
    let latestTap = '';
    async function listen() {
      const notifications = await import('expo-notifications');
      if (!active) return;
      async function open(response: NotificationResponse | null) {
        if (!response || response.actionIdentifier !== notifications.DEFAULT_ACTION_IDENTIFIER) return;
        const request = response.notification.request;
        if (latestTap === request.identifier) return;
        latestTap = request.identifier;
        const data = request.content.data;
        if (data?.type !== 'friend_request' && data?.type !== 'friend_entry') return;
        if (data.recipientId && data.recipientId !== accountId) return;
        let senderId = data.senderId;
        const isEntry = data.type === 'friend_entry';
        let entryId = notificationEntryId(data);
        try {
          // Earlier builds sent only the notification ID.
          if ((isEntry ? !entryId : !senderId) && typeof data.notificationId === 'string') {
            const result = await authenticatedFetch(apiUrl + '/notifications');
            if (!result.ok) throw new Error('Inbox unavailable');
            const inbox: Record<string, unknown>[] = await result.json();
            const notice = inbox.find(item => item.id === data.notificationId);
            senderId = notice?.sender;
            if (notice) entryId = notificationEntryId(notice);
          }
          if (!active || latestTap !== request.identifier) return;
          if (isEntry && entryId) {
            router.navigate({ pathname: '/', params: { entryId } });
          } else if (!isEntry && typeof senderId === 'string' && uuid.test(senderId)) {
            router.navigate({ pathname: '/users/[id]', params: { id: senderId } });
          } else {
            router.navigate('/notifications');
          }
        } catch {
          if (active && latestTap === request.identifier) router.navigate('/notifications');
        }
        if (active && notifications.getLastNotificationResponse()?.notification.request.identifier === request.identifier) {
          notifications.clearLastNotificationResponse();
        }
      }
      subscription = notifications.addNotificationResponseReceivedListener(response => { void open(response); });
      await open(notifications.getLastNotificationResponse());
    }
    void listen().catch(error => console.warn('Notification navigation failed:', error));
    return () => { active = false; subscription?.remove(); };
  }, [accountId, navigationKey]);
}
