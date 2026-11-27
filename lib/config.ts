import type { EventItem } from '@/lib/types';
import {
  createTimedCache,
  fetchPublicStorageJson,
  getConfiguredSupabaseUrl,
  isSupabaseTransportError,
} from '@/lib/public-cache';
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
}

export const DEFAULT_CONFIG: GlobalConfig = {
  instagram: 'teaterdekik',
  youtube: 'https://youtube.com/@teaterdekik',
  tiktok: 'teaterdekik',
  whatsapp: '6281234567890',
  email: 'teaterdekik@gmail.com',
  bankName: 'Bank BRI',
  bankAccountNumber: '1234 5678 9012 3456',
  bankAccountHolder: 'Teater Dekik',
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
    desc: 'Menggelar lakon perdana di panggung alternatif. Mengasah kemampuan keaktoran, penyutradaraan, dan penataan panggung sebagai karya orisinal pertama Teater Dekik.',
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
 * Mengatur ulang cache in-memory konfigurasi global dan linimasa (berguna untuk pengujian).
 */
export function resetGlobalConfigCache(): void {
  configCache.reset();
  historyCache.reset();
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

function mapEventsToTimeline(
  events: Array<Pick<EventItem, 'id' | 'title' | 'creator' | 'date' | 'description'>>
): TimelineEventItem[] {
  return events.map((ev) => {
    let year = '2026';
    if (ev.date) {
      const d = new Date(ev.date);
      if (!isNaN(d.getFullYear())) year = d.getFullYear().toString();
    }
    return {
      id: ev.id,
      year,
      title: ev.title,
      desc: ev.description || `Pementasan karya ${ev.creator || 'Teater Dekik'}.`,
      tag: ev.creator ? `Karya: ${ev.creator}` : 'Pementasan',
      eventId: ev.id,
    };
  });
}

/**
 * Mengambil entri linimasa / sejarah dari Supabase Storage (global/history.json).
 * Menerima `preloadedEvents` agar tidak menjalankan kueri tabel `events` ganda saat fallback.
 */
export async function getGlobalHistory(
  preloadedEvents?: Array<Pick<EventItem, 'id' | 'title' | 'creator' | 'date' | 'description'>>
): Promise<TimelineEventItem[]> {
  if (!getConfiguredSupabaseUrl()) {
    return preloadedEvents && preloadedEvents.length > 0
      ? mapEventsToTimeline(preloadedEvents)
      : DEFAULT_TIMELINE;
  }

  const cached = await historyCache.get('global-history', async () => {
    const res = await fetchPublicStorageJson<TimelineEventItem[]>(
      'global/history.json',
      CONFIG_FETCH_TIMEOUT_MS
    );

    if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
      return { value: res.data, ok: true };
    }

    if (preloadedEvents && preloadedEvents.length > 0) {
      return { value: mapEventsToTimeline(preloadedEvents), ok: res.ok };
    }

    if (!res.ok) {
      return { value: DEFAULT_TIMELINE, ok: false };
    }

    try {
      const { data: events, error } = await supabase
        .from('events')
        .select('id, title, creator, date, description')
        .order('date', { ascending: true });

      if (error && isSupabaseTransportError(error)) {
        return { value: DEFAULT_TIMELINE, ok: false };
      }

      if (events && events.length > 0) {
        return { value: mapEventsToTimeline(events), ok: true };
      }
    } catch {
      return { value: DEFAULT_TIMELINE, ok: false };
    }

    return { value: DEFAULT_TIMELINE, ok: true };
  });

  return cached ?? DEFAULT_TIMELINE;
}
