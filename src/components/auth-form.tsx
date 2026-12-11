import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Action, Field, useWorkspaceColors, workspaceStyles as styles } from '@/components/workspace-ui';
import { apiUrl, supabase } from '@/lib/auth';

export function AuthForm({ register = false }: { register?: boolean }) {
  const colors = useWorkspaceColors();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (busy) return;
    if (!email.trim() || !password) return setMessage('Enter your email address and password.');
    if (register && password !== confirmation) return setMessage('Passwords must match.');
    setBusy(true);
    setMessage('');
    try {
      const credentials = { email: email.trim(), password };
      if (register) {
        const response = await fetch(apiUrl + '/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credentials),
        });
        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(body?.error ?? 'Could not create your account.');
        }
      }
      const { error } = await supabase.auth.signInWithPassword(credentials);
      if (error) throw new Error(register ? 'Account created. Use Sign in to continue.' : error.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not reach the sign-in service.');
    } finally {
      setBusy(false);
    }
  }
  return <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label="Password" value={password} onChangeText={setPassword} autoCapitalize="none" secureTextEntry autoComplete={register ? 'new-password' : 'current-password'} />
      {register && <Field label="Confirm password" value={confirmation} onChangeText={setConfirmation} autoCapitalize="none" secureTextEntry autoComplete="new-password" />}
      {!!message && <Text accessibilityLiveRegion="polite" style={{ color: colors.ink }}>{message}</Text>}
      <Action label={busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} onPress={submit} disabled={busy} />
      <Action kind="secondary" disabled={busy} label={register ? 'Back to sign in' : 'Create an account'} onPress={() => register ? router.replace('./sign-in') : router.push('./register')} />
    </View>
  </ScrollView>;
}
