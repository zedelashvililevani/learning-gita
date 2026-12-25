import * as SecureStore from 'expo-secure-store';

export const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'https://gita-back-2026.vercel.app';
export const googleClientId = '37013913969-t0oh8hvmrs0q3g53oliri9f3kjhk9ape.apps.googleusercontent.com';
const key = 'gita.session.v1';
const web = process.env.EXPO_OS === 'web';
type Session = { user: { id: string } };
let token: string | null = null;
let session: Session | null | undefined;
const listeners = new Set<() => void>();

function publish(value: Session | null) {
  session = value;
  listeners.forEach(listener => listener());
}

async function clearSession() {
  token = null;
  publish(null);
  if (web) sessionStorage.removeItem(key);
  else await SecureStore.deleteItemAsync(key);
}

export const auth = {
  get currentUser() { return session?.user; },
  snapshot: () => session,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  async restore() {
    if (session !== undefined) return;
    token = web ? sessionStorage.getItem(key) : await SecureStore.getItemAsync(key);
    if (!token) return publish(null);
    const saved = token;
    const response = await authenticatedFetch(apiUrl + '/profile', { signal: AbortSignal.timeout(15000) });
    if (token !== saved) return;
    if (!response.ok) return false;
    const { profile_id } = await response.json();
    if (!profile_id) return false;
    if (token === saved) publish({ user: { id: profile_id } });
  },
  async login(
    credentials: { provider: 'apple' | 'google'; idToken: string; nonce?: string; firstName?: string | null; lastName?: string | null },
    log?: (line: string) => void,
  ) {
    log?.(`POST ${apiUrl}/auth/session (provider=${credentials.provider}, idToken length=${credentials.idToken.length})`);
    const response = await fetch(apiUrl + '/auth/session', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials), signal: AbortSignal.timeout(20000),
    });
    log?.(`Response status: ${response.status} ${response.statusText}`);
    if (!response.ok) {
      console.log('[auth] Session request failed', response.status);
      log?.(`Response body: ${(await response.text().catch(() => '<unreadable>')).slice(0, 2000)}`);
      return false;
    }
    const data = await response.json();
    if (!data.token || !data.profile_id) {
      log?.(`Response missing token/profile_id. Keys: ${Object.keys(data).join(', ')}`);
      return false;
    }
    if (web) sessionStorage.setItem(key, data.token);
    else await SecureStore.setItemAsync(key, data.token);
    token = data.token;
    publish({ user: { id: data.profile_id } });
    return true;
  },
  async deleteProfile(profileId: string) {
    const current = token;
    if (!current || session?.user.id !== profileId) throw new Error('Sign in again to continue.');
    const response = await authenticatedFetch(apiUrl + '/profile', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileId, confirm: true }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok || (await response.json()).deleted !== true) {
      throw new Error('Could not delete your profile. Please try again.');
    }
    // Regular sign-out removes server records. Here the profile flag disables them.
    if (token === current) await clearSession();
  },
  async signOut() {
    try {
      if (token) await authenticatedFetch(apiUrl + '/auth/logout', { method: 'POST', signal: AbortSignal.timeout(8000) });
    } catch {
      console.log('[auth] Could not revoke remote session');
    } finally {
      await clearSession();
    }
  },
};

export async function authenticatedFetch(url: string, options?: RequestInit) {
  const current = token;
  if (!current || !url.startsWith(apiUrl + '/')) return new Response(null, { status: 401 });
  const headers = new Headers(options?.headers);
  headers.set('Authorization', 'Bearer ' + current);
  const response = await fetch(url, { ...options, headers });
  if (response.status === 401 && token === current) await clearSession();
  return response;
}
