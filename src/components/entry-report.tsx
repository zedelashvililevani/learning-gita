import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { apiUrl, authenticatedFetch } from '@/lib/auth';
import { Action, Field, useWorkspaceColors, workspaceStyles } from './workspace-ui';

const reasons = [
  ['spam', 'Spam or advertising'],
  ['harassment', 'Harassment or hate'],
  ['harmful', 'Harmful or inappropriate content'],
  ['incorrect', 'Incorrect information'],
  ['other', 'Other'],
] as const;

export function EntryReport({ id }: { id: string }) {
  const colors = useWorkspaceColors();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');

  async function submit() {
    if (!reason || busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await authenticatedFetch(apiUrl + '/glossary/' + encodeURIComponent(id) + '/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason, details: details.trim() }),
      });
      if (!response.ok) throw new Error();
      const { created } = await response.json();
      if (typeof created !== 'boolean') throw new Error();
      setResult(created ? 'Report submitted. Thank you.' : 'You already reported this entry.');
    } catch {
      setError('Could not submit your report. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (result) return <Text accessibilityLiveRegion="polite" style={{ color: colors.ink }}>{result}</Text>;
  if (!open) return <Action label="Report entry" kind="danger" onPress={() => setOpen(true)} />;
  return <View style={{ gap: 10 }}>
    <Text accessibilityRole="header" style={[workspaceStyles.section, { color: colors.ink }]}>Why are you reporting this entry?</Text>
    {reasons.map(([key, label]) => (
      <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: reason === key }}
        disabled={busy} onPress={() => setReason(key)}
        style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12,
          borderWidth: 1, borderColor: reason === key ? colors.accent : colors.border }}>
        <Text style={{ color: reason === key ? colors.accent : colors.ink }}>{reason === key ? '✓  ' : ''}{label}</Text>
      </Pressable>
    ))}
    <Field multiline label="Details (optional)" value={details} editable={!busy} maxLength={1000} onChangeText={setDetails} />
    {!!error && <Text accessibilityRole="alert" style={{ color: colors.danger }}>{error}</Text>}
    <View style={workspaceStyles.actions}>
      <Action label={busy ? 'Submitting…' : 'Submit report'} disabled={!reason || busy} onPress={submit} />
      <Action label="Cancel" kind="secondary" disabled={busy} onPress={() => {
        setOpen(false);
        setDetails('');
        setReason('');
        setError('');
      }} />
    </View>
  </View>;
}
