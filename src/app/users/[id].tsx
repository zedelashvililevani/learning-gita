import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { Action, useWorkspaceColors, workspaceStyles as styles } from '@/components/workspace-ui';
import { ProfileOverview } from '@/components/profile-overview';
import { profileStyles } from '@/components/profile-design';
import { apiUrl, authenticatedFetch } from '@/lib/auth';

type Sender = { profile_id: string; nickname: string; name: string; last_name: string; idea: string };

export default function SenderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SenderProfile key={id} id={id} />;
}

function SenderProfile({ id }: { id: string }) {
  const colors = useWorkspaceColors();
  const [profile, setProfile] = useState<Sender>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      const response = await authenticatedFetch(apiUrl + '/notifications/senders/' + encodeURIComponent(id));
      if (!response.ok) throw new Error(response.status === 404 ? 'Sender profile unavailable.' : 'Could not load this profile.');
      const sender: Sender = await response.json();
      if (active) setProfile(sender);
    }
    void load().catch(e => { if (active) setError(e instanceof Error ? e.message : 'Could not load this profile.'); });
    return () => { active = false; };
  }, [id, attempt]);
  return <ScrollView style={{ backgroundColor: colors.surface }} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={[profileStyles.title, { color: colors.ink }]}>Profile</Text>
    {profile ? <ProfileOverview profile={profile} /> :
      <Text style={{ color: colors.muted }}>{error || 'Loading profile…'}</Text>}
    {!!error && <Action label="Retry" onPress={() => { setError(''); setAttempt(n => n + 1); }} />}
  </ScrollView>;
}
