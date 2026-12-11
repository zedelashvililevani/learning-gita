import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const nativeStorage = {
  getItem: SecureStore.getItemAsync,
  setItem: SecureStore.setItemAsync,
  removeItem: SecureStore.deleteItemAsync,
};

export const supabase = createClient(
  'https://lynaosxenxdafulelkts.supabase.co',
  'sb_publishable_HMcnAq10UZQ7CQ-pA5VZqQ_4gMjXs0w',
  { auth: {
    storage: process.env.EXPO_OS === 'web' ? undefined : nativeStorage,
    detectSessionInUrl: false,
  } },
);

export const apiUrl = 'https://gita-back-2026.vercel.app';

export async function authenticatedFetch(url: string, options?: RequestInit) {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) throw new Error('Please sign in again.');
  const headers = new Headers(options?.headers);
  headers.set('Authorization', 'Bearer ' + data.session.access_token);
  return fetch(url, { ...options, headers });
}
