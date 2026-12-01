import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { fromMock, storageFromMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  storageFromMock: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: fromMock,
    storage: {
      from: storageFromMock,
    },
  },
}));

import { CACHE_TAGS } from './cache-tags';
import {
  getCachedEventDetailExtras,
  getCachedEventPosterUrls,
  getCachedHomeSponsors,
  getCachedPublicEvents,
  resetPublicDataCaches,
} from './public-data';

describe('public-data cache & deduplication', () => {
  beforeEach(() => {
    resetPublicDataCaches();
    vi.clearAllMocks();
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('deduplicates concurrent callers and caches successful events query across calls', async () => {
    const orderMock = vi.fn().mockResolvedValue({
      data: [{ id: 'ev-1', title: 'Lakon Senja', date: '2026-12-01', ticket_tiers: [] }],
      error: null,
    });
    const selectMock = vi.fn().mockReturnValue({ order: orderMock });
    fromMock.mockReturnValue({ select: selectMock });

    const [a, b] = await Promise.all([getCachedPublicEvents(), getCachedPublicEvents()]);
    const c = await getCachedPublicEvents();

    expect(a).toHaveLength(1);
    expect(b).toEqual(a);
    expect(c).toEqual(a);
    expect(fromMock).toHaveBeenCalledTimes(1);
  });

  it('applies fast-fail cooldown after transport error so repeat requests return instantly', async () => {
    const orderMock = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'TypeError: fetch failed', status: 0 },
    });
    const selectMock = vi.fn().mockReturnValue({ order: orderMock });
    fromMock.mockReturnValue({ select: selectMock });

    const first = await getCachedPublicEvents();
    const second = await getCachedPublicEvents();

    expect(first).toEqual([]);
    expect(second).toEqual([]);
    expect(fromMock).toHaveBeenCalledTimes(1);
  });

  it('fetches global/sponsors even when events list is empty and merges event sponsors without duplicates', async () => {
    const listMock = vi.fn().mockImplementation((prefix: string) => {
      if (prefix === 'global/sponsors') {
        return Promise.resolve({
          data: [{ name: 'Mitra Utama---1700.png' }, { name: '.emptyFolderPlaceholder' }],
          error: null,
        });
      }
      if (prefix === 'ev-1/sponsors') {
        return Promise.resolve({
          data: [
            { name: 'Mitra Utama---1800.png' },
            { name: 'Sponsor Acara---1800.png' },
          ],
          error: null,
        });
      }
      return Promise.resolve({ data: [], error: null });
    });
    storageFromMock.mockReturnValue({ list: listMock });

    const onlyGlobal = await getCachedHomeSponsors([]);
    expect(onlyGlobal).toHaveLength(1);
    expect(onlyGlobal[0].displayName).toBe('Mitra Utama');
    expect(onlyGlobal[0].url).toContain('/global/sponsors/Mitra Utama---1700.png');

    resetPublicDataCaches();
    const merged = await getCachedHomeSponsors([
      { id: 'ev-1', title: 'Sandyakala', date: '2026-12-01' },
    ]);
    expect(merged).toHaveLength(2);
    expect(merged.map((s) => s.displayName)).toEqual(['Mitra Utama', 'Sponsor Acara']);
    expect(merged[0].url).toContain('/global/sponsors/');
    expect(merged[1].url).toContain('/ev-1/sponsors/');
  });

  it('verifies event posters from storage and omits events without poster files to avoid upstream 400', async () => {
    const listMock = vi.fn().mockImplementation((prefix: string) => {
      if (prefix === 'ev-jpg') {
        return Promise.resolve({
          data: [{ name: 'design.jpg', updated_at: '2026-12-01T00:00:00.000Z' }],
          error: null,
        });
      }
      if (prefix === 'ev-webp') {
        return Promise.resolve({
          data: [{ name: 'design.webp', created_at: '2026-12-02T00:00:00.000Z' }],
          error: null,
        });
      }
      if (prefix === 'ev-legacy') {
        return Promise.resolve({
          data: [{ name: 'poster.png' }],
          error: null,
        });
      }
      if (prefix === 'ev-missing') {
        return Promise.resolve({
          data: [{ name: '.emptyFolderPlaceholder' }, { name: 'music.mp3' }],
          error: null,
        });
      }
      return Promise.resolve({ data: [], error: null });
    });
    storageFromMock.mockReturnValue({ list: listMock });

    const posters = await getCachedEventPosterUrls([
      { id: 'ev-jpg' },
      { id: 'ev-webp' },
      { id: 'ev-legacy' },
      { id: 'ev-missing' },
    ]);

    expect(posters['ev-jpg']).toContain('/assets/ev-jpg/design.jpg?t=');
    expect(posters['ev-webp']).toContain('/assets/ev-webp/design.webp?t=');
    expect(posters['ev-legacy']).toContain('/assets/ev-legacy/poster.png');
    expect(posters['ev-missing']).toBeUndefined();
    expect(listMock).toHaveBeenCalledTimes(4);

    // Order-independent cache hit
    const cached = await getCachedEventPosterUrls([
      { id: 'ev-missing' },
      { id: 'ev-legacy' },
      { id: 'ev-webp' },
      { id: 'ev-jpg' },
    ]);
    expect(cached).toEqual(posters);
    expect(listMock).toHaveBeenCalledTimes(4);

    // Invalidated when events tag resets
    resetPublicDataCaches([CACHE_TAGS.events]);
    await getCachedEventPosterUrls([{ id: 'ev-jpg' }]);
    expect(listMock).toHaveBeenCalledTimes(5);
  });

  it('returns empty posterUrl from getCachedEventDetailExtras when event storage has no poster file', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 404 }),
    );
    fromMock.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          order: () => ({
            order: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
        order: vi.fn().mockResolvedValue({ data: [], error: null }),
      }),
    }));
    storageFromMock.mockReturnValue({
      list: vi.fn().mockResolvedValue({ data: [{ name: '.emptyFolderPlaceholder' }], error: null }),
    });

    const extras = await getCachedEventDetailExtras('72873032-2d96-4cf8-b954-a024561ca74b');
    expect(extras.posterUrl).toBe('');

    fetchSpy.mockRestore();
  });
});
