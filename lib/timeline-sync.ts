import { supabase } from '@/lib/supabase';
import {
  DEFAULT_TIMELINE,
  mergeTimelineWithEvents,
  type TimelineEventItem,
  type TimelineSourceEvent,
} from '@/lib/config';
import { getReferenceTimestamp } from '@/lib/public-events';

/**
 * Mengambil berkas linimasa sejarah dari Supabase Storage (global/history.json).
 * Mengembalikan salinan DEFAULT_TIMELINE bila berkas belum tersedia.
 */
export async function readStoredTimeline(): Promise<TimelineEventItem[]> {
  try {
    const { data, error } = await supabase.storage
      .from('assets')
      .download('global/history.json');

    if (!error && data) {
      const text = await data.text();
      const parsed = JSON.parse(text) as TimelineEventItem[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback ke DEFAULT_TIMELINE bila history.json belum tersedia atau tidak valid
  }
  return [...DEFAULT_TIMELINE];
}

/**
 * Menyimpan daftar linimasa sejarah ke Supabase Storage (global/history.json).
 */
export async function writeStoredTimeline(nextList: TimelineEventItem[]): Promise<void> {
  const file = new Blob([JSON.stringify(nextList, null, 2)], {
    type: 'application/json',
  });
  const { error } = await supabase.storage
    .from('assets')
    .upload('global/history.json', file, {
      upsert: true,
      cacheControl: '300',
    });

  if (error) {
    throw error;
  }
}

/**
 * Menyelaraskan berkas global/history.json dengan seluruh pementasan terbaru di public.events
 * (baik pementasan yang akan dimulai maupun yang sudah selesai) tanpa menghapus momen manual.
 */
export async function syncGlobalHistoryWithEvents(
  preloadedEvents?: readonly TimelineSourceEvent[],
  referenceTime: number = getReferenceTimestamp(),
): Promise<TimelineEventItem[]> {
  let sourceEvents = preloadedEvents;
  if (sourceEvents === undefined) {
    const { data, error } = await supabase
      .from('events')
      .select('id, title, slug, creator, date, end_date, status, description')
      .order('date', { ascending: true });

    if (error) {
      throw error;
    }
    sourceEvents = (data as TimelineSourceEvent[] | null) ?? [];
  }

  const baseTimeline = await readStoredTimeline();
  const merged = mergeTimelineWithEvents(baseTimeline, sourceEvents, referenceTime);
  await writeStoredTimeline(merged);
  return merged;
}
