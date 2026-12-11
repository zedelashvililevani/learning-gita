import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { apiUrl, authenticatedFetch } from '@/lib/auth';

export type EntryDetails = {
  abbr: string;
  shortDesc: string;
  fullDesc: string;
};

export type Entry = EntryDetails & { id: string; profileId: string | null; authorNickname?: string | null };

const url = apiUrl + '/glossary';
type ApiEntry = { id: string; abbr: string; short: string; full: string; profile_id: string | null; author_nickname?: string | null };
function decode({ id, abbr, short, full, profile_id, author_nickname }: ApiEntry): Entry {
  return { id, profileId: profile_id, authorNickname: author_nickname, abbr, shortDesc: short, fullDesc: full };
}

async function request(id?: string, options?: RequestInit, mine = false) {
  const requestUrl = id === undefined ? url + (mine ? '?scope=mine' : '') : url + '/' + encodeURIComponent(id);
  if (__DEV__) {
    console.log('[Glossary request]', options?.method ?? 'GET', requestUrl, options?.body ?? '');
  }
  const response = await authenticatedFetch(requestUrl, options);
  if (__DEV__) {
    let body = '(empty body)';
    try {
      if (response.status !== 204) body = (await response.clone().text()) || body;
    } catch {
      body = '(body unavailable)';
    }
    console.log('[Glossary response]', options?.method ?? 'GET', requestUrl, response.status, body);
  }
  if (!response.ok) throw new Error('Glossary request failed (' + response.status + ')');
  return response;
}

export async function getEntry(id: string) {
  return decode(await (await request(id)).json());
}

function useRemoteGlossary(profileId?: string) {
  const [mine, setMine] = useState(false);
  const [value, setValue] = useState<Entry[]>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const generation = useRef(0);
  const retry = useCallback(() => {
    const version = ++generation.current;
    if (!profileId) return;
    return request(undefined, undefined, mine).then(response => response.json()).then((rows: ApiEntry[]) => {
      if (version === generation.current) {
        setValue(rows.map(decode));
        setLoadFailed(false);
      }
    }).catch(() => {
      if (version === generation.current) setLoadFailed(true);
    });
  }, [mine, profileId]);
  useEffect(() => {
    void retry();
  }, [retry]);

  async function mutate(action: () => Promise<void>) {
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    try {
      await action();
      await retry();
      return true;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  function save(details: EntryDetails, original?: Entry) {
    const body: Record<string, string> = {};
    if (details.abbr !== original?.abbr) body.abbr = details.abbr;
    if (details.shortDesc !== original?.shortDesc) body.short = details.shortDesc;
    if (details.fullDesc !== original?.fullDesc) body.full = details.fullDesc;
    if (!Object.keys(body).length) return Promise.resolve(true);
    return mutate(async () => {
      const response = await request(original?.id, {
        method: original ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const saved = decode(await response.json());
      setValue(previous => [...(previous ?? []).filter(row => row.id !== saved.id), saved]
        .sort((a, b) => a.abbr.localeCompare(b.abbr)));
    });
  }

  function remove(id: string) {
    return mutate(async () => {
      await request(id, { method: 'DELETE' });
      setValue(previous => previous?.filter(row => row.id !== id));
    });
  }
  return { value, profileId, mine, changeScope(next: boolean) {
    generation.current++;
    setValue(undefined);
    setLoadFailed(false);
    setMine(next);
  }, loadFailed, retry, saving, save, remove };
}

const GlossaryContext = createContext<ReturnType<typeof useRemoteGlossary> | null>(null);

export function GlossaryProvider({ children, profileId }: { children: ReactNode; profileId?: string }) {
  const glossary = useRemoteGlossary(profileId);
  return <GlossaryContext value={glossary}>{children}</GlossaryContext>;
}

export function useGlossary() {
  const glossary = use(GlossaryContext);
  if (!glossary) throw new Error('GlossaryProvider is required.');
  return glossary;
}
