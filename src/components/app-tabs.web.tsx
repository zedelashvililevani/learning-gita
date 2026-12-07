import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';

import { useWorkspaceColors } from '@/components/workspace-ui';

export default function AppTabs() {
  const colors = useWorkspaceColors();

  return (
    <Tabs screenOptions={{
      headerShown: false,
      sceneStyle: { backgroundColor: colors.background },
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      tabBarActiveTintColor: colors.accent,
      tabBarInactiveTintColor: colors.muted,
    }}>
      <Tabs.Screen name="index" options={{
        title: 'Main',
        tabBarIcon: ({ color }) => (
          <SymbolView name={{ ios: 'square.grid.2x2', android: 'grid_view', web: 'grid_view' }} tintColor={color} size={22} />
        ),
      }} />
      <Tabs.Screen name="profile" options={{
        title: 'Profile',
        tabBarIcon: ({ color }) => (
          <SymbolView name={{ ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' }} tintColor={color} size={22} />
        ),
      }} />
    </Tabs>
  );
}
