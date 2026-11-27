'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getEventPosterUrl, getEventSlug } from '@/lib/assets';
import {
  isPublicEventReadyToOrder,
  isPublicEventUpcoming,
  orderPublicEvents,
  type PublicEvent,
} from '@/lib/public-events';
import { Spotify, Youtube } from '@/app/components/icons/SocialIcons';

interface EventItem extends PublicEvent {
  title: string;
  creator?: string | null;
  location?: string | null;
  description?: string | null;
  spotify_url?: string | null;
  youtube_url?: string | null;
}

function formatDate(dateStr?: string | null) {
  if (!dateStr) return 'Segera';
  return new Date(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function EventsClient({
  events,
  referenceTime,
}: {
  events: EventItem[];
  referenceTime: number;
}) {
  const orderedEvents = orderPublicEvents(events, referenceTime);
  const activeEvents = orderedEvents.filter((ev) =>
    isPublicEventUpcoming(ev, referenceTime)
  );
  const pastEvents = orderedEvents.filter(
    (ev) => !isPublicEventUpcoming(ev, referenceTime)
  );

  const showcaseEvents = activeEvents.length > 0 ? activeEvents : orderedEvents;

  return (
    <div className="min-h-screen">
      {/* Silo /whats-on Dark Season Header */}
      <section className="bg-stage-noir text-stage-noir-ink pt-28 sm:pt-36 pb-14 sm:pb-20 px-4 sm:px-8 border-b border-stage-noir-line">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div>
            <p className="text-micro font-mono tracking-[0.24em] text-primary uppercase mb-3">
              Musim Pementasan
            </p>
            <h1 className="text-[clamp(2rem,5.5vw,3.75rem)] font-extrabold uppercase tracking-tight leading-[0.95]">
              Jadwal &amp;
              <br />
              <span className="font-serif-editorial italic font-normal lowercase">
                repertoar panggung
              </span>
            </h1>
            <p className="text-sm sm:text-base text-stage-noir-muted max-w-xl mt-5 leading-relaxed">
              Pilih pertunjukan untuk membaca sinopsis, melihat jajaran pemeran, dan memesan tiket resmi Teater Dekik.
            </p>
          </div>

          <Link
            href="/tentang"
            className="inline-flex w-fit items-center gap-2 px-6 py-2.5 rounded-pill border border-stage-noir-ink text-xs font-semibold uppercase tracking-[0.16em] text-stage-noir-ink hover:bg-paper hover:text-paper-ink transition-colors shrink-0"
          >
            <span>Tentang Komunitas</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Main Clean Editorial 2-Column Playbill Grid */}
      <section className="bg-paper text-paper-ink py-14 sm:py-20 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto">
          {orderedEvents.length === 0 ? (
            <div className="py-20 text-center border-y border-paper-line text-paper-muted text-sm">
              Belum ada pementasan yang dipublikasikan.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 md:gap-x-8 gap-y-10 sm:gap-y-14">
              {showcaseEvents.map((event) => {
                const readyToOrder = isPublicEventReadyToOrder(event, referenceTime);
                const upcoming = isPublicEventUpcoming(event, referenceTime);
                const status = readyToOrder
                  ? 'Tiket Tersedia'
                  : upcoming
                    ? 'Segera Hadir'
                    : 'Arsip';

                return (
                  <Link
                    key={event.id}
                    href={`/events/${getEventSlug(event)}`}
                    className="group flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                  >
                    <div className="relative aspect-[3/4] w-full bg-stage-noir overflow-hidden">
                      <div className="absolute inset-0 flex items-center justify-center px-6 text-center pointer-events-none">
                        <span className="font-serif-editorial italic text-2xl text-stage-noir-muted/45">
                          {event.title}
                        </span>
                      </div>
                      <img
                        src={getEventPosterUrl(event.id)}
                        alt={event.title}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        onError={(error) => {
                          error.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>

                    <div className="pt-4 sm:pt-5 text-center space-y-1.5">
                      <div className="flex items-center justify-center gap-2 text-micro font-mono uppercase tracking-[0.18em] text-cobalt">
                        <span>• {status}</span>
                        <span>· {formatDate(event.date)}</span>
                      </div>
                      {event.creator && (
                        <p className="font-serif-editorial text-xl sm:text-2xl text-paper-muted leading-none">
                          {event.creator}
                        </p>
                      )}
                      <h2 className="font-sans italic text-2xl sm:text-3xl font-semibold text-paper-ink group-hover:text-cobalt transition-colors leading-tight">
                        {event.title}
                      </h2>
                      {(event.location || event.spotify_url || event.youtube_url) && (
                        <div className="pt-1 flex items-center justify-center gap-3 text-xs text-paper-muted">
                          {event.location && <span>{event.location}</span>}
                          {event.spotify_url && (
                            <span title="Soundtrack Spotify" className="text-success-solid">
                              <Spotify className="w-3.5 h-3.5" />
                            </span>
                          )}
                          {event.youtube_url && (
                            <span title="Rekaman YouTube" className="text-danger-solid">
                              <Youtube className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Past Productions Archive Ledger (Gorki Style) */}
      {activeEvents.length > 0 && pastEvents.length > 0 && (
        <section
          aria-label="Arsip Pementasan Lampau"
          className="bg-paper text-cobalt border-t border-cobalt-line py-14 sm:py-20 px-4 sm:px-8"
        >
          <div className="max-w-6xl mx-auto">
            <h2 className="text-micro font-mono uppercase tracking-[0.24em] mb-6">
              Arsip Repertoar Lampau
            </h2>
            <div className="divide-y divide-cobalt-line border-y border-cobalt-line">
              {pastEvents.map((event) => (
                <Link
                  key={event.id}
                  href={`/events/${getEventSlug(event)}`}
                  className="py-4 grid grid-cols-1 md:grid-cols-[130px_minmax(0,1.5fr)_minmax(0,1fr)_auto] items-start md:items-center gap-2 md:gap-4 hover:opacity-80 transition-opacity"
                >
                  <span className="text-sm font-mono">{formatDate(event.date)}</span>
                  <span className="text-lg sm:text-xl font-sans italic">
                    {event.creator ? (
                      <span className="font-serif-editorial not-italic mr-2">
                        {event.creator}
                      </span>
                    ) : null}
                    {event.title}
                  </span>
                  <span className="text-sm truncate">{event.location || '-'}</span>
                  <span className="text-sm md:text-right inline-flex items-center md:justify-end gap-1 underline underline-offset-4">
                    <span>Detail</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
