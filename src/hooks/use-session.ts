import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { supabase } from '@/lib/auth';

export function useSession() {
  const [session, setSession] = useState<Session | null>();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    if (process.env.EXPO_OS === 'web') return () => data.subscription.unsubscribe();
    function sync(state: string) {
      if (state === 'active') void supabase.auth.startAutoRefresh();
      else void supabase.auth.stopAutoRefresh();
    }
    sync(AppState.currentState ?? 'background');
    const listener = AppState.addEventListener('change', sync);
    return () => {
      listener.remove();
      data.subscription.unsubscribe();
      void supabase.auth.stopAutoRefresh();
    };
  }, []);
  return session;
}
