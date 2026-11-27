import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_CONFIG,
  DEFAULT_TIMELINE,
  getGlobalConfig,
  getGlobalHistory,
  resetGlobalConfigCache,
} from './config';

describe('getGlobalConfig & getGlobalHistory', () => {
  beforeEach(() => {
    resetGlobalConfigCache();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('returns DEFAULT_CONFIG without calling fetch when NEXT_PUBLIC_SUPABASE_URL is missing or placeholder', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');

    const result = await getGlobalConfig();

    expect(result).toEqual(DEFAULT_CONFIG);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('falls back safely to DEFAULT_CONFIG and avoids repeated slow retries during cooldown when DNS ENOTFOUND occurs', async () => {
    const dnsError = Object.assign(new TypeError('fetch failed'), {
      cause: Object.assign(new Error('getaddrinfo ENOTFOUND ekrqbwmkrjquzuibquab.supabase.co'), {
        code: 'ENOTFOUND',
        hostname: 'ekrqbwmkrjquzuibquab.supabase.co',
      }),
    });

    const fetchSpy = vi.fn().mockRejectedValue(dnsError);
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://ekrqbwmkrjquzuibquab.supabase.co');

    const first = await getGlobalConfig();
    const second = await getGlobalConfig();

    expect(first).toEqual(DEFAULT_CONFIG);
    expect(second).toEqual(DEFAULT_CONFIG);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://ekrqbwmkrjquzuibquab.supabase.co/storage/v1/object/public/assets/global/config.json',
      expect.objectContaining({ cache: 'no-store' })
    );
  });

  it('caches successful config responses in memory for 60s', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ instagram: 'dekik_official' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');

    const first = await getGlobalConfig();
    const second = await getGlobalConfig();

    expect(first.instagram).toBe('dekik_official');
    expect(second.instagram).toBe('dekik_official');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('reuses preloadedEvents in getGlobalHistory without firing duplicate DB calls when history.json is 404', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');

    const history = await getGlobalHistory([
      {
        id: 'ev-1',
        title: 'Lakon Senja',
        creator: 'Teater Dekik',
        date: '2025-11-10T12:00:00.000Z',
        description: 'Pentas terbuka perdana.',
      },
    ]);

    expect(history).toEqual([
      {
        id: 'ev-1',
        year: '2025',
        title: 'Lakon Senja',
        desc: 'Pentas terbuka perdana.',
        tag: 'Karya: Teater Dekik',
        eventId: 'ev-1',
      },
    ]);

    resetGlobalConfigCache();
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    const defaultHist = await getGlobalHistory();
    expect(defaultHist).toEqual(DEFAULT_TIMELINE);
  });
});
