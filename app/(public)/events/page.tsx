import { EventsClient } from '@/app/(public)/events/_components/events-client';
import { getCachedEventPosterUrls, getCachedPublicEvents } from '@/lib/public-data';
import { getReferenceTimestamp, isPublicEventUpcoming } from '@/lib/public-events';

export const revalidate = 60;

export const metadata = {
  title: 'Jadwal Pementasan — Teater Dekik',
  description:
    'Lihat seluruh pementasan Teater Dekik, dengan jadwal yang tiketnya tersedia ditampilkan paling awal.',
  alternates: { canonical: '/events' },
};

export default async function EventsPage() {
  const referenceTime = getReferenceTimestamp();
  const events = await getCachedPublicEvents();
  const upcomingEvents = events.filter((ev) => isPublicEventUpcoming(ev, referenceTime));
  const posterUrls = await getCachedEventPosterUrls(upcomingEvents);

  return (
    <EventsClient
      events={events}
      posterUrls={posterUrls}
      referenceTime={referenceTime}
    />
  );
}
