import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Text, View } from 'react-native';

import { EntryFields } from '@/components/entry-fields';
import { Action, useWorkspaceColors, workspaceStyles as styles } from '@/components/workspace-ui';
import { useGlossary, type Entry, type EntryDetails } from '@/hooks/use-glossary';

const emptyDraft: EntryDetails = { abbr: '', shortDesc: '', fullDesc: '' };

function returnToGlossary() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function EntryScreen() {
  const colors = useWorkspaceColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { value: entries, loadFailed, retry, saving, save } = useGlossary();
  const editing = id !== undefined;
  const entry = entries?.find((item) => String(item.id) === id);
  const missing = !!entries && editing && !entry;

  return (
    <KeyboardAvoidingView behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <Stack.Screen options={{ title: editing ? 'Edit entry' : 'New entry' }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {entries && !missing ? (
            <EntryForm key={entry?.id ?? 'new'} entry={entry} entries={entries} saving={saving} save={save} />
          ) : (
            <>
              <Text accessibilityLiveRegion="polite" style={{ color: loadFailed || missing ? colors.danger : colors.muted }}>
                {missing ? 'This entry could not be found.' : loadFailed ? 'Could not load entries.' : 'Loading entries…'}
              </Text>
              <View style={styles.actions}>
                {loadFailed && <Action label="Retry" onPress={retry} />}
                <Action label="Cancel" kind="secondary" onPress={returnToGlossary} />
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function EntryForm({ entry, entries, saving, save }: {
  entry?: Entry;
  entries: Entry[];
  saving: boolean;
  save: (entries: Entry[]) => Promise<boolean>;
}) {
  const colors = useWorkspaceColors();
  const navigation = useNavigation();
  const [draft, setDraft] = useState<EntryDetails>(entry ?? emptyDraft);
  const [error, setError] = useState('');

  async function saveEntry() {
    const abbr = draft.abbr.trim();
    const shortDesc = draft.shortDesc.trim();
    const fullDesc = draft.fullDesc.trim();

    if (!abbr || !shortDesc || !fullDesc) {
      setError('Enter an abbreviation and both descriptions.');
      return;
    }

    const id = entry?.id ?? entries.reduce((highest, item) => Math.max(highest, item.id), 0) + 1;
    const savedEntry = { id, abbr, shortDesc, fullDesc };
    const updatedEntries = entry
      ? entries.map((item) => item.id === id ? savedEntry : item)
      : [savedEntry, ...entries];

    try {
      if (await save(updatedEntries) && navigation.isFocused()) {
        returnToGlossary();
      }
    } catch {
      setError('Could not save this entry. Try again.');
    }
  }

  return (
    <>
      <EntryFields draft={draft} onChange={setDraft} saving={saving} />
      {!!error && <Text accessibilityLiveRegion="polite" style={{ color: colors.danger }}>{error}</Text>}
      <View style={styles.actions}>
        <Action label={saving ? 'Saving…' : 'Save entry'} disabled={saving} onPress={saveEntry} />
        <Action label="Cancel" kind="secondary" disabled={saving} onPress={returnToGlossary} />
      </View>
    </>
  );
}
