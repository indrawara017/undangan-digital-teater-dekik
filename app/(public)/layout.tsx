import { Suspense } from 'react';
import { PublicNavbar, PublicFooter, PublicFooterContent } from '@/app/components/public';
import { DEFAULT_CONFIG } from '@/lib/config';
import { getEventSlug } from '@/lib/assets';
import { getCachedEventPosterUrls, getCachedPublicEvents } from '@/lib/public-data';
import {
  formatEventDateId,
  getReferenceTimestamp,
  isPublicEventReadyToOrder,
  orderPublicEvents,
} from '@/lib/public-events';

interface PublicNavbarContext {
  ticketHref: string;
  highlightTitle?: string;
  highlightImage?: string;
  highlightHref?: string;
  highlightDate?: string;
}

async function resolveNavbarContext(): Promise<PublicNavbarContext> {
  try {
    const events = await getCachedPublicEvents();
    const now = getReferenceTimestamp();
    const ordered = orderPublicEvents(events, now);
    const readyEvents = ordered.filter((event) =>
      isPublicEventReadyToOrder(event, now)
    );
    const highlight = readyEvents[0] ?? ordered[0];

    const ticketHref =
      readyEvents.length === 1 && readyEvents[0]?.title
        ? `/events/${getEventSlug(readyEvents[0])}/checkout`
        : '/events';

    const posterMap = highlight?.id
      ? await getCachedEventPosterUrls([highlight])
      : {};

    return {
      ticketHref,
      highlightTitle: highlight?.title,
      highlightImage: highlight?.id ? posterMap[highlight.id] : undefined,
      highlightHref: highlight ? `/events/${getEventSlug(highlight)}` : undefined,
      highlightDate: highlight?.date ? formatEventDateId(highlight.date) : undefined,
    };
  } catch {}

  return { ticketHref: '/events' };
}

async function PublicNavbarSlot() {
  const { ticketHref, highlightTitle, highlightImage, highlightHref, highlightDate } =
    await resolveNavbarContext();
  return (
    <PublicNavbar
      ticketHref={ticketHref}
      highlightTitle={highlightTitle}
      highlightImage={highlightImage}
      highlightHref={highlightHref}
      highlightDate={highlightDate}
    />
  );
}

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-stage-noir text-stage-noir-ink w-full max-w-full overflow-x-clip">
      <Suspense fallback={<PublicNavbar ticketHref="/events" />}>
        <PublicNavbarSlot />
      </Suspense>
      <main className="flex-1 w-full max-w-full overflow-x-clip">
        {children}
      </main>
      <Suspense fallback={<PublicFooterContent config={DEFAULT_CONFIG} />}>
        <PublicFooter />
      </Suspense>
    </div>
  );
}
