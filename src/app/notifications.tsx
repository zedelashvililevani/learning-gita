import { notificationEntryId } from '@/lib/notification-entry';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Action, useWorkspaceColors, workspaceStyles as styles } from '@/components/workspace-ui';
import { apiUrl, authenticatedFetch } from '@/lib/auth';

type Notice = {
  id: string; kind: string; sender: string; sender_label: string; body: string; created_at: string;
  request_status: 'pending' | 'accepted' | 'closed' | null;
};

export default function Notifications() {
  const colors = useWorkspaceColors();
  const [rows, setRows] = useState<Notice[]>();
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  useFocusEffect(useCallback(() => {
    setRefresh(0);
    return () => {
      setRefresh(null);
      setRows(undefined);
      setLoading(true);
    };
  }, []));

  useEffect(() => {
    if (refresh === null) return;
    let active = true;
    async function load() {
      const response = await authenticatedFetch(apiUrl + '/notifications');
      if (!response.ok) throw new Error();
      const items: Notice[] = await response.json();
      if (active) setRows(items);
    }
    void load().catch(() => { if (active) setError('Could not load notifications.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  function reload() {
    setError('');
    setLoading(true);
    setRefresh(value => value === null ? null : value + 1);
  }

  async function respond(item: Notice, accept: boolean) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await authenticatedFetch(apiUrl + '/friends/requests/' + item.sender + '?notificationId=' + item.id,
        { method: accept ? 'PATCH' : 'DELETE' });
      if (!response.ok && response.status !== 404) throw new Error();
      reload();
    } catch {
      setError('Could not update this request. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return <FlatList contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}
    data={rows ?? []} keyExtractor={item => item.id} refreshing={loading && !!rows} onRefresh={reload}
    ListHeaderComponent={error ? <View><Text style={{ color: colors.danger }}>{error}</Text><Action label="Retry" onPress={reload} /></View> : undefined}
    ListEmptyComponent={error ? undefined : <Text style={{ color: colors.muted }}>{loading ? 'Loading notifications…' : 'No notifications yet.'}</Text>}
    renderItem={({ item }) => <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center' }}
        onPress={() => router.push({ pathname: '/users/[id]', params: { id: item.sender } })}>
        <Text style={[styles.section, { color: colors.accent }]}>{item.sender_label}</Text>
      </Pressable>
      <Pressable accessibilityRole="link"
        accessibilityLabel={item.kind === 'friend_entry' ? 'Open entry: ' + item.body : 'Open sender profile: ' + item.sender_label}
        style={{ minHeight: 44, justifyContent: 'center', gap: 6 }}
        onPress={() => {
          if (item.kind === 'friend_entry') {
            const entryId = notificationEntryId(item);
            if (entryId) router.navigate({ pathname: '/', params: { entryId } });
            else setError('This notification has no entry link.');
          } else {
            router.push({ pathname: '/users/[id]', params: { id: item.sender } });
          }
        }}>
        <Text style={[styles.body, { color: colors.ink }]}>{item.body}</Text>
        <Text style={{ color: colors.muted }}>{new Date(item.created_at).toLocaleString()}</Text>
      </Pressable>
      {item.kind === 'friend_request' && (item.request_status === 'pending' ? <View style={styles.actions}>
        <Action label="Accept" disabled={busy || loading} onPress={() => respond(item, true)} />
        <Action label="Decline" kind="secondary" disabled={busy || loading} onPress={() => respond(item, false)} />
      </View> : <Text style={{ color: colors.muted }}>{item.request_status === 'accepted' ? 'Accepted' : 'Closed'}</Text>)}
    </View>} />;
}
