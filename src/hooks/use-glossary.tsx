import { apiUrl, authenticatedFetch } from "@/lib/auth";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type EntryDetails = {
  tags: string[];
  abbr: string;
  shortDesc: string;
  fullDesc: string;
};

export type Entry = EntryDetails & {
  createdAt: number;
  id: string;
  profileId: string | null;
  authorNickname?: string | null;
};

const url = apiUrl + "/glossary";
type ApiEntry = {
  tags?: string[];
  created_at?: string | null;
  id: string;
  abbr: string;
  short: string;
  full: string;
  profile_id: string | null;
  author_nickname?: string | null;
};
function decode({
  tags = [],
  created_at,
  id,
  abbr,
  short,
  full,
  profile_id,
  author_nickname,
}: ApiEntry): Entry {
  return {
    tags,
    createdAt: created_at ? Date.parse(created_at) : 0,
    id,
    profileId: profile_id,
    authorNickname: author_nickname,
    abbr,
    shortDesc: short,
    fullDesc: full,
  };
}

async function request(id?: string, options?: RequestInit, query = "") {
  const requestUrl =
    id === undefined ? url + query : url + "/" + encodeURIComponent(id);
  if (__DEV__) {
    // console.log('[Glossary request]', options?.method ?? 'GET', requestUrl, options?.body ?? '');
  }
  const response = await authenticatedFetch(requestUrl, options);
  if (__DEV__) {
    let body = "(empty body)";
    try {
      if (response.status !== 204)
        body = (await response.clone().text()) || body;
    } catch {
      body = "(body unavailable)";
    }
    // console.log('[Glossary response]', options?.method ?? 'GET', requestUrl, response.status, body);
  }
  if (!response.ok)
    throw new Error("Glossary request failed (" + response.status + ")");
  return response;
}

export async function suggestTags(
  prefix: string,
  signal: AbortSignal,
): Promise<string[]> {
  const response = await authenticatedFetch(
    url + "?tagPrefix=" + encodeURIComponent(prefix),
    { signal },
  );
  if (!response.ok) throw new Error("Tag lookup failed");
  const tags = await response.json();
  if (!Array.isArray(tags) || !tags.every((tag) => typeof tag === "string"))
    throw new Error("Invalid tags");
  return tags.slice(0, 5);
}

export async function getEntry(id: string) {
  return decode(await (await request(id)).json());
}

function useRemoteGlossary(profileId?: string) {
  const [mine, setMine] = useState(false);
  const [sort, setSort] = useState<"az" | "newest" | "oldest">("az");
  const [active, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [legacy, setLegacy] = useState(false);
  const params = new URLSearchParams({
    scope: mine ? "mine" : "all",
    sort,
    includeTags: "1",
  });
  for (const tag of active) params.append("tag", tag);
  if (query) params.set("q", query);
  const filter = "?" + params.toString();
  const [value, setValue] = useState<Entry[]>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const pending = useRef<AbortController | null>(null);
  const retry = useCallback(() => {
    pending.current?.abort();
    if (!profileId) return;
    const controller = new AbortController();
    pending.current = controller;
    return request(undefined, { signal: controller.signal }, filter)
      .then(async (response) => {
        const data: ApiEntry[] | { entries: ApiEntry[]; tags: string[] } =
          await response.json();
        if (controller.signal.aborted) return;
        const rows = (Array.isArray(data) ? data : data.entries).map(decode);
        setLegacy(Array.isArray(data));
        setTags(
          Array.isArray(data)
            ? [...new Set(rows.flatMap((row) => row.tags))].sort()
            : data.tags,
        );
        setValue(rows);
        setLoadFailed(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setValue(undefined);
          setLoadFailed(true);
        }
      });
  }, [filter, profileId]);
  useEffect(() => {
    void retry();
    return () => {
      pending.current?.abort();
    };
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
    const body: Record<string, string | string[]> = {};
    if (JSON.stringify(details.tags) !== JSON.stringify(original?.tags ?? []))
      body.tags = details.tags;
    if (details.abbr !== original?.abbr) body.abbr = details.abbr;
    if (details.shortDesc !== original?.shortDesc)
      body.short = details.shortDesc;
    if (details.fullDesc !== original?.fullDesc) body.full = details.fullDesc;
    if (!Object.keys(body).length) return Promise.resolve(true);
    return mutate(async () => {
      await request(original?.id, {
        method: original ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    });
  }

  function remove(id: string) {
    return mutate(async () => {
      await request(id, { method: "DELETE" });
      setValue((previous) => previous?.filter((row) => row.id !== id));
    });
  }
  return {
    value,
    profileId,
    mine,
    sort,
    setSort,
    active,
    setSelected,
    tags,
    query,
    setQuery,
    legacy,
    changeScope(next: boolean) {
      pending.current?.abort();
      setValue(undefined);
      setLoadFailed(false);
      setSelected([]);
      setTags([]);
      setMine(next);
    },
    loadFailed,
    retry,
    saving,
    save,
    remove,
  };
}

const GlossaryContext = createContext<ReturnType<
  typeof useRemoteGlossary
> | null>(null);

export function GlossaryProvider({
  children,
  profileId,
}: {
  children: ReactNode;
  profileId?: string;
}) {
  const glossary = useRemoteGlossary(profileId);
  return <GlossaryContext value={glossary}>{children}</GlossaryContext>;
}

export function useGlossary() {
  const glossary = use(GlossaryContext);
  if (!glossary) throw new Error("GlossaryProvider is required.");
  return glossary;
}
