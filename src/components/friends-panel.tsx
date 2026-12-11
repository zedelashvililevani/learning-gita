import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Action, Field, useWorkspaceColors, workspaceStyles as styles } from './workspace-ui';
import { Initials, profileStyles as design } from './profile-design';
import { apiUrl, authenticatedFetch } from '@/lib/auth';

type Person = {
  profile_id: string;
  name: string;
  last_name: string;
  nickname: string;
  status: 'friend' | 'received' | 'sent' | 'none';
};

export async function loadPeople(path = '/friends'): Promise<Person[]> {
  const response = await authenticatedFetch(apiUrl + path);
  if (!response.ok) throw new Error('Could not load people. Please retry.');
  return response.json();
}

export function FriendsPanel() {
  const colors = useWorkspaceColors();
  const [query, setQuery] = useState('');
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ term: string; rows?: Person[]; error?: string }>();
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const term = query.trim();
  const people = result?.term === term ? result.rows : undefined;
  const loadError = result?.term === term ? result.error : undefined;
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const path = term ? '/friends/search?q=' + encodeURIComponent(term) : '/friends';
      void loadPeople(path).then(rows => {
        if (active) setResult({ term, rows });
      }).catch(() => {
        if (active) setResult(previous => ({ term, rows: previous?.term === term ? previous.rows : undefined, error: 'Could not load people. Please retry.' }));
      });
    }, term ? 300 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [term, revision]);

  async function respond(person: Person, method: 'POST' | 'PATCH' | 'DELETE') {
    if (busy) return;
    setBusy(true);
    setActionError('');
    try {
      const response = await authenticatedFetch(apiUrl + '/friends/requests/' + person.profile_id, { method });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error || 'Could not update the request.');
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not update the request.');
    } finally {
      setBusy(false);
      setRevision(value => value + 1);
    }
  }

  const groups = term ? [['Search results', people]] as const : [
    ['Incoming requests', people?.filter(p => p.status === 'received')],
    ['My friends', people?.filter(p => p.status === 'friend')],
    ['Sent requests', people?.filter(p => p.status === 'sent')],
  ] as const;
  return <View style={{ gap: 18 }}>
    <Text accessibilityRole="header" style={[design.title, { color: colors.ink }]}>Friends</Text>
    <Field label="Find people" value={query} onChangeText={value => { setQuery(value); setActionError(''); }}
      placeholder="Name, @nickname or profile ID" maxLength={100} autoCapitalize="none" />
    {Boolean(term) && <Action kind="secondary" label="Back to my list" onPress={() => setQuery('')} />}
    {!people && !loadError && <Text style={{ color: colors.muted }}>Loading…</Text>}
    {!!loadError && <Text style={{ color: colors.ink }}>{loadError}</Text>}
    {!!actionError && <Text accessibilityLiveRegion="polite" style={{ color: colors.ink }}>{actionError}</Text>}
    {groups.map(([label, rows]) => rows && <View key={label} style={[design.section, { borderColor: colors.border }]}>
      <Text style={[design.heading, { color: colors.ink }]}>{label}{!term && " (" + rows.length + ")"}</Text>
      {!rows.length && <Text style={{ color: colors.muted }}>{term ? 'No matches. Try another name or profile ID.' : 'None yet.'}</Text>}
      {rows.map((person, index) => <View key={person.profile_id} style={[design.row, {
        flexWrap: 'wrap', minHeight: 62, paddingVertical: 6,
        borderBottomWidth: index < rows.length - 1 ? 1 : 0, borderColor: colors.border,
      }]}>
        <Initials name={[person.name, person.last_name].filter(Boolean).join(' ') || person.nickname} tone={index + (person.status === 'friend' ? 1 : person.status === 'sent' ? 3 : 0)} />
        <View style={{ flex: 1, minWidth: 105 }}>
          <Text style={[design.heading, { color: colors.ink, fontSize: 18 }]}>
            {[person.name, person.last_name].filter(Boolean).join(' ') || person.nickname || 'Member'}
          </Text>
          <Text selectable style={[design.body, { color: colors.muted }]}>
            {person.nickname ? '@' + person.nickname : person.profile_id}
          </Text>
        </View>
        {person.status === 'none' && <Action label="Add friend" disabled={busy} onPress={() => respond(person, 'POST')} />}
        {person.status === 'received' && <View style={styles.actions}>
          <Action label="Accept" disabled={busy} onPress={() => respond(person, 'PATCH')} />
          <Action kind="secondary" label="Decline" disabled={busy} onPress={() => respond(person, 'DELETE')} />
        </View>}
        {(person.status === 'sent' || (term && person.status === 'friend')) && <Text style={{ color: colors.muted, backgroundColor: colors.tint, borderRadius: 10, padding: 7 }}>
          {person.status === 'sent' ? 'Pending' : 'Already friends'}
        </Text>}
      </View>)}
    </View>)}
    <Action kind="secondary" label={loadError ? 'Retry' : 'Refresh'} disabled={busy} onPress={() => setRevision(value => value + 1)} />
  </View>;
}
