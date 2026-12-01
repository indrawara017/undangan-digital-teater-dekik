import type { EventItem, EventLifecycleStatus } from '@/lib/types';
import type { PaymentAccountItem } from '@/lib/payment';
import { DEFAULT_ORDER_EXPIRY_HOURS } from '@/lib/payment';
import { getEventSlug } from '@/lib/assets';
import {
  formatEventCompactDateId,
  formatEventTimeWib,
  getEventYear,
  getReferenceTimestamp,
  isPublicEventCompleted,
  parseEventDate,
} from '@/lib/public-events';
import {
  createTimedCache,
  fetchPublicStorageJson,
  getConfiguredSupabaseUrl,
  isSupabaseTransportError,
} from '@/lib/public-cache';
import { CACHE_TAGS, type CacheTag } from '@/lib/cache-tags';
import { supabase } from '@/lib/supabase';

export interface GlobalConfig {
  // Social Media
  instagram: string;
  youtube: string;
  tiktok: string;

  // Contact & Helpdesk
  whatsapp: string;
  email: string;

  // Bank & Payment Information
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  qrisImageUrl?: string;
  qrisLabel?: string;
  paymentAccounts?: PaymentAccountItem[];
  orderExpiryHours?: number;

  // Invitation Module Visibility Toggles
  showSynopsis?: boolean;
  showTicketPamflet?: boolean;
  showCast?: boolean;
  showLocationMap?: boolean;
  showRSVP?: boolean;
  showSponsors?: boolean;

  // Security & Ticketing Toggles
  allowLegacyTickets?: boolean;
}

export interface TimelineEventItem {
  id?: string;
  year: string;
  title: string;
  desc: string;
  tag: string;
  eventId?: string;
  eventStatus?: EventLifecycleStatus;
}

export const DEFAULT_CONFIG: GlobalConfig = {
  instagram: 'teater_dekik',
  youtube: 'https://youtube.com/@teaterdekik',
  tiktok: 'teaterdekik',
  whatsapp: '6281234567890',
  email: 'teaterdekik@gmail.com',
  bankName: 'Bank BRI',
  bankAccountNumber: '1234 5678 9012 3456',
  bankAccountHolder: 'Teater Dekik',
  qrisImageUrl: '',
  qrisLabel: 'QRIS Teater Dekik',
  paymentAccounts: [],
  orderExpiryHours: DEFAULT_ORDER_EXPIRY_HOURS,
  showSynopsis: true,
  showTicketPamflet: true,
  showCast: true,
  showLocationMap: true,
  showRSVP: true,
  showSponsors: true,
  allowLegacyTickets: true,
};

export const DEFAULT_TIMELINE: TimelineEventItem[] = [
  {
    year: '18 Juli 2010',
    title: 'Awal Mula & Titik Temu',
    desc: 'Pertemuan sekelompok pegiat seni muda di ruang sederhana yang menyatukan tekad untuk mendirikan wadah teater independen yang jujur, kritis, dan berakar pada nilai kemanusiaan.',
    tag: 'Kelahiran Komunitas',
  },
  {
    year: '2021',
    title: 'Pementasan Perdana',
    desc: 'Menggelar pementasan perdana di panggung alternatif. Mengasah kemampuan keaktoran, penyutradaraan, dan penataan panggung sebagai karya orisinal pertama Teater Dekik.',
    tag: 'Pentas Pertama',
  },
  {
    year: '2023',
    title: 'Regenerasi & Kolaborasi',
    desc: 'Membuka kesempatan bagi anggota baru, memperkuat departemen musik & artistik, serta menjalin kolaborasi dengan pegiat seni dan musisi panggung lokal.',
    tag: 'Ekspansi Kreatif',
  },
  {
    year: '2025',
    title: 'Panggung Terbuka & Publikasi Karya',
    desc: 'Menyelenggarakan pementasan teater berskala besar dengan panggung terbuka, serta mendokumentasikan rekaman pertunjukan untuk publik.',
    tag: 'Pentas Terbuka',
  },
  {
    year: '2026',
    title: 'Era Digital & E-Tiket Terpadu',
    desc: 'Meluncurkan Teater Dekik, sistem ticketing online terintegrasi, dan undangan digital eksklusif untuk para penonton setia.',
    tag: 'Transformasi Digital',
  },
];

const CONFIG_CACHE_TTL_MS = 60_000;
const CONFIG_FAIL_COOLDOWN_MS = 10_000;
const CONFIG_FETCH_TIMEOUT_MS = 1_800;

const configCache = createTimedCache<GlobalConfig>(CONFIG_CACHE_TTL_MS, CONFIG_FAIL_COOLDOWN_MS);
const historyCache = createTimedCache<TimelineEventItem[]>(CONFIG_CACHE_TTL_MS, CONFIG_FAIL_COOLDOWN_MS);

/**
 * Mengatur ulang cache in-memory konfigurasi global dan linimasa (opsional per tag domain).
 */
export function resetGlobalConfigCache(tags?: readonly CacheTag[]): void {
  if (!tags || tags.length === 0) {
    configCache.reset();
    historyCache.reset();
    return;
  }

  const tagSet = new Set(tags);
  if (tagSet.has(CACHE_TAGS.settings)) {
    configCache.reset();
    historyCache.reset();
  }
  if (tagSet.has(CACHE_TAGS.events)) {
    historyCache.reset();
  }
}

/**
 * Mengambil konfigurasi global dari Supabase Storage (global/config.json).
 * Memakai cache in-memory 60s, deduplikasi request konkuren, timeout ketat 1.8s,
 * serta cooldown 10s saat DNS/jaringan gagal agar tidak menghambat render halaman.
 */
export async function getGlobalConfig(): Promise<GlobalConfig> {
  if (!getConfiguredSupabaseUrl()) {
    return DEFAULT_CONFIG;
  }

  const cached = await configCache.get('global-config', async () => {
    const res = await fetchPublicStorageJson<Partial<GlobalConfig>>(
      'global/config.json',
      CONFIG_FETCH_TIMEOUT_MS
    );
    if (!res.ok) {
      return { value: configCache.peek('global-config') ?? DEFAULT_CONFIG, ok: false };
    }
    const merged = res.data ? { ...DEFAULT_CONFIG, ...res.data } : DEFAULT_CONFIG;
    return { value: merged, ok: true };
  });

  return cached ?? DEFAULT_CONFIG;
}

export type TimelineSourceEvent = Pick<
  EventItem,
  'id' | 'title' | 'slug' | 'creator' | 'date' | 'end_date' | 'status' | 'description'
>;

export function mapEventToTimelineEntry(
  ev: TimelineSourceEvent,
  referenceTime: number = getReferenceTimestamp(),
): TimelineEventItem {
  const completed = isPublicEventCompleted(ev, referenceTime);
  const fallbackYear = new Date(referenceTime).getFullYear();

  if (completed) {
    return {
      id: ev.id,
      year: getEventYear(ev.date, fallbackYear),
      title: ev.title,
      desc: ev.description || `Pementasan karya ${ev.creator || 'Teater Dekik'}.`,
      tag: ev.creator ? `Karya: ${ev.creator}` : 'Pementasan Selesai',
      eventId: ev.id,
      eventStatus: 'completed',
    };
  }

  const startDateLabel = ev.date ? formatEventCompactDateId(ev.date, 'Segera') : 'Segera';
  const startTimeLabel = formatEventTimeWib(ev.date, true);
  const tagParts = ['Akan Dimulai'];
  if (startTimeLabel) tagParts.push(startTimeLabel);
  if (ev.creator) tagParts.push(`Karya: ${ev.creator}`);

  return {
    id: ev.id,
    year: startDateLabel,
    title: ev.title,
    desc: ev.description || `Pementasan terjadwal karya ${ev.creator || 'Teater Dekik'}.`,
    tag: tagParts.join(' · '),
    eventId: ev.id,
    eventStatus: 'upcoming',
  };
}

function mapEventsToTimeline(
  events: readonly TimelineSourceEvent[],
  referenceTime: number = getReferenceTimestamp(),
): TimelineEventItem[] {
  const sorted = [...events].sort((a, b) => {
    const aTime = parseEventDate(a.date)?.getTime() ?? 0;
    const bTime = parseEventDate(b.date)?.getTime() ?? 0;
    return aTime - bTime;
  });

  return sorted.map((ev) => mapEventToTimelineEntry(ev, referenceTime));
}

/**
 * Menggabungkan linimasa tersimpan dengan seluruh pementasan di database
 * (baik pementasan yang akan dimulai maupun yang sudah selesai).
 * Momen komunitas manual dipertahankan, entri bertaut event diselaraskan dengan
 * data terbaru, dan entri event yang sudah dihapus dari DB dibersihkan.
 */
export function mergeTimelineWithEvents(
  savedTimeline: readonly TimelineEventItem[],
  events: readonly TimelineSourceEvent[],
  referenceTime: number = getReferenceTimestamp(),
): TimelineEventItem[] {
  const eventById = new Map(events.map((ev) => [ev.id, ev]));

  const syncedSaved: TimelineEventItem[] = [];
  const seenEventIds = new Set<string>();

  for (const item of savedTimeline) {
    const linkedId = item.eventId || (item.id && eventById.has(item.id) ? item.id : undefined);
    if (!linkedId) {
      syncedSaved.push(item);
      continue;
    }

    const matchedEvent = eventById.get(linkedId);
    if (!matchedEvent) {
      // Hapus entri bertaut pementasan yang sudah dihapus dari tabel events
      continue;
    }

    if (seenEventIds.has(matchedEvent.id)) continue;
    seenEventIds.add(matchedEvent.id);
    syncedSaved.push(mapEventToTimelineEntry(matchedEvent, referenceTime));
  }

  const additions = mapEventsToTimeline(events, referenceTime).filter(
    (item) => !item.eventId || !seenEventIds.has(item.eventId),
  );

  return [...syncedSaved, ...additions];
}

/**
 * Menyelesaikan daftar linimasa publik yang konsisten dengan fallback ke
 * DEFAULT_TIMELINE yang sudah digabungkan dengan data pementasan.
 */
export function resolvePublicTimeline(
  timelineEvents: readonly TimelineEventItem[] | undefined,
  events: readonly TimelineSourceEvent[] = [],
  referenceTime: number = getReferenceTimestamp(),
): TimelineEventItem[] {
  if (timelineEvents && timelineEvents.length > 0) {
    return [...timelineEvents];
  }
  if (events.length > 0) {
    const merged = mergeTimelineWithEvents(DEFAULT_TIMELINE, events, referenceTime);
    if (merged.length > 0) return merged;
  }
  return DEFAULT_TIMELINE;
}

/**
 * Mengindeks daftar pementasan berdasarkan ID untuk resolusi tautan linimasa dalam O(1).
 */
export function buildTimelineEventMap<
  T extends Pick<EventItem, 'id' | 'slug' | 'title'>,
>(events: readonly T[]): Map<string, T> {
  return new Map(events.map((ev) => [ev.id, ev]));
}

/**
 * Mengembalikan URL detail pementasan apabila entri linimasa terhubung dengan event yang valid.
 */
export function getTimelineEventHref(
  item: TimelineEventItem,
  eventsById: ReadonlyMap<string, Pick<EventItem, 'id' | 'slug' | 'title'>>,
): string | null {
  if (!item.eventId) return null;
  const matched = eventsById.get(item.eventId);
  return matched ? `/events/${getEventSlug(matched)}` : null;
}

/**
 * Mengambil entri linimasa / sejarah dari Supabase Storage (global/history.json)
 * yang otomatis disinkronkan dengan seluruh data pementasan.
 */
export async function getGlobalHistory(
  preloadedEvents?: readonly TimelineSourceEvent[],
  referenceTime: number = getReferenceTimestamp(),
): Promise<TimelineEventItem[]> {
  if (!getConfiguredSupabaseUrl()) {
    if (preloadedEvents && preloadedEvents.length > 0) {
      return mapEventsToTimeline(preloadedEvents, referenceTime);
    }
    return DEFAULT_TIMELINE;
  }

  const cached = await historyCache.get('global-history', async () => {
    const res = await fetchPublicStorageJson<TimelineEventItem[]>(
      'global/history.json',
      CONFIG_FETCH_TIMEOUT_MS
    );

    let sourceEvents: readonly TimelineSourceEvent[] = preloadedEvents ?? [];
    let eventsFetchFailed = false;

    if (preloadedEvents === undefined) {
      try {
        const { data: events, error } = await supabase
          .from('events')
          .select('id, title, slug, creator, date, end_date, status, description')
          .order('date', { ascending: true });

        if (error && isSupabaseTransportError(error)) {
          eventsFetchFailed = true;
        } else if (events) {
          sourceEvents = events;
        }
      } catch {
        eventsFetchFailed = true;
      }
    }

    if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
      const merged = eventsFetchFailed
        ? res.data
        : mergeTimelineWithEvents(res.data, sourceEvents, referenceTime);
      return { value: merged.length > 0 ? merged : DEFAULT_TIMELINE, ok: true };
    }

    const mappedFromEvents = mapEventsToTimeline(sourceEvents, referenceTime);
    if (mappedFromEvents.length > 0) {
      return {
        value: mappedFromEvents,
        ok: preloadedEvents !== undefined ? res.ok : !eventsFetchFailed,
      };
    }

    if (!res.ok || eventsFetchFailed) {
      return { value: DEFAULT_TIMELINE, ok: false };
    }

    return { value: DEFAULT_TIMELINE, ok: true };
  });

  return cached ?? DEFAULT_TIMELINE;
}
