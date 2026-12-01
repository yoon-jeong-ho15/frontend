// In-memory client cache shared by every page in the tab.
// Source data changes once per trading day, so a short TTL keeps revisits instant
// while a long-open tab still picks up the next day's batch.
export const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_ENTRIES = 100;

type Fetcher<T> = (signal: AbortSignal) => Promise<T>;
interface Entry {
  data?: unknown;
  hasData: boolean;
  updatedAt: number;
  request?: Promise<unknown>;
}

const entries = new Map<string, Entry>();

export interface CacheHit<T> {
  data: T;
  fresh: boolean;
}

export function peekCache<T>(key: string): CacheHit<T> | undefined {
  const entry = entries.get(key);
  if (!entry?.hasData) return undefined;
  return {
    data: entry.data as T,
    fresh: Date.now() - entry.updatedAt < CACHE_TTL_MS,
  };
}

// Concurrent callers share one request. It runs on its own signal so that one page
// unmounting does not cancel a request another page (or the cache) still wants.
export function fetchCached<T>(key: string, fetcher: Fetcher<T>): Promise<T> {
  const entry = entries.get(key);
  if (entry?.request) return entry.request as Promise<T>;

  const request = fetcher(new AbortController().signal).then(
    (data) => {
      const current = entries.get(key);
      if (current?.request === request) {
        entries.delete(key); // re-insert to keep Map order = least recently written first
        entries.set(key, { data, hasData: true, updatedAt: Date.now() });
        evictOverflow();
      }
      return data;
    },
    (error: unknown) => {
      const current = entries.get(key);
      if (current?.request === request) {
        if (current.hasData) delete current.request;
        else entries.delete(key);
      }
      throw error;
    },
  );
  entries.set(key, {
    data: entry?.data,
    hasData: entry?.hasData ?? false,
    updatedAt: entry?.updatedAt ?? 0,
    request,
  });
  return request;
}

function evictOverflow() {
  for (const [key, entry] of entries) {
    if (entries.size <= MAX_ENTRIES) return;
    if (!entry.request) entries.delete(key);
  }
}

export function clearCache() {
  entries.clear();
}
