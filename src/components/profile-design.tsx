import { Platform, StyleSheet, Text, View } from 'react-native';
import { useWorkspaceColors } from './workspace-ui';

export const serif = Platform.select({ ios: 'Georgia', default: 'serif' });

export const profileStyles = StyleSheet.create({
  title: { fontFamily: serif, fontSize: 38, fontWeight: '700' },
  heading: { fontFamily: serif, fontSize: 21, fontWeight: '700' },
  body: { fontFamily: serif, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  section: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14, gap: 10 },
});

export function Initials({ name, size = 46, book = false, tone = 0 }: {
  name: string; size?: number; book?: boolean; tone?: number;
}) {
  const colors = useWorkspaceColors();
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();
  const palettes = ['#E8D9FA', '#D9EBD5', '#F9E7C6', '#DCE6FC'];
  return <View accessible={false} style={{
    width: size, height: size, borderRadius: book ? 14 : size / 2,
    backgroundColor: book ? colors.tint : palettes[tone % palettes.length],
    borderWidth: book ? 2 : 0, borderBottomWidth: book ? 5 : 0, borderColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
  }}>
    <Text style={[profileStyles.heading, { color: book ? colors.accent : '#39234B', fontSize: size * 0.37 }]}>{initials || '?'}</Text>
  </View>;
}
