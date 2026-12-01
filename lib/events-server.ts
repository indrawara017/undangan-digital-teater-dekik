import { cache } from 'react';
import { supabase } from '@/lib/supabase';
import { getEventSlug } from '@/lib/assets';
import {
  getCachedActiveMerchandise,
  getCachedPublicEvents,
  type PublicMerchandiseRecord,
} from '@/lib/public-data';
import type { EventItem, TicketTierItem } from '@/lib/types';

export type MerchandiseDetailRecord = PublicMerchandiseRecord;

export const findEventBySlug = cache(async (slug: string): Promise<EventItem | null> => {
  const events = await getCachedPublicEvents();
  return events.find((e) => e.slug === slug || getEventSlug(e.title) === slug) ?? null;
});

/**
 * Kuota tiket selalu diambil langsung (live per-request) agar informasi stok pada checkout akurat.
 */
export const findActiveTiersByEventId = cache(
  async (eventId: string): Promise<TicketTierItem[]> => {
    const { data } = await supabase
      .from('ticket_tiers')
      .select(
        'id, event_id, name, description, price, quota, available_quota, max_per_order, sales_start, sales_end, is_active, sort_order, created_at',
      )
      .eq('event_id', eventId)
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    return (data as TicketTierItem[] | null) ?? [];
  }
);

export const findMerchandiseBySlug = cache(
  async (slug: string): Promise<MerchandiseDetailRecord | null> => {
    const cachedProducts = await getCachedActiveMerchandise();
    const matched = cachedProducts.find((item) => item.slug === slug);
    if (matched) return matched;

    const { data } = await supabase
      .from('merchandise')
      .select(
        'id, name, slug, description, price, stock, category, image_url, image_urls, variants, event_id, is_featured, events ( id, title )'
      )
      .eq('slug', slug)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    return (data as MerchandiseDetailRecord | null) ?? null;
  }
);
