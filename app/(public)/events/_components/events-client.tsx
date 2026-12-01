'use client';

import Link from 'next/link';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { ArrowRight, Calendar, Clock, MapPin } from 'lucide-react';
import { getEventPosterUrl, getEventSlug } from '@/lib/assets';
import {
  formatEventDateId,
  formatEventTimeWib,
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

export function EventsClient({
  events,
  posterUrls,
  referenceTime,
}: {
  events: EventItem[];
  posterUrls?: Record<string, string>;
  referenceTime: number;
}) {
  const orderedEvents = orderPublicEvents(events, referenceTime);
  const activeEvents = orderedEvents.filter((ev) =>
    isPublicEventUpcoming(ev, referenceTime)
  );

  return (
    <div className="min-h-dvh">
      {/* Silo /whats-on Dark Season Header */}
      <section className="bg-stage-noir text-stage-noir-ink pt-28 sm:pt-36 pb-14 sm:pb-20 px-4 sm:px-8 border-b border-stage-noir-line">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div>
            <p className="text-micro font-mono tracking-[0.24em] text-primary uppercase mb-3">
              Musim Pementasan
            </p>
            <h1 className="text-[clamp(2rem,5.5vw,3.75rem)] font-extrabold uppercase tracking-tight leading-[0.95]">
              Naskah &amp;
              <br />
              <span className="font-serif-editorial italic font-normal lowercase">
                pementasan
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
            <span>Kisah Kami</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Upcoming Productions Detail List */}
      <section className="bg-paper text-paper-ink py-14 sm:py-20 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto">
          {activeEvents.length === 0 ? (
            <div className="py-20 text-center border-y border-paper-line space-y-3">
              <p className="text-paper-muted text-sm">
                Belum ada pementasan yang akan dimulai. Naskah berikutnya sedang berproses.
              </p>
              <Link
                href="/tentang#linimasa"
                className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-cobalt hover:underline"
              >
                <span>Buka Arsip Naskah</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {activeEvents.map((event, idx) => {
                const readyToOrder = isPublicEventReadyToOrder(event, referenceTime);
                const status = readyToOrder ? 'Tiket Tersedia' : 'Segera Hadir';
                const slug = getEventSlug(event);
                const dateText = formatEventDateId(event.date, 'Jadwal Segera');
                const timeText = formatEventTimeWib(event.date, false);
                const posterUrl = posterUrls
                  ? posterUrls[event.id]
                  : getEventPosterUrl(event.id);

                return (
                  <article
                    key={event.id}
                    className="flex flex-col border border-paper-line bg-paper p-5 sm:p-6 gap-5"
                  >
                    <Link
                      href={`/events/${slug}`}
                      aria-label={`Poster ${event.title}`}
                      className="group relative aspect-[9/16] w-full max-w-[240px] mx-auto shrink-0 bg-stage-noir overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                    >
                      <div className="absolute inset-0 flex items-center justify-center px-6 text-center pointer-events-none">
                        <span className="font-serif-editorial italic text-2xl text-stage-noir-muted/45">
                          {event.title}
                        </span>
                      </div>
                      {posterUrl && (
                        <OptimizedImage
                          src={posterUrl}
                          alt={event.title}
                          fill
                          withBlur
                          priority={idx < 3}
                          sizes="(max-width: 640px) 200px, 240px"
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          onError={(error) => {
                            error.currentTarget.style.display = 'none';
                          }}
                        />
                      )}
                    </Link>

                    <div className="flex-1 min-w-0 w-full space-y-4 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 text-micro font-mono uppercase tracking-[0.16em]">
                        <span
                          className={`px-2.5 py-0.5 font-semibold ${
                            readyToOrder
                              ? 'bg-cobalt text-paper'
                              : 'border border-cobalt/40 text-cobalt'
                          }`}
                        >
                          {status}
                        </span>
                      </div>

                      <div>
                        {event.creator && (
                          <p className="font-serif-editorial text-xl sm:text-2xl text-paper-muted leading-tight">
                            {event.creator}
                          </p>
                        )}
                        <h2 className="font-sans italic text-2xl sm:text-4xl font-semibold text-paper-ink leading-tight mt-0.5">
                          <Link
                            href={`/events/${slug}`}
                            className="hover:text-cobalt transition-colors"
                          >
                            {event.title}
                          </Link>
                        </h2>
                      </div>

                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-2 text-xs sm:text-sm text-paper-muted font-mono">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-cobalt" />
                          <span>{dateText}</span>
                        </span>
                        {timeText && (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-cobalt" />
                            <span>{timeText}</span>
                          </span>
                        )}
                        {event.location && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-cobalt" />
                            <span>{event.location}</span>
                          </span>
                        )}
                      </div>

                      {event.description && (
                        <p className="whitespace-pre-line text-sm text-paper-muted leading-relaxed">
                          {event.description}
                        </p>
                      )}

                      <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                        {readyToOrder && (
                          <Link
                            href={`/events/${slug}/checkout`}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-pill bg-cobalt text-paper text-xs font-semibold uppercase tracking-[0.14em] hover:bg-cobalt-hover transition-colors"
                          >
                            <span>Pesan Tiket</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                        <Link
                          href={`/events/${slug}`}
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-pill border border-paper-line text-xs font-semibold uppercase tracking-[0.14em] text-paper-ink hover:border-cobalt hover:text-cobalt transition-colors"
                        >
                          <span>Detail Lengkap</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        {event.spotify_url && (
                          <a
                            href={event.spotify_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Soundtrack Spotify"
                            className="inline-flex items-center gap-1.5 text-xs font-mono text-success-solid hover:underline"
                          >
                            <Spotify className="w-4 h-4" />
                            <span>Spotify</span>
                          </a>
                        )}
                        {event.youtube_url && (
                          <a
                            href={event.youtube_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Rekaman YouTube"
                            className="inline-flex items-center gap-1.5 text-xs font-mono text-danger-solid hover:underline"
                          >
                            <Youtube className="w-4 h-4" />
                            <span>YouTube</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
