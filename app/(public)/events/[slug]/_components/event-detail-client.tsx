'use client';

import { useState } from 'react';
import Link from 'next/link';
import { OptimizedImage } from '@/components/ui/optimized-image';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Ticket,
  X,
} from 'lucide-react';
import { Youtube, Spotify } from '@/app/components/icons/SocialIcons';
import {
  getEventSlug,
  getMerchandiseImageUrl,
  getSpotifyEmbedUrl,
} from '@/lib/assets';
import type { GlobalConfig } from '@/lib/config';
import {
  formatEventDateRangeId,
  formatEventTimeWib,
  isPublicEventUpcoming,
} from '@/lib/public-events';
import type {
  EventItem,
  MemberItem,
  MerchandiseItem,
  SponsorItem,
  TicketTierItem,
} from '@/lib/types';
import { EditorialCastSection, type EditorialCastMember } from './editorial-cast-section';

export type { SponsorItem };
export type CastMemberItem = EditorialCastMember;

interface EventDetailClientProps {
  event: EventItem;
  tiers: TicketTierItem[];
  cast?: CastMemberItem[];
  members?: Array<MemberItem & { role?: string; photoUrl?: string }>;
  posterUrl: string | null;
  sponsors?: SponsorItem[];
  merchandise?: MerchandiseItem[];
  config?: GlobalConfig;
  referenceTime?: number;
}

function formatPrice(price: number) {
  if (!price || price === 0) return 'Gratis';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price);
}

function getYouTubeEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const regExp =
    /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11
    ? `https://www.youtube.com/embed/${match[2]}`
    : null;
}

export function EventDetailClient({
  event,
  tiers,
  cast,
  members,
  posterUrl,
  sponsors = [],
  merchandise = [],
  config,
  referenceTime = 0,
}: EventDetailClientProps) {
  const [imgError, setImgError] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [synopsisExpanded, setSynopsisExpanded] = useState(false);

  const upcoming = isPublicEventUpcoming(event, referenceTime);
  const embedUrl = getYouTubeEmbedUrl(event.youtube_url);
  const spotifyEmbed = getSpotifyEmbedUrl(event.spotify_url);
  const [activeMediaTab, setActiveMediaTab] = useState<'video' | 'audio'>(() =>
    embedUrl ? 'video' : 'audio'
  );
  const hasTiers = tiers.length > 0;
  const hasBothMedia = Boolean(embedUrl && spotifyEmbed);
  const dateLabel = formatEventDateRangeId(event.date, event.end_date);
  const timeLabel = upcoming ? formatEventTimeWib(event.date, true) : '';
  const hasLongSynopsis = (event.description?.length || 0) > 320;
  const eventSlug = getEventSlug(event);

  const castList: CastMemberItem[] =
    cast && cast.length > 0
      ? cast
      : (members || []).map((m) => ({
          id: m.id || m.name,
          name: m.name,
          role: m.position || m.role || 'Pemeran',
          photoUrl: m.photo_url || m.photoUrl || '',
        }));

  const marqueeText = `${event.title.toUpperCase()} · ${event.location ? event.location.toUpperCase() : 'TEATER DEKIK'} · `;

  return (
    <div className="min-h-dvh">
      {/* Silo /show Top Hero Banner */}
      <section className="relative bg-stage-noir text-stage-noir-ink pt-24 sm:pt-32 pb-12 sm:pb-16 px-4 sm:px-8 overflow-hidden border-b border-stage-noir-line">
        {posterUrl && !imgError && (
          <OptimizedImage
            src={posterUrl}
            alt=""
            aria-hidden="true"
            fill
            sizes="384px"
            className="object-cover opacity-20 blur-md scale-105 pointer-events-none"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-b from-stage-noir/85 via-stage-noir/65 to-stage-noir pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-6xl mx-auto">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-stage-noir-muted hover:text-stage-noir-ink transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Semua Pementasan</span>
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              {event.creator && (
                <p className="font-serif-editorial text-2xl sm:text-4xl text-stage-noir-ink leading-none">
                  Karya {event.creator}
                </p>
              )}
              <h1 className="font-sans italic text-[clamp(2rem,6vw,4.5rem)] font-normal tracking-tight leading-[0.98] mt-1 break-words">
                {event.title}
              </h1>
              {event.director && (
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-stage-noir-muted mt-3">
                  Sutradara &middot; {event.director}
                </p>
              )}
            </div>

            {hasTiers && upcoming && (
              <Link
                href={`/events/${eventSlug}/checkout`}
                className="inline-flex w-fit items-center gap-2 px-6 py-3 bg-primary text-primary-foreground text-xs font-semibold uppercase tracking-[0.16em] hover:bg-primary-strong transition-colors shrink-0"
              >
                <Ticket className="w-4 h-4" />
                <span>Pesan Tiket</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Kinetic Show Title Ticker (Silo Motif) */}
      <div className="bg-paper text-paper-ink border-b border-paper-line py-2.5 overflow-hidden select-none">
        <div className="editorial-marquee-track text-xl sm:text-3xl font-extrabold uppercase tracking-tight">
          {[0, 1, 2, 3].map((idx) => (
            <span key={idx} className="whitespace-nowrap pr-6">
              {marqueeText}
            </span>
          ))}
        </div>
      </div>

      {/* Main Playbill, Hairline Metadata & Ticket Tiers */}
      <section className="bg-stage-noir text-stage-noir-ink py-12 sm:py-16 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Poster + Hairline Metadata Ledger */}
          <div className="lg:col-span-5 space-y-6">
            <div
              onClick={() => posterUrl && !imgError && setZoomedImage(posterUrl)}
              className={`relative aspect-[9/16] w-full max-w-[260px] sm:max-w-[290px] lg:max-w-[310px] mx-auto bg-stage-noir-surface border border-stage-noir-line overflow-hidden ${
                posterUrl && !imgError ? 'cursor-zoom-in' : ''
              }`}
            >
              {posterUrl && !imgError ? (
                <OptimizedImage
                  src={posterUrl}
                  alt={event.title}
                  fill
                  withBlur
                  sizes="(max-width: 640px) 260px, 310px"
                  className="object-cover"
                  priority
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
                  <p className="font-serif-editorial italic text-2xl text-stage-noir-muted">
                    {event.title}
                  </p>
                </div>
              )}
              {!upcoming && (
                <div className="absolute top-3 right-3 px-2.5 py-1 bg-stage-noir text-stage-noir-ink border border-stage-noir-line text-nano font-mono uppercase tracking-[0.16em]">
                  Arsip
                </div>
              )}
            </div>

            <dl className="border-y border-stage-noir-line divide-y divide-stage-noir-line text-sm">
              <div className="py-3 flex flex-wrap sm:flex-nowrap justify-between gap-2 sm:gap-4">
                <dt className="text-micro font-mono uppercase tracking-[0.16em] text-stage-noir-muted shrink-0">
                  Tanggal
                </dt>
                <dd className="text-right font-medium break-words">{dateLabel}</dd>
              </div>
              {timeLabel && (
                <div className="py-3 flex flex-wrap sm:flex-nowrap justify-between gap-2 sm:gap-4">
                  <dt className="text-micro font-mono uppercase tracking-[0.16em] text-stage-noir-muted shrink-0">
                    Waktu
                  </dt>
                  <dd className="text-right font-mono">{timeLabel}</dd>
                </div>
              )}
              {event.location && (
                <div className="py-3 flex flex-wrap sm:flex-nowrap justify-between gap-2 sm:gap-4 items-center">
                  <dt className="text-micro font-mono uppercase tracking-[0.16em] text-stage-noir-muted shrink-0">
                    Lokasi
                  </dt>
                  <dd className="text-right min-w-0 break-words">
                    <span>{event.location}</span>
                    {event.gmaps_url && (
                      <a
                        href={event.gmaps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 ml-2 text-primary hover:underline text-xs"
                      >
                        <span>Peta</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Gorki Long-Form Essay Synopsis & Ruled Ticket Tiers */}
          <div className="lg:col-span-7 flex flex-col gap-10">
            {event.description && (
              <div>
                <p className="text-micro font-mono uppercase tracking-[0.22em] text-primary mb-3">
                  Sinopsis &amp; Catatan Produksi
                </p>
                <p
                  className={`font-serif-editorial text-xl sm:text-2xl text-stage-noir-ink/90 leading-relaxed whitespace-pre-line ${
                    hasLongSynopsis && !synopsisExpanded ? 'line-clamp-6' : ''
                  }`}
                >
                  {event.description}
                </p>
                {hasLongSynopsis && (
                  <button
                    type="button"
                    onClick={() => setSynopsisExpanded((prev) => !prev)}
                    className="mt-3 text-xs font-mono uppercase tracking-[0.16em] text-primary hover:underline cursor-pointer"
                  >
                    {synopsisExpanded ? 'Tampilkan ringkas' : 'Baca selengkapnya'}
                  </button>
                )}
              </div>
            )}

            {hasTiers && upcoming && (
              <div id="tiket" className="space-y-4">
                <p className="text-micro font-mono uppercase tracking-[0.22em] text-stage-noir-muted">
                  Kategori Tiket
                </p>
                <div className="border-y border-stage-noir-line divide-y divide-stage-noir-line">
                  {tiers.map((tier) => {
                    const soldOut = tier.available_quota <= 0;
                    return (
                      <div
                        key={tier.id}
                        className={`py-4 flex items-center justify-between gap-4 ${
                          soldOut ? 'opacity-45' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-base font-semibold text-stage-noir-ink">
                            {tier.name}
                          </p>
                          <p className="text-xs font-mono text-stage-noir-muted mt-0.5 truncate">
                            {tier.description
                              ? `${tier.description} · Sisa ${tier.available_quota}`
                              : `Tersisa ${tier.available_quota} dari ${tier.quota} kursi`}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-lg sm:text-xl font-bold font-mono text-stage-noir-ink">
                            {formatPrice(tier.price)}
                          </p>
                          {soldOut && (
                            <p className="text-nano font-mono text-danger uppercase tracking-wider mt-0.5">
                              Habis
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Link
                  href={`/events/${eventSlug}/checkout`}
                  className="flex items-center justify-center gap-2 w-full px-6 py-4 bg-primary text-primary-foreground text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] hover:bg-primary-strong transition-colors"
                >
                  <Ticket className="w-4 h-4" />
                  <span>Pesan Tiket Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}

            {upcoming && event.youtube_url && !embedUrl && (
              <a
                href={event.youtube_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-primary hover:underline self-start"
              >
                <Youtube className="w-4 h-4" />
                <span>Tonton Cuplikan di YouTube</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Silo Duotone Forest Cast Split */}
      <EditorialCastSection
        castList={castList}
        onZoomImage={(url) => {
          if (url) setZoomedImage(url);
        }}
      />

      {/* Media & Official Merchandise Band on Crisp Paper */}
      {(embedUrl || spotifyEmbed || (merchandise && merchandise.length > 0)) && (
        <section className="bg-paper text-paper-ink py-14 sm:py-20 px-4 sm:px-8 space-y-16">
          {(embedUrl || spotifyEmbed) && (
            <div className="max-w-5xl mx-auto">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-paper-line pb-4 mb-8">
                <div>
                  <p className="text-micro font-mono uppercase tracking-[0.22em] text-cobalt">
                    Rekam Jejak
                  </p>
                  <h2 className="font-serif-editorial text-3xl sm:text-4xl font-normal tracking-tight mt-1">
                    {hasBothMedia
                      ? 'Rekaman & Musik Pementasan'
                      : embedUrl
                        ? 'Rekaman Pementasan'
                        : 'Soundtrack Pementasan'}
                  </h2>
                </div>

                {hasBothMedia && (
                  <div
                    role="tablist"
                    aria-label="Pilih jenis media pementasan"
                    className="inline-flex items-center gap-2"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeMediaTab === 'video'}
                      onClick={() => setActiveMediaTab('video')}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                        activeMediaTab === 'video'
                          ? 'bg-stage-noir text-stage-noir-ink border-stage-noir'
                          : 'border-paper-line text-paper-muted hover:text-paper-ink'
                      }`}
                    >
                      <Youtube className="w-3.5 h-3.5" />
                      <span>Video</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeMediaTab === 'audio'}
                      onClick={() => setActiveMediaTab('audio')}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                        activeMediaTab === 'audio'
                          ? 'bg-stage-noir text-stage-noir-ink border-stage-noir'
                          : 'border-paper-line text-paper-muted hover:text-paper-ink'
                      }`}
                    >
                      <Spotify className="w-3.5 h-3.5" />
                      <span>Soundtrack</span>
                    </button>
                  </div>
                )}
              </div>

              {embedUrl && (!hasBothMedia || activeMediaTab === 'video') && (
                <div>
                  <div className="relative aspect-video bg-stage-noir overflow-hidden border border-paper-line">
                    <iframe
                      src={embedUrl}
                      title={`Penampilan ${event.title}`}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                  {event.youtube_url && (
                    <div className="flex justify-end mt-3">
                      <a
                        href={event.youtube_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-cobalt hover:underline"
                      >
                        <span>Buka di YouTube</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {spotifyEmbed && (!hasBothMedia || activeMediaTab === 'audio') && (
                <div>
                  <div className="border border-paper-line bg-stage-noir p-1">
                    <iframe
                      src={spotifyEmbed}
                      width="100%"
                      height="152"
                      frameBorder="0"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      className="w-full"
                    />
                  </div>
                  {event.spotify_url && (
                    <div className="flex justify-end mt-3">
                      <a
                        href={event.spotify_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-cobalt hover:underline"
                      >
                        <Spotify className="w-3.5 h-3.5" />
                        <span>Dengarkan di Spotify</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {merchandise && merchandise.length > 0 && (
            <div className="max-w-5xl mx-auto">
              <div className="flex items-end justify-between gap-4 border-b border-paper-line pb-4 mb-8">
                <div>
                  <p className="text-micro font-mono uppercase tracking-[0.22em] text-paper-muted">
                    Edisi Pementasan
                  </p>
                  <h2 className="font-serif-editorial text-3xl sm:text-4xl font-normal tracking-tight mt-1">
                    Merchandise Resmi
                  </h2>
                </div>
                <Link
                  href="/merchandise"
                  className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-cobalt hover:underline"
                >
                  <span>Semua koleksi</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8">
                {merchandise.map((item) => (
                  <Link
                    key={item.id}
                    href={`/merchandise/${item.slug}`}
                    className="group flex flex-col justify-between border-b border-paper-line pb-4"
                  >
                    <div className="relative aspect-square bg-stage-noir overflow-hidden mb-3">
                      <OptimizedImage
                        src={getMerchandiseImageUrl(item.image_url)}
                        alt={item.name}
                        fill
                        sizes="(max-width: 640px) 50vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <p className="text-nano font-mono uppercase tracking-[0.16em] text-paper-muted">
                      {item.category}
                    </p>
                    <div className="flex items-baseline justify-between gap-2 mt-1">
                      <h3 className="text-sm font-semibold text-paper-ink group-hover:text-cobalt line-clamp-1">
                        {item.name}
                      </h3>
                      <span className="font-mono text-xs sm:text-sm font-bold shrink-0">
                        {formatPrice(item.price)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Sponsors Strip */}
      {config?.showSponsors !== false && sponsors.length > 0 && (
        <section className="bg-stage-noir text-stage-noir-ink border-t border-stage-noir-line py-12 px-4 sm:px-8">
          <div className="max-w-5xl mx-auto">
            <p className="text-nano font-mono tracking-[0.28em] text-stage-noir-muted uppercase text-center mb-6">
              Didukung Oleh
            </p>
            <div className="flex flex-wrap items-center justify-center gap-10 sm:gap-14">
              {sponsors.map((sponsor, idx) => {
                const displayName = sponsor.displayName || sponsor.name.split('---')[0];
                return (
                  <div key={`${sponsor.name}-${idx}`} className="flex flex-col items-center gap-2">
                    <OptimizedImage
                      src={sponsor.url}
                      alt={`Sponsor ${displayName}`}
                      width={130}
                      height={44}
                      sizes="130px"
                      style={{ width: 'auto' }}
                      className="h-9 md:h-11 w-auto max-w-[130px] object-contain opacity-80"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    <span className="text-nano font-mono uppercase tracking-[0.16em] text-stage-noir-muted">
                      {displayName}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Zoomed Image Lightbox */}
      {zoomedImage && (
        <div
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-[120] bg-backdrop p-4 backdrop-blur-md flex items-center justify-center cursor-zoom-out"
        >
          <div
            className="relative max-w-2xl max-h-[88vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <OptimizedImage
              src={zoomedImage}
              alt="Pratinjau diperbesar"
              width={900}
              height={1200}
              sizes="(max-width: 768px) 95vw, 672px"
              className="max-w-full max-h-[85vh] w-auto h-auto object-contain border border-stage-noir-line"
            />
            <button
              type="button"
              aria-label="Tutup gambar"
              onClick={() => setZoomedImage(null)}
              className="absolute top-2 right-2 sm:-top-3 sm:-right-3 p-2 bg-stage-noir text-stage-noir-ink border border-stage-noir-line hover:bg-paper hover:text-paper-ink transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
