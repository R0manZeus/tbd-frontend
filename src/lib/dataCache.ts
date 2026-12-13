type CacheEntry<T> = {
  data: T;
  ts: number;
};

const memory = new Map<string, CacheEntry<any>>();
const STORAGE_PREFIX = 'tbd_cache:';

/** Soft TTL: serve cached data, optionally revalidate in background */
export const SOFT_TTL_MS = 10 * 60 * 1000; // 10 minutes

/** Hard TTL: treat as expired even for display after this */
export const HARD_TTL_MS = 60 * 60 * 1000; // 1 hour

function storageKey(key: string) {
  return STORAGE_PREFIX + key;
}

function readStorage<T>(key: string): CacheEntry<T> | null {
  try {
    const raw = localStorage.getItem(storageKey(key));
    if (!raw) return null;
    return JSON.parse(raw) as CacheEntry<T>;
  } catch {
    return null;
  }
}

function writeStorage<T>(key: string, entry: CacheEntry<T>) {
  try {
    localStorage.setItem(storageKey(key), JSON.stringify(entry));
  } catch {
    // quota / private mode — ignore
  }
}

/** Get cached data if still within hard TTL. Returns null if missing/expired. */
export function getCache<T>(
  key: string,
  hardTtlMs = HARD_TTL_MS
): T | null {
  const mem = memory.get(key);
  if (mem && Date.now() - mem.ts <= hardTtlMs) {
    return mem.data as T;
  }

  const stored = readStorage<T>(key);
  if (stored && Date.now() - stored.ts <= hardTtlMs) {
    memory.set(key, stored);
    return stored.data;
  }

  if (mem) memory.delete(key);
  try {
    localStorage.removeItem(storageKey(key));
  } catch {
    /* ignore */
  }
  return null;
}

/** True if cache exists but is older than soft TTL (should background-refresh). */
export function isStale(
  key: string,
  softTtlMs = SOFT_TTL_MS
): boolean {
  const mem = memory.get(key);
  const entry = mem || readStorage(key);
  if (!entry) return true;
  return Date.now() - entry.ts > softTtlMs;
}

export function setCache<T>(key: string, data: T): void {
  const entry: CacheEntry<T> = { data, ts: Date.now() };
  memory.set(key, entry);
  writeStorage(key, entry);
}

export function clearCache(key?: string): void {
  if (key) {
    memory.delete(key);
    try {
      localStorage.removeItem(storageKey(key));
    } catch {
      /* ignore */
    }
  } else {
    memory.clear();
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k?.startsWith(STORAGE_PREFIX)) toRemove.push(k);
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
  }
}

export function invalidateCache(key: string): void {
  clearCache(key);
}

/**
 * Stale-while-revalidate helper for pages.
 * - Returns cached data immediately (if any)
 * - Calls fetcher in background when missing or stale
 * - force=true always refetches (Refresh button)
 */
export async function cachedFetch<T>(options: {
  key: string;
  fetcher: () => Promise<T>;
  force?: boolean;
  softTtlMs?: number;
  hardTtlMs?: number;
}): Promise<{ data: T; fromCache: boolean }> {
  const {
    key,
    fetcher,
    force = false,
    softTtlMs = SOFT_TTL_MS,
    hardTtlMs = HARD_TTL_MS,
  } = options;

  if (force) {
    invalidateCache(key);
  }

  const cached = getCache<T>(key, hardTtlMs);

  if (cached != null && !force) {
    if (isStale(key, softTtlMs)) {
      // Background revalidate — don't block UI
      fetcher()
        .then((fresh) => setCache(key, fresh))
        .catch(() => {
          /* keep showing cached */
        });
    }
    return { data: cached, fromCache: true };
  }

  const fresh = await fetcher();
  setCache(key, fresh);
  return { data: fresh, fromCache: false };
}