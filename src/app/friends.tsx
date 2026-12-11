import { ScrollView } from 'react-native';
import { FriendsPanel } from '@/components/friends-panel';
import { useWorkspaceColors, workspaceStyles } from '@/components/workspace-ui';

export default function FriendsScreen() {
  const colors = useWorkspaceColors();
  return <ScrollView style={{ backgroundColor: colors.surface }} contentContainerStyle={workspaceStyles.content}
    contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
    <FriendsPanel />
  </ScrollView>;
}
