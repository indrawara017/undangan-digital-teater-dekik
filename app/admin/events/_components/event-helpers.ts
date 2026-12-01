import { supabase } from '@/lib/supabase';
import { slugifyText } from '@/lib/assets';
import {
  extractEventDateOnly,
  hasExplicitEventTime,
  parseEventDate,
} from '@/lib/public-events';
import { syncGlobalHistoryWithEvents } from '@/lib/timeline-sync';
import type { EventFormState } from './events-add';

export function validateEventForm(form: EventFormState): string | null {
  if (!form.title.trim()) {
    return 'Nama pementasan wajib diisi.';
  }

  if (form.status === 'upcoming') {
    if (!form.date.trim() || !parseEventDate(form.date)) {
      return 'Pilih tanggal mulai pementasan.';
    }
    if (!hasExplicitEventTime(form.date)) {
      return 'Isi jam mulai pementasan.';
    }
    if (form.end_date.trim()) {
      const startDateOnly = extractEventDateOnly(form.date);
      const endDateOnly = extractEventDateOnly(form.end_date);
      if (!endDateOnly || !parseEventDate(form.end_date)) {
        return 'Format tanggal selesai tidak valid.';
      }
      if (startDateOnly && endDateOnly < startDateOnly) {
        return 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.';
      }
    }
    return null;
  }

  if (!form.date.trim() || !parseEventDate(form.date)) {
    return 'Pilih tanggal pelaksanaan pementasan yang sudah selesai.';
  }

  return null;
}

export async function resolveUniqueEventSlug(
  rawSlug: string,
  excludeId?: string,
): Promise<string> {
  const baseSlug = slugifyText(rawSlug) || `pementasan-${Date.now()}`;
  const { data: existing } = await supabase
    .from('events')
    .select('id, slug')
    .ilike('slug', `${baseSlug}%`);

  const taken = new Set(
    (existing || [])
      .filter(
        (row: { id: string; slug: string | null }) =>
          row.id !== excludeId && Boolean(row.slug),
      )
      .map((row: { slug: string | null }) => row.slug as string),
  );

  if (!taken.has(baseSlug)) return baseSlug;
  let suffix = 2;
  while (taken.has(`${baseSlug}-${suffix}`)) {
    suffix += 1;
  }
  return `${baseSlug}-${suffix}`;
}

export async function removeEventStorageFolder(eventId: string) {
  const collectPaths = async (prefix: string): Promise<string[]> => {
    const { data: items } = await supabase.storage
      .from('assets')
      .list(prefix, { limit: 200 });
    if (!items || items.length === 0) return [];
    const paths: string[] = [];
    for (const item of items) {
      const fullPath = `${prefix}/${item.name}`;
      if (item.id === null) {
        paths.push(...(await collectPaths(fullPath)));
      } else {
        paths.push(fullPath);
      }
    }
    return paths;
  };

  try {
    const filesToRemove = await collectPaths(eventId);
    if (filesToRemove.length > 0) {
      await supabase.storage.from('assets').remove(filesToRemove);
    }
  } catch (storageErr) {
    console.warn('Storage cleanup notice:', storageErr);
  }
}

export async function syncLinimasaSafely(): Promise<boolean> {
  try {
    await syncGlobalHistoryWithEvents();
    return true;
  } catch (syncErr) {
    console.warn('Timeline auto-sync notice:', syncErr);
    return false;
  }
}
