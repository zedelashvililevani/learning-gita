import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Text, View } from 'react-native';

import { TagField, parseTags } from '@/components/tag-field';
import { EntryFields } from '@/components/entry-fields';
import { Action, useWorkspaceColors, workspaceStyles as styles } from '@/components/workspace-ui';
import { getEntry, useGlossary, type Entry, type EntryDetails } from '@/hooks/use-glossary';

const emptyDraft: EntryDetails = { tags: [], abbr: '', shortDesc: '', fullDesc: '' };

function returnToGlossary() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function EntryScreen() {
  const colors = useWorkspaceColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { saving, save, profileId } = useGlossary();
  const editing = id !== undefined;
  const [entry, setEntry] = useState<Entry>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (id === undefined) return;
    let active = true;
    getEntry(id).then(value => { if (active && value.profileId === profileId) setEntry(value); else if (active) setLoadFailed(true); })
      .catch(() => { if (active) setLoadFailed(true); });
    return () => { active = false; };
  }, [id, attempt, profileId]);

  return (
    <KeyboardAvoidingView behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <Stack.Screen options={{ title: editing ? 'Edit entry' : 'New entry' }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {!editing || (entry && entry.id === id) ? (
            <EntryForm key={entry?.id ?? 'new'} entry={editing ? entry : undefined} saving={saving} save={save} />
          ) : (
            <>
              <Text accessibilityLiveRegion="polite" style={{ color: loadFailed ? colors.danger : colors.muted }}>
                {loadFailed ? 'Could not load entries.' : 'Loading entries…'}
              </Text>
              <View style={styles.actions}>
                {loadFailed && <Action label="Retry" onPress={() => { setLoadFailed(false); setAttempt(value => value + 1); }} />}
                <Action label="Cancel" kind="secondary" onPress={returnToGlossary} />
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function EntryForm({ entry, saving, save }: {
  entry?: Entry;
  saving: boolean;
  save: (details: EntryDetails, original?: Entry) => Promise<boolean>;
}) {
  const colors = useWorkspaceColors();
  const navigation = useNavigation();
  const [draft, setDraft] = useState<EntryDetails>(entry ?? emptyDraft);
  const [tagText, setTagText] = useState(draft.tags.length ? draft.tags.join(', ') + ', ' : '');
  const [error, setError] = useState('');

  async function saveEntry() {
    const abbr = draft.abbr.trim();
    const shortDesc = draft.shortDesc.trim();
    const fullDesc = draft.fullDesc.trim();

    if (!abbr || !shortDesc || !fullDesc) {
      setError('Enter an abbreviation and both descriptions.');
      return;
    }

    try {
      if (await save({ tags: parseTags(tagText), abbr, shortDesc, fullDesc }, entry) && navigation.isFocused()) {
        returnToGlossary();
      }
    } catch {
      setError('Could not save this entry. Try again.');
    }
  }

  return (
    <>
      <EntryFields draft={draft} onChange={setDraft} saving={saving} />
      <TagField value={tagText} onChange={setTagText} saving={saving} />
      {!!error && <Text accessibilityLiveRegion="polite" style={{ color: colors.danger }}>{error}</Text>}
      <View style={styles.actions}>
        <Action label={saving ? 'Saving…' : 'Save entry'} disabled={saving} onPress={saveEntry} />
        <Action label="Cancel" kind="secondary" disabled={saving} onPress={returnToGlossary} />
      </View>
    </>
  );
}
