import { supabase } from '@/lib/supabase';
import {
  extractStorageTimestamp,
  findEventAssetFile,
  getEventAssetUrl,
  getEventSponsorUrl,
  getGlobalSponsorUrl,
  parseSponsorDisplayName,
} from '@/lib/assets';
import {
  createTimedCache,
  fetchPublicStorageJson,
  getConfiguredSupabaseUrl,
  isSupabaseTransportError,
} from '@/lib/public-cache';
import {
  parseGenerationInput,
  sortMembersByGenerationAndName,
} from '@/lib/members';
import { CACHE_TAGS, type CacheTag } from '@/lib/cache-tags';
import type {
  CastDisplayItem,
  EventItem,
  GalleryItem,
  MemberItem,
  MerchandiseItem,
  SponsorItem,
} from '@/lib/types';

export interface PublicMerchandiseRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  stock: number;
  category: string;
  image_url: string | null;
  image_urls?: string[] | null;
  variants: string[] | null;
  event_id: string | null;
  is_active?: boolean;
  is_featured: boolean;
  created_at?: string;
  events?: { id?: string; title?: string } | Array<{ id?: string; title?: string }> | null;
}

export interface EventDetailExtras {
  cast: CastDisplayItem[];
  posterUrl: string;
  sponsors: SponsorItem[];
  merchandise: MerchandiseItem[];
}

const PUBLIC_TTL_MS = 60_000;
const OFFLINE_COOLDOWN_MS = 10_000;
const SUPABASE_READ_TIMEOUT_MS = 2_500;

const eventsCache = createTimedCache<EventItem[]>(PUBLIC_TTL_MS, OFFLINE_COOLDOWN_MS);
const merchandiseCache = createTimedCache<PublicMerchandiseRecord[]>(PUBLIC_TTL_MS, OFFLINE_COOLDOWN_MS);
const membersCache = createTimedCache<MemberItem[]>(PUBLIC_TTL_MS, OFFLINE_COOLDOWN_MS);
const globalCastCache = createTimedCache<CastDisplayItem[]>(PUBLIC_TTL_MS, OFFLINE_COOLDOWN_MS);
const homeSponsorsCache = createTimedCache<SponsorItem[]>(PUBLIC_TTL_MS, OFFLINE_COOLDOWN_MS);
const galleriesCache = createTimedCache<GalleryItem[]>(PUBLIC_TTL_MS, OFFLINE_COOLDOWN_MS);
const eventExtrasCache = createTimedCache<EventDetailExtras>(PUBLIC_TTL_MS, OFFLINE_COOLDOWN_MS);
const eventPostersCache = createTimedCache<Record<string, string>>(PUBLIC_TTL_MS, OFFLINE_COOLDOWN_MS);

async function withTimeoutFallback<T>(
  operation: PromiseLike<T>,
  fallbackValue: T,
  timeoutMs = SUPABASE_READ_TIMEOUT_MS
): Promise<{ result: T; timedOut: boolean }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<{ result: T; timedOut: true }>((resolve) => {
      timer = setTimeout(() => resolve({ result: fallbackValue, timedOut: true }), timeoutMs);
    });
    const opPromise = Promise.resolve(operation).then((result) => ({
      result,
      timedOut: false as const,
    }));
    return await Promise.race([opPromise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function resetPublicDataCaches(tags?: readonly CacheTag[]): void {
  if (!tags || tags.length === 0) {
    eventsCache.reset();
    merchandiseCache.reset();
    membersCache.reset();
    globalCastCache.reset();
    homeSponsorsCache.reset();
    galleriesCache.reset();
    eventExtrasCache.reset();
    eventPostersCache.reset();
    return;
  }

  const tagSet = new Set(tags);

  if (tagSet.has(CACHE_TAGS.events)) {
    eventsCache.reset();
    galleriesCache.reset();
    eventExtrasCache.reset();
    eventPostersCache.reset();
  }
  if (tagSet.has(CACHE_TAGS.merch)) {
    merchandiseCache.reset();
    eventExtrasCache.reset();
  }
  if (tagSet.has(CACHE_TAGS.members)) {
    membersCache.reset();
    globalCastCache.reset();
    eventExtrasCache.reset();
  }
  if (tagSet.has(CACHE_TAGS.sponsors)) {
    homeSponsorsCache.reset();
    eventExtrasCache.reset();
  }
}

export async function getCachedPublicEvents(): Promise<EventItem[]> {
  if (!getConfiguredSupabaseUrl()) return [];

  const cached = await eventsCache.get('public-events', async () => {
    const { result, timedOut } = await withTimeoutFallback(
      supabase
        .from('events')
        .select(
          'id, title, slug, creator, director, status, date, end_date, location, gmaps_url, description, is_audio_enabled, audio_url, youtube_url, spotify_url, created_at, ticket_tiers ( available_quota )',
        )
        .order('date', { ascending: true }),
      { data: null, error: { message: 'timeout', status: 0 } } as never
    );

    if (timedOut || isSupabaseTransportError(result.error)) {
      return { value: [], ok: false };
    }
    return { value: (result.data as EventItem[] | null) ?? [], ok: true };
  });

  return cached ?? [];
}

export async function getCachedActiveMerchandise(): Promise<PublicMerchandiseRecord[]> {
  if (!getConfiguredSupabaseUrl()) return [];

  const cached = await merchandiseCache.get('public-merchandise', async () => {
    const { result, timedOut } = await withTimeoutFallback(
      supabase
        .from('merchandise')
        .select(
          'id, name, slug, description, price, stock, category, image_url, image_urls, variants, event_id, is_active, is_featured, sort_order, created_at, events ( id, title )'
        )
        .eq('is_active', true)
        .order('is_featured', { ascending: false })
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      { data: null, error: { message: 'timeout', status: 0 } } as never
    );

    if (timedOut || isSupabaseTransportError(result.error)) {
      return { value: [], ok: false };
    }
    return { value: (result.data as PublicMerchandiseRecord[] | null) ?? [], ok: true };
  });

  return cached ?? [];
}

export async function getCachedMembers(): Promise<MemberItem[]> {
  if (!getConfiguredSupabaseUrl()) return [];

  const cached = await membersCache.get('public-members', async () => {
    const { result, timedOut } = await withTimeoutFallback(
      supabase
        .from('members')
        .select('id, name, generation, position, photo_url, bio, created_at')
        .order('generation', { ascending: false, nullsFirst: false })
        .order('name', { ascending: true }),
      { data: null, error: { message: 'timeout', status: 0 } } as never
    );

    if (timedOut || isSupabaseTransportError(result.error)) {
      return { value: [], ok: false };
    }
    return { value: (result.data as MemberItem[] | null) ?? [], ok: true };
  });

  return cached ?? [];
}

export async function getCachedGlobalCast(): Promise<CastDisplayItem[]> {
  if (!getConfiguredSupabaseUrl()) return [];

  const cached = await globalCastCache.get('global-cast', async () => {
    const res = await fetchPublicStorageJson<
      Array<{
        id?: string;
        name: string;
        generation?: number | string | null;
        position?: string;
        role?: string;
        photoUrl?: string;
      }>
    >('global/cast_members.json', 1_800);

    if (!res.ok) {
      return { value: [], ok: false };
    }

    if (!Array.isArray(res.data)) {
      return { value: [], ok: true };
    }

    return {
      value: res.data.map((m) => ({
        id: m.id || m.name,
        name: m.name,
        generation: parseGenerationInput(m.generation),
        role: m.role || m.position || 'Anggota Teater Dekik',
        photoUrl: m.photoUrl || '',
      })),
      ok: true,
    };
  });

  return cached ?? [];
}

export async function getPublicMembersDirectory(): Promise<MemberItem[]> {
  const [dbMembers, globalCast] = await Promise.all([
    getCachedMembers(),
    getCachedGlobalCast(),
  ]);

  if (dbMembers.length > 0) {
    return sortMembersByGenerationAndName(
      dbMembers.map((m) => ({
        ...m,
        generation: parseGenerationInput(m.generation),
      })),
      'desc',
    );
  }

  return sortMembersByGenerationAndName(
    globalCast.map((m) => ({
      id: m.id,
      name: m.name,
      generation: parseGenerationInput(m.generation),
      position: m.role || 'Anggota Teater Dekik',
      photo_url: m.photoUrl || '',
    })),
    'desc',
  );
}

export async function getCachedHomeSponsors(events: EventItem[]): Promise<SponsorItem[]> {
  if (!getConfiguredSupabaseUrl()) return [];

  const targetEvents = events.slice(0, 8);
  const key = `sponsors:global:${targetEvents.map((e) => e.id).join(',')}`;
  const cached = await homeSponsorsCache.get(key, async () => {
    const sponsorSources: Array<{
      prefix: string;
      buildUrl: (fileName: string) => string;
    }> = [
      {
        prefix: 'global/sponsors',
        buildUrl: (fileName) => getGlobalSponsorUrl(fileName),
      },
      ...targetEvents.map((event) => ({
        prefix: `${event.id}/sponsors`,
        buildUrl: (fileName: string) => getEventSponsorUrl(event.id, fileName),
      })),
    ];

    const { result: sponsorResults, timedOut } = await withTimeoutFallback(
      Promise.all(
        sponsorSources.map(async ({ prefix, buildUrl }) => {
          const { data: sponsorFiles, error } = await supabase.storage
            .from('assets')
            .list(prefix);

          if (error && isSupabaseTransportError(error)) {
            throw error;
          }

          return (sponsorFiles || [])
            .filter((file) => file.name !== '.emptyFolderPlaceholder' && file.name !== '.emptyFolder')
            .map((file) => ({
              name: file.name,
              displayName: parseSponsorDisplayName(file.name),
              url: buildUrl(file.name),
            }));
        })
      ),
      null
    );

    if (timedOut || !sponsorResults) {
      return { value: [], ok: false };
    }

    const uniqueSponsors = new Map<string, SponsorItem>();
    for (const sponsor of sponsorResults.flat()) {
      const normKey = sponsor.displayName.toLowerCase();
      if (!uniqueSponsors.has(normKey)) uniqueSponsors.set(normKey, sponsor);
    }

    return { value: [...uniqueSponsors.values()], ok: true };
  });

  return cached ?? [];
}

export async function getCachedGalleries(): Promise<GalleryItem[]> {
  if (!getConfiguredSupabaseUrl()) return [];

  const cached = await galleriesCache.get('public-galleries', async () => {
    const events = await getCachedPublicEvents();
    if (events.length === 0) {
      return { value: [], ok: true };
    }

    const descendingEvents = [...events].sort(
      (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
    );

    const { result, timedOut } = await withTimeoutFallback(
      Promise.all(
        descendingEvents.map(async (event): Promise<GalleryItem | null> => {
          // Run gallery, root, and cast listing in parallel to avoid sequential waterfalls
          const [{ data: galleryFiles }, { data: eventFiles }, { data: castFiles }] =
            await Promise.all([
              supabase.storage.from('assets').list(`${event.id}/gallery`),
              supabase.storage.from('assets').list(event.id),
              supabase.storage.from('assets').list(`${event.id}/cast`),
            ]);

          let images: string[] = [];

          if (galleryFiles && galleryFiles.length > 0) {
            images = galleryFiles
              .filter(
                (f) =>
                  f.name !== '.emptyFolderPlaceholder' &&
                  /\.(jpg|jpeg|png|webp|gif)$/i.test(f.name)
              )
              .map((f) => getEventAssetUrl(event.id, `gallery/${f.name}`));
          }

          if (images.length === 0) {
            if (eventFiles) {
              images = eventFiles
                .filter(
                  (f) =>
                    (f.name.startsWith('design.') ||
                      f.name.startsWith('background.') ||
                      f.name.startsWith('ticket.')) &&
                    /\.(jpg|jpeg|png|webp)$/i.test(f.name)
                )
                .map((f) => getEventAssetUrl(event.id, f.name));
            }

            if (castFiles) {
              const validCast = castFiles
                .filter(
                  (f) =>
                    f.name !== '.emptyFolderPlaceholder' &&
                    /\.(jpg|jpeg|png|webp)$/i.test(f.name)
                )
                .map((f) => getEventAssetUrl(event.id, `cast/${f.name}`));
              images = [...images, ...validCast];
            }
          }

          if (images.length === 0) return null;
          return {
            eventTitle: event.title,
            eventDate: event.date || '',
            images,
          };
        })
      ),
      null
    );

    if (timedOut || !result) {
      return { value: [], ok: false };
    }

    return { value: result.filter((g): g is GalleryItem => g !== null), ok: true };
  });

  return cached ?? [];
}

/**
 * Memverifikasi ketersediaan file poster (design.* / poster.*) di Supabase Storage
 * untuk setiap pementasan agar komponen `<Image>` hanya meminta URL yang benar-benar ada
 * (menghindari upstream 400 dari Supabase Storage untuk event tanpa poster).
 */
export async function getCachedEventPosterUrls(
  events: readonly Pick<EventItem, 'id'>[],
): Promise<Record<string, string>> {
  if (!getConfiguredSupabaseUrl() || events.length === 0) return {};

  const uniqueIds = Array.from(new Set(events.map((ev) => ev.id).filter(Boolean))).sort();
  if (uniqueIds.length === 0) return {};

  const key = `posters:${uniqueIds.join(',')}`;
  const cached = await eventPostersCache.get(key, async () => {
    const { result, timedOut } = await withTimeoutFallback(
      Promise.all(
        uniqueIds.map(async (eventId) => {
          const { data, error } = await supabase.storage.from('assets').list(eventId);
          if (error || !data) return [eventId, null] as const;
          const posterFile = findEventAssetFile(data, 'design.jpg');
          if (!posterFile) return [eventId, null] as const;
          return [
            eventId,
            getEventAssetUrl(eventId, posterFile.name, extractStorageTimestamp(posterFile)),
          ] as const;
        }),
      ),
      null,
    );

    if (timedOut || !result) {
      return { value: {}, ok: false };
    }

    const posterMap: Record<string, string> = {};
    for (const [eventId, url] of result) {
      if (url) {
        posterMap[eventId] = url;
      }
    }
    return { value: posterMap, ok: true };
  });

  return cached ?? {};
}

export async function getCachedEventDetailExtras(eventId: string): Promise<EventDetailExtras> {
  const defaultExtras: EventDetailExtras = {
    cast: [],
    posterUrl: '',
    sponsors: [],
    merchandise: [],
  };

  if (!getConfiguredSupabaseUrl()) {
    return defaultExtras;
  }

  const cached = await eventExtrasCache.get(eventId, async () => {
    const { result, timedOut } = await withTimeoutFallback(
      Promise.all([
        supabase
          .from('event_cast')
          .select('id, role, sort_order, members ( id, name, position, photo_url )')
          .eq('event_id', eventId)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
        fetchPublicStorageJson<
          Array<{ memberId?: string; id?: string; name: string; role?: string; photoUrl?: string }>
        >(`${eventId}/event_cast.json`, 1_800),
        supabase.storage.from('assets').list(`${eventId}/cast`),
        supabase.storage.from('assets').list(eventId),
        supabase.storage.from('assets').list(`${eventId}/sponsors`),
        getCachedActiveMerchandise(),
        getCachedGlobalCast(),
        getCachedMembers(),
      ]),
      null
    );

    if (timedOut || !result) {
      return { value: defaultExtras, ok: false };
    }

    const [
      dbEventCastRes,
      eventCastRes,
      castFilesRes,
      eventFilesRes,
      sponsorFilesRes,
      allMerchandise,
      globalCast,
      dbMembers,
    ] = result;

    let cast: CastDisplayItem[] = [];

    if (!dbEventCastRes.error && Array.isArray(dbEventCastRes.data) && dbEventCastRes.data.length > 0) {
      type JoinedMember = { id: string; name: string; position?: string | null; photo_url?: string | null };
      cast = (
        dbEventCastRes.data as Array<{
          id: string;
          role: string;
          members: JoinedMember | JoinedMember[] | null;
        }>
      )
        .map((row) => {
          const member = Array.isArray(row.members) ? row.members[0] : row.members;
          if (!member) return null;
          return {
            id: member.id,
            name: member.name,
            role: row.role || member.position || 'Pemeran / Tim',
            photoUrl: member.photo_url || '',
          };
        })
        .filter((item): item is CastDisplayItem => item !== null);
    }

    if (cast.length === 0 && eventCastRes.ok && Array.isArray(eventCastRes.data) && eventCastRes.data.length > 0) {
      cast = eventCastRes.data.map((m) => ({
        id: m.memberId || m.id || m.name,
        name: m.name,
        role: m.role || 'Pemeran / Tim',
        photoUrl: m.photoUrl || '',
      }));
    }

    if (cast.length === 0 && castFilesRes.data) {
      const validFiles = castFilesRes.data.filter(
        (f) => f.name !== '.emptyFolderPlaceholder' && f.name !== '.emptyFolder'
      );
      if (validFiles.length > 0) {
        cast = validFiles.map((f) => ({
          id: f.name,
          name: f.name.split('.')[0].replace(/[-_]/g, ' '),
          role: 'Pemeran / Tim',
          photoUrl: getEventAssetUrl(eventId, `cast/${f.name}`),
        }));
      }
    }

    if (cast.length === 0 && globalCast.length > 0) {
      cast = globalCast;
    }

    if (cast.length === 0 && dbMembers.length > 0) {
      cast = dbMembers.slice(0, 30).map((m) => ({
        id: m.id,
        name: m.name,
        role: m.position || 'Anggota Teater Dekik',
        photoUrl: m.photo_url || '',
      }));
    }

    const posterFile = findEventAssetFile(eventFilesRes.data, 'design.jpg');
    const posterUrl = posterFile
      ? getEventAssetUrl(eventId, posterFile.name, extractStorageTimestamp(posterFile))
      : '';

    const sponsors: SponsorItem[] = (sponsorFilesRes.data || [])
      .filter((f) => f.name !== '.emptyFolderPlaceholder' && f.name !== '.emptyFolder')
      .map((f) => ({
        name: f.name,
        displayName: parseSponsorDisplayName(f.name),
        url: getEventSponsorUrl(eventId, f.name),
      }));

    const eventMerch = allMerchandise.filter(
      (item) => item.event_id === eventId
    ) as unknown as MerchandiseItem[];

    return {
      value: {
        cast,
        posterUrl,
        sponsors,
        merchandise: eventMerch,
      },
      ok: true,
    };
  });

  return cached ?? defaultExtras;
}
