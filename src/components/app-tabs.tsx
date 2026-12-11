import { NativeTabs } from 'expo-router/native-tabs';

import { useWorkspaceColors } from '@/components/workspace-ui';

export default function AppTabs() {
  const colors = useWorkspaceColors();
  const contentStyle = { backgroundColor: colors.background };

  return (
    <NativeTabs backgroundColor="#24182F" tintColor="#D5ACFF" labelStyle={{ color: "#D0C4DB" }}>
      <NativeTabs.Trigger name="index" contentStyle={contentStyle}>
        <NativeTabs.Trigger.Label>Glossary</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} md="menu_book" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile" contentStyle={contentStyle}>
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} md="account_circle" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
