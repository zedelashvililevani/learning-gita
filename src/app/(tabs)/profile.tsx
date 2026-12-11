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
import { apiUrl, authenticatedFetch, supabase } from '@/lib/auth';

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
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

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

  function closePasswordForm() {
    setPassword('');
    setConfirmation('');
    setChangingPassword(false);
  }
  async function changePassword() {
    if (!password || password !== confirmation) throw new Error('Enter matching passwords.');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    closePasswordForm();
    setMessage('Password updated.');
  }
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Text accessibilityRole="header" style={[design.title, { color: colors.ink }]}>Profile</Text>
      {profile ? <>
        <ProfileOverview profile={profile} ideaLabel="My idea"
          identityAction={!draft && <Action label="Edit profile" disabled={busy} onPress={() => setDraft(profile)} />}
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
        {changingPassword ? <>
          <Field label="New password" autoComplete="new-password" autoCapitalize="none" secureTextEntry value={password} onChangeText={setPassword} />
          <Field label="Confirm new password" autoComplete="new-password" autoCapitalize="none" secureTextEntry value={confirmation} onChangeText={setConfirmation} />
          <Action label="Save password" disabled={busy} onPress={() => run(changePassword)} />
          <Action label="Cancel password change" kind="secondary" disabled={busy} onPress={closePasswordForm} />
        </> : <Action label="Change password" kind="secondary" disabled={busy} onPress={() => setChangingPassword(true)} />}
        {!!message && <Text accessibilityLiveRegion="polite" style={{ color: colors.ink }}>{message}</Text>}
        <Action label="Sign out" kind="secondary" disabled={busy} onPress={() => run(async () => {
          await unregisterPushDevice();
          const { error } = await supabase.auth.signOut({ scope: 'local' });
          if (error) throw error;
        })} />
      </View>
    </ScrollView>
  </SafeAreaView>;
}
