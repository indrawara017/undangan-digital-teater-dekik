import type { MetadataRoute } from 'next';
import { supabase } from '@/lib/supabase';
import { getEventSlug } from '@/lib/assets';
import { getSiteUrl } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${siteUrl}/events`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/merchandise`,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/galeri`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${siteUrl}/tentang`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${siteUrl}/keturunan`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${siteUrl}/faq`,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ];

  try {
    const [eventsRes, merchRes] = await Promise.all([
      supabase.from('events').select('title, slug, date, created_at'),
      supabase.from('merchandise').select('slug, created_at').eq('is_active', true),
    ]);

    const eventEntries: MetadataRoute.Sitemap = (eventsRes.data || [])
      .filter((ev) => Boolean(ev.title))
      .map((ev) => ({
        url: `${siteUrl}/events/${getEventSlug(ev)}`,
        lastModified: ev.created_at ? new Date(ev.created_at) : undefined,
        changeFrequency: 'weekly',
        priority: 0.85,
      }));

    const merchEntries: MetadataRoute.Sitemap = (merchRes.data || [])
      .filter((item) => Boolean(item.slug))
      .map((item) => ({
        url: `${siteUrl}/merchandise/${item.slug}`,
        lastModified: item.created_at ? new Date(item.created_at) : undefined,
        changeFrequency: 'weekly',
        priority: 0.75,
      }));

    return [...staticRoutes, ...eventEntries, ...merchEntries];
  } catch {
    return staticRoutes;
  }
}
