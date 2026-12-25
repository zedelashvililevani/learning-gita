import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Field, useWorkspaceColors } from '@/components/workspace-ui';
import { suggestTags } from '@/hooks/use-glossary';

export function parseTags(text: string) {
  return [...new Set(text.split(',').map(tag => tag.trim().toLowerCase()).filter(Boolean))];
}

export function TagField({ value, onChange, saving }: {
  value: string;
  onChange: (value: string) => void;
  saving: boolean;
}) {
  const colors = useWorkspaceColors();

  const [result, setResult] = useState<{ prefix: string; tags?: string[] }>();
  const start = value.lastIndexOf(',') + 1;
  const selected = parseTags(value.slice(0, start));
  const prefix = value.slice(start).trim().toLowerCase();
  const matches = result?.prefix === prefix ? result.tags ?? [] : [];
  const failed = result?.prefix === prefix && !result.tags;

  useEffect(() => {
    if (!prefix) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      suggestTags(prefix, controller.signal).then(tags => {
        if (!controller.signal.aborted) setResult({ prefix, tags });
      }).catch(() => {
        if (!controller.signal.aborted) setResult({ prefix });
      });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [prefix]);

  return (
    <View style={{ gap: 8 }}>
      <Field label="Tags" placeholder="Separate tags with commas" autoCapitalize="none"
        editable={!saving} value={value} onChangeText={onChange} />
      {failed && <Text style={{ color: colors.muted }}>Suggestions unavailable. You can still enter tags.</Text>}
      {!!matches.length && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {matches.filter(tag => !selected.includes(tag)).map(tag => (
          <Pressable key={tag} accessibilityRole="button" disabled={saving}
            onPress={() => onChange([...selected, tag, ''].join(', '))}
            style={{ backgroundColor: colors.tint, padding: 12, borderRadius: 16, maxWidth: '100%' }}>
            <Text style={{ color: colors.accent }}>＋ {tag}</Text>
          </Pressable>
        ))}
      </View>}
    </View>
  );
}
