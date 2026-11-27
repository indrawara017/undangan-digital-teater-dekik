export interface TimedCacheEntry<T> {
  value: T;
  updatedAt: number;
  isFallback?: boolean;
}

export interface TimedCache<T> {
  get: (key: string, loader: () => Promise<{ value: T; ok: boolean }>) => Promise<T | null>;
  peek: (key: string) => T | null;
  reset: (key?: string) => void;
}

/**
 * Cache in-memory ber-TTL dengan deduplikasi request konkuren dan cooldown cepat
 * saat upstream jaringan/DNS sedang tidak terjangkau.
 */
export function createTimedCache<T>(ttlMs = 60_000, failCooldownMs = 10_000): TimedCache<T> {
  const store = new Map<string, TimedCacheEntry<T>>();
  const inFlight = new Map<string, Promise<T | null>>();

  return {
    peek(key: string): T | null {
      return store.get(key)?.value ?? null;
    },

    reset(key?: string): void {
      if (key) {
        store.delete(key);
        inFlight.delete(key);
        return;
      }
      store.clear();
      inFlight.clear();
    },

    async get(
      key: string,
      loader: () => Promise<{ value: T; ok: boolean }>
    ): Promise<T | null> {
      const now = Date.now();
      const cached = store.get(key);

      if (cached) {
        const age = now - cached.updatedAt;
        const limit = cached.isFallback ? failCooldownMs : ttlMs;
        if (age < limit) {
          return cached.value;
        }
      }

      const activePromise = inFlight.get(key);
      if (activePromise) {
        return activePromise;
      }

      const nextPromise = (async () => {
        try {
          const result = await loader();
          if (result.ok) {
            store.set(key, {
              value: result.value,
              updatedAt: Date.now(),
              isFallback: false,
            });
            return result.value;
          }

          if (cached && !cached.isFallback) {
            store.set(key, {
              value: cached.value,
              updatedAt: Date.now(),
              isFallback: true,
            });
            return cached.value;
          }

          store.set(key, {
            value: result.value,
            updatedAt: Date.now(),
            isFallback: true,
          });
          return result.value;
        } catch {
          if (cached) {
            store.set(key, {
              value: cached.value,
              updatedAt: Date.now(),
              isFallback: true,
            });
            return cached.value;
          }
          return null;
        } finally {
          inFlight.delete(key);
        }
      })();

      inFlight.set(key, nextPromise);
      return nextPromise;
    },
  };
}

export function getConfiguredSupabaseUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!configured || configured.includes('placeholder-url.supabase.co')) {
    return null;
  }
  return configured.replace(/\/$/, '');
}

export function isSupabaseTransportError(error: { message?: string | null; status?: number } | null | undefined): boolean {
  if (!error) return false;
  if (error.status === 0) return true;
  const msg = (error.message || '').toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('enotfound') ||
    msg.includes('eai_again') ||
    msg.includes('network') ||
    msg.includes('timeout') ||
    msg.includes('aborted')
  );
}

/**
 * Mengambil file JSON publik dari bucket `assets` memakai `cache: 'no-store'` + timeout ketat
 * agar tidak memicu background revalidation error Next.js saat offline/DNS bermasalah.
 */
export async function fetchPublicStorageJson<T>(
  storagePath: string,
  timeoutMs = 1_800
): Promise<{ data: T | null; ok: boolean }> {
  const baseUrl = getConfiguredSupabaseUrl();
  if (!baseUrl) {
    return { data: null, ok: false };
  }

  const cleanPath = storagePath.replace(/^\/+/, '');
  const url = `${baseUrl}/storage/v1/object/public/assets/${cleanPath}`;

  try {
    const signal =
      typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
        ? AbortSignal.timeout(timeoutMs)
        : undefined;

    const response = await fetch(url, {
      cache: 'no-store',
      ...(signal ? { signal } : {}),
    });

    if (response.status === 404) {
      // File opsional memang belum dibuat; anggap normal tanpa memblokir request
      return { data: null, ok: true };
    }

    if (!response.ok) {
      return { data: null, ok: false };
    }

    const parsed = (await response.json()) as T;
    return { data: parsed, ok: true };
  } catch {
    return { data: null, ok: false };
  }
}
