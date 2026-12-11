import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Initials, profileStyles as design } from './profile-design';
import { useWorkspaceColors } from './workspace-ui';

type ProfileIdentity = {
  profile_id: string;
  name: string;
  last_name: string;
  nickname: string;
  idea: string;
  email?: string;
};

export function ProfileOverview({ profile, identityAction, ideaEditor, idAction, ideaLabel = 'Idea' }: {
  profile: ProfileIdentity;
  identityAction?: ReactNode;
  ideaEditor?: ReactNode;
  idAction?: ReactNode;
  ideaLabel?: string;
}) {
  const colors = useWorkspaceColors();
  const name = [profile.name, profile.last_name].filter(Boolean).join(' ') || profile.nickname || 'Member';
  return <>
    <View style={[design.row, { alignItems: 'flex-start', marginVertical: 8 }]}>
      <Initials name={name} size={88} book />
      <View style={{ flex: 1, gap: 5 }}>
        <Text style={[design.heading, { color: colors.ink }]}>{name}</Text>
        {!!profile.nickname && <Text style={[design.body, { color: colors.accent }]}>@{profile.nickname}</Text>}
        {!!profile.email && <Text selectable style={[design.body, { color: colors.muted }]}>{profile.email}</Text>}
        {identityAction}
      </View>
    </View>
    {ideaEditor ?? <View style={{ backgroundColor: colors.tint, borderRadius: 12, padding: 14, gap: 5 }}>
      <Text style={[design.heading, { color: colors.ink }]}>{ideaLabel}</Text>
      <Text selectable style={[design.body, { color: colors.ink }]}>{profile.idea || 'No idea added yet.'}</Text>
    </View>}
    <View style={design.row}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[design.heading, { color: colors.ink }]}>Profile ID</Text>
        <Text selectable style={[design.body, { color: colors.muted }]}>{profile.profile_id}</Text>
      </View>
      {idAction}
    </View>
  </>;
}
