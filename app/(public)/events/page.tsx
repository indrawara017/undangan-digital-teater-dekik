import { EventsClient } from '@/app/(public)/events/_components/events-client';
import { getCachedEventPosterUrls, getCachedPublicEvents } from '@/lib/public-data';
import { getReferenceTimestamp } from '@/lib/public-events';

export const revalidate = 60;

export const metadata = {
  title: 'Jadwal Pementasan — Teater Dekik',
  description:
    'Lihat seluruh pementasan Teater Dekik, dengan jadwal yang tiketnya tersedia ditampilkan paling awal.',
  alternates: { canonical: '/events' },
};

export default async function EventsPage() {
  const events = await getCachedPublicEvents();
  const posterUrls = await getCachedEventPosterUrls(events);

  return (
    <EventsClient
      events={events}
      posterUrls={posterUrls}
      referenceTime={getReferenceTimestamp()}
    />
  );
}
