import { notFound } from 'next/navigation';
import { EventDetailClient } from '@/app/(public)/events/[slug]/_components/event-detail-client';
import { getEventPosterUrl } from '@/lib/assets';
import { findActiveTiersByEventId, findEventBySlug } from '@/lib/events-server';
import { getCachedEventDetailExtras } from '@/lib/public-data';
import { getGlobalConfig } from '@/lib/config';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await findEventBySlug(slug);
  if (!event) return { title: 'Pementasan Tidak Ditemukan' };
  const title = `${event.title} — Teater Dekik`;
  const description = event.description || `Detail pementasan ${event.title} oleh Teater Dekik.`;
  const posterUrl = getEventPosterUrl(event.id);
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: posterUrl ? [{ url: posterUrl }] : undefined,
    },
  };
}

export default async function EventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await findEventBySlug(slug);
  if (!event) notFound();

  const [tiers, extras, config] = await Promise.all([
    findActiveTiersByEventId(event.id),
    getCachedEventDetailExtras(event.id),
    getGlobalConfig(),
  ]);

  return (
    <EventDetailClient
      event={event}
      tiers={tiers}
      cast={extras.cast}
      posterUrl={extras.posterUrl}
      sponsors={extras.sponsors}
      merchandise={extras.merchandise}
      config={config}
    />
  );
}
