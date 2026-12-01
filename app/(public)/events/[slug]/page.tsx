import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { EventDetailClient } from '@/app/(public)/events/[slug]/_components/event-detail-client';
import { getEventSlug } from '@/lib/assets';
import { findActiveTiersByEventId, findEventBySlug } from '@/lib/events-server';
import { getCachedEventDetailExtras, getCachedEventPosterUrls } from '@/lib/public-data';
import { getGlobalConfig } from '@/lib/config';
import { getReferenceTimestamp } from '@/lib/public-events';
import { getSiteUrl, serializeJsonLd } from '@/lib/site';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await findEventBySlug(slug);
  if (!event) return { title: 'Pementasan Tidak Ditemukan — Teater Dekik' };
  const canonicalPath = `/events/${getEventSlug(event)}`;
  const title = `${event.title} — Teater Dekik`;
  const description = event.description || `Detail pementasan ${event.title} oleh Teater Dekik.`;
  const posterMap = await getCachedEventPosterUrls([event]);
  const posterUrl = posterMap[event.id] || '';
  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title,
      description,
      url: canonicalPath,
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

  const siteUrl = getSiteUrl();
  const eventUrl = `${siteUrl}/events/${getEventSlug(event)}`;
  const eventJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TheaterEvent',
    name: event.title,
    description: event.description || `Pementasan ${event.title} oleh Teater Dekik.`,
    startDate: event.date || undefined,
    endDate: event.end_date || undefined,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    url: eventUrl,
    image: extras.posterUrl ? [extras.posterUrl] : [`${siteUrl}/logo.png`],
    location: event.location
      ? {
          '@type': 'Place',
          name: event.location,
        }
      : undefined,
    organizer: {
      '@type': 'PerformingGroup',
      name: 'Teater Dekik',
      url: siteUrl,
    },
    offers:
      tiers.length > 0
        ? tiers.map((tier) => ({
            '@type': 'Offer',
            name: tier.name,
            price: tier.price,
            priceCurrency: 'IDR',
            availability:
              (tier.available_quota ?? 0) > 0
                ? 'https://schema.org/InStock'
                : 'https://schema.org/SoldOut',
            url: `${eventUrl}/checkout`,
          }))
        : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(eventJsonLd) }}
      />
      <EventDetailClient
        event={event}
        tiers={tiers}
        cast={extras.cast}
        posterUrl={extras.posterUrl}
        sponsors={extras.sponsors}
        merchandise={extras.merchandise}
        config={config}
        referenceTime={getReferenceTimestamp()}
      />
    </>
  );
}
