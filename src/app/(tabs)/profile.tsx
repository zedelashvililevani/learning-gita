import { unregisterPushDevice } from '@/lib/register-push';
import { loadPeople } from '@/components/friends-panel';
import { router, useFocusEffect } from 'expo-router';
import { ProfileOverview } from "@/components/profile-overview";
import { Initials, profileStyles as design } from '@/components/profile-design';
import { useCallback, useEffect, useState } from 'react';
import { Clipboard, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Action, Field, useWorkspaceColors, workspaceStyles as styles } from '@/components/workspace-ui';
import { useGlossary } from "@/hooks/use-glossary";
import { apiUrl, authenticatedFetch, auth } from '@/lib/auth';

type Profile = { profile_id: string; email: string; name: string; last_name: string; nickname: string; idea: string };
const fields = [['nickname', 'Nickname'], ['name', 'Name'], ['last_name', 'Last name'], ['idea', 'Idea description']] as const;

export default function ProfileScreen() {
  const { retry: refreshGlossary } = useGlossary();
  const colors = useWorkspaceColors();
  const [profile, setProfile] = useState<Profile>();
  const [friends, setFriends] = useState<Awaited<ReturnType<typeof loadPeople>>>([]);
  useFocusEffect(useCallback(() => {
    let active = true;
    void loadPeople().then(people => {
      if (active) setFriends(people.filter(person => person.status === 'friend'));
    }).catch(() => {});
    return () => { active = false; };
  }, []));
  const [draft, setDraft] = useState<Profile>();
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState<'closed' | 'open' | 'confirm'>('closed');
  const [deletionError, setDeletionError] = useState('');

  async function deleteProfile() {
    if (busy || !profile || menu !== 'confirm') return;
    setBusy(true);
    setDeletionError('');
    try {
      await auth.deleteProfile(profile.profile_id);
    } catch {
      setDeletionError('Could not confirm deletion. Check your connection and try again.');
      setBusy(false);
    }
  }
  useEffect(() => {
    let active = true;
    async function load() {
      const r = await authenticatedFetch(apiUrl + '/profile');
      if (!r.ok) throw new Error();
      const data: Profile = await r.json();
      if (active) setProfile(data);
    }
    void load().catch(() => { if (active) setMessage('Could not load your profile.'); });
    return () => { active = false; };
  }, [attempt]);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try { await action(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Please try again.'); }
    finally { setBusy(false); }
  }

  async function save() {
    if (!draft) return;
    const { name, last_name, idea, nickname } = draft;
    const r = await authenticatedFetch(apiUrl + '/profile', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, last_name, idea, nickname }),
    });
    if (!r.ok) {
      const body = await r.json().catch(() => null);
      throw new Error(body?.error ?? 'Could not save your profile.');
    }
    setProfile(await r.json());
    setDraft(undefined);
    void refreshGlossary();
  }

  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={design.row}>
        <Text accessibilityRole="header" style={[design.title, { color: colors.ink, flex: 1 }]}>Profile</Text>
        {profile && !draft && <Pressable accessibilityRole="button" accessibilityLabel="Profile actions"
          accessibilityState={{ expanded: menu !== 'closed', disabled: busy }} disabled={busy}
          onPress={() => { setMenu(menu === 'closed' ? 'open' : 'closed'); setDeletionError(''); }}
          style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 22, color: colors.accent }}>•••</Text>
        </Pressable>}
      </View>
      {menu === 'open' && <Action label="Delete account" kind="danger" onPress={() => setMenu('confirm')} />}
      {menu === 'confirm' && <View style={[styles.card, { borderColor: colors.border }]}>
        <Text accessibilityRole="header" style={[styles.section, { color: colors.ink }]}>Are you sure you want to delete your account?</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          Your profile and entries will be hidden. Your data will stay in the database, but you’ll lose access to this profile on all devices. Signing in again creates a new, empty profile.
        </Text>
        {!!deletionError && <Text accessibilityRole="alert" style={{ color: colors.danger }}>{deletionError}</Text>}
        <View style={styles.actions}>
          <Action label="Cancel" kind="secondary" disabled={busy} onPress={() => { setMenu('closed'); setDeletionError(''); }} />
          <Action label={busy ? 'Deleting…' : 'Yes, delete account'} kind="danger" disabled={busy} onPress={deleteProfile} />
        </View>
      </View>}
      {menu !== 'confirm' && <>
      {profile ? <>
        <ProfileOverview profile={profile} ideaLabel="My idea"
          identityAction={!draft && <Action label="Edit profile" disabled={busy} onPress={() => { setMenu('closed'); setDraft(profile); }} />}
          ideaEditor={draft ? <View style={[design.section, { borderColor: colors.border }]}>
          {fields.map(([key, label]) => <Field key={key} label={label} value={draft[key] ?? ''}
            autoCapitalize={key === 'nickname' ? 'none' : undefined} multiline={key === 'idea'}
            onChangeText={value => setDraft({ ...draft, [key]: value })} editable={!busy} />)}
          <View style={styles.actions}>
            <Action label="Save profile" disabled={busy} onPress={() => run(save)} />
            <Action label="Cancel" kind="secondary" disabled={busy} onPress={() => setDraft(undefined)} />
          </View>
        </View> : undefined}
          idAction={<Action label="Copy" accessibilityLabel="Copy profile ID" kind="secondary" disabled={busy} onPress={() => run(async () => {
            Clipboard.setString(profile.profile_id);
            setMessage('Profile ID copied.');
          })} />}
        />
      </> : message ? <Action label="Retry" onPress={() => { setMessage(''); setAttempt(value => value + 1); }} /> :
        <Text style={{ color: colors.muted }}>Loading profile…</Text>}
      <Pressable accessibilityRole="button" onPress={() => router.push('/friends')}
        style={[design.section, design.row, { borderColor: colors.border, justifyContent: 'space-between', minHeight: 48 }]}>
        <Text style={[design.heading, { color: colors.ink }]}>Friends</Text>
        <View style={[design.row, { gap: 5 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {friends.slice(0, 3).map((person, index) =>
            <Initials key={person.profile_id} name={[person.name, person.last_name].filter(Boolean).join(' ') || person.nickname} size={30} tone={index} />
          )}
          {friends.length > 3 && <Text style={[design.body, { color: colors.accent }]}>+{friends.length - 3}</Text>}
          <Text style={[design.heading, { color: colors.accent, marginLeft: 8 }]}>›</Text>
        </View>
      </Pressable>
      <View style={[design.section, { borderColor: colors.border }]}>
        {!!message && <Text accessibilityLiveRegion="polite" style={{ color: colors.ink }}>{message}</Text>}
        <Action label="Sign out" kind="secondary" disabled={busy} onPress={() => run(async () => {
          await unregisterPushDevice().catch(() => console.log("[auth] Push removal failed"));
          await auth.signOut();
        })} />
      </View>
      </>}
    </ScrollView>
  </SafeAreaView>;
}
