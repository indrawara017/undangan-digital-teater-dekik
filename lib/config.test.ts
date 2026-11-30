import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildTimelineEventMap,
  DEFAULT_CONFIG,
  DEFAULT_TIMELINE,
  getGlobalConfig,
  getGlobalHistory,
  getTimelineEventHref,
  mapEventToTimelineEntry,
  mergeTimelineWithEvents,
  resetGlobalConfigCache,
  resolvePublicTimeline,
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
        eventStatus: 'completed',
      },
    ]);

    resetGlobalConfigCache();
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    const defaultHist = await getGlobalHistory();
    expect(defaultHist).toEqual(DEFAULT_TIMELINE);
  });

  it('includes both upcoming (with start status) and completed shows in history while keeping manual milestones and pruning deleted events', async () => {
    const referenceTime = new Date('2026-11-28T12:00:00.000Z').getTime();

    const saved = [
      {
        id: 'founding-1',
        year: '18 Juli 2010',
        title: 'Awal Mula & Titik Temu',
        desc: 'Komunitas berdiri.',
        tag: 'Kelahiran Komunitas',
      },
      {
        id: 'ev-deleted',
        eventId: 'ev-deleted',
        year: '2024',
        title: 'Pentas Dihapus',
        desc: 'Harus dibersihkan karena event sudah dihapus.',
        tag: 'Pementasan Selesai',
      },
      {
        id: 'ev-upcoming',
        eventId: 'ev-upcoming',
        year: '2027',
        title: 'Judul Lama',
        desc: 'Lama.',
        tag: 'Lama',
      },
    ];

    const events = [
      {
        id: 'ev-finished',
        title: 'Sandyakala',
        creator: 'Rendra',
        status: 'completed' as const,
        date: '2025-11-10',
        description: 'Pementasan selesai dan tercatat menjadi sejarah.',
      },
      {
        id: 'ev-upcoming',
        title: 'Pentas Masa Depan',
        creator: 'Teater Dekik',
        status: 'upcoming' as const,
        date: '2027-02-01T19:30:00',
        description: 'Akan dipentaskan.',
      },
    ];

    const merged = mergeTimelineWithEvents(saved, events, referenceTime);
    expect(merged.map((item) => item.title)).toEqual([
      'Awal Mula & Titik Temu',
      'Pentas Masa Depan',
      'Sandyakala',
    ]);
    expect(merged.some((item) => item.eventId === 'ev-deleted')).toBe(false);

    const upcomingEntry = merged.find((item) => item.eventId === 'ev-upcoming');
    expect(upcomingEntry).toMatchObject({
      year: '1 Feb 2027',
      title: 'Pentas Masa Depan',
      tag: 'Akan Dimulai · 19:30 WIB · Karya: Teater Dekik',
      eventStatus: 'upcoming',
    });

    const completedEntry = merged.find((item) => item.eventId === 'ev-finished');
    expect(completedEntry).toMatchObject({
      year: '2025',
      title: 'Sandyakala',
      tag: 'Karya: Rendra',
      eventStatus: 'completed',
    });

    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(saved), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');

    const loaded = await getGlobalHistory(events, referenceTime);
    expect(loaded.map((item) => item.title)).toEqual([
      'Awal Mula & Titik Temu',
      'Pentas Masa Depan',
      'Sandyakala',
    ]);
  });

  it('maps newly created upcoming events into history even when history.json is absent', async () => {
    const referenceTime = new Date('2026-11-28T12:00:00.000Z').getTime();
    const fetchSpy = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');

    const loaded = await getGlobalHistory(
      [
        {
          id: 'ev-future',
          title: 'Konser Tahun Depan',
          creator: 'Teater Dekik',
          status: 'upcoming',
          date: '2027-06-15T19:30:00',
          description: 'Masih akan datang.',
        },
      ],
      referenceTime,
    );

    expect(loaded).toEqual([
      mapEventToTimelineEntry(
        {
          id: 'ev-future',
          title: 'Konser Tahun Depan',
          creator: 'Teater Dekik',
          status: 'upcoming',
          date: '2027-06-15T19:30:00',
          description: 'Masih akan datang.',
        },
        referenceTime,
      ),
    ]);
  });

  it('resolvePublicTimeline & getTimelineEventHref unify fallback and event detail links for both completed and upcoming events', () => {
    const referenceTime = new Date('2026-11-28T12:00:00.000Z').getTime();
    const events = [
      {
        id: 'ev-past',
        title: 'Lakon Senja',
        slug: 'lakon-senja',
        creator: 'Teater Dekik',
        status: 'completed' as const,
        date: '2026-05-10',
        description: 'Pentas selesai.',
      },
      {
        id: 'ev-future',
        title: 'Lakon Mendatang',
        slug: 'lakon-mendatang',
        creator: 'Teater Dekik',
        status: 'upcoming' as const,
        date: '2027-05-10T19:30:00',
        description: 'Pentas mendatang.',
      },
    ];

    const resolvedFromEvents = resolvePublicTimeline(undefined, events, referenceTime);
    expect(resolvedFromEvents.some((item) => item.eventId === 'ev-past')).toBe(true);
    expect(resolvedFromEvents.some((item) => item.eventId === 'ev-future')).toBe(true);
    expect(resolvePublicTimeline(undefined, [], referenceTime)).toEqual(DEFAULT_TIMELINE);

    const custom = [{ id: 'c1', year: '2026', title: 'Custom', desc: 'Desc', tag: 'Pentas', eventId: 'ev-past' }];
    expect(resolvePublicTimeline(custom, events, referenceTime)).toEqual(custom);

    const eventMap = buildTimelineEventMap(events);
    expect(getTimelineEventHref(custom[0], eventMap)).toBe('/events/lakon-senja');
    expect(getTimelineEventHref({ year: '2010', title: 'Komunitas', desc: 'Awal', tag: 'Kelahiran' }, eventMap)).toBeNull();
  });
});
