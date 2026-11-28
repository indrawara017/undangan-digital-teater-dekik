"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import {
  getEventBackgroundUrl,
  getEventPosterUrl,
  getEventSlug,
  getMerchandiseImageUrl,
} from "@/lib/assets";
import {
  isPublicEventReadyToOrder,
  isPublicEventUpcoming,
  orderPublicEvents,
} from "@/lib/public-events";

import {
  buildTimelineEventMap,
  getTimelineEventHref,
  resolvePublicTimeline,
  type GlobalConfig,
  type TimelineEventItem,
} from "@/lib/config";
import type { EventItem, MerchandiseItem, SponsorItem } from "@/lib/types";

export type { SponsorItem };

interface HomeClientProps {
  events: EventItem[];
  config?: GlobalConfig;
  sponsorLogos?: string[];
  sponsors?: SponsorItem[];
  merchandise?: MerchandiseItem[];
  timelineEvents?: TimelineEventItem[];
  memberCount?: number;
  foundingYear?: string;
  referenceTime: number;
}

function formatDate(dateStr?: string | null) {
  if (!dateStr) return "Segera";
  try {
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function formatShortDate(dateStr?: string | null) {
  if (!dateStr) return "Segera";
  try {
    return new Date(dateStr).toLocaleDateString("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function formatTime(dateStr?: string | null) {
  if (!dateStr) return "19:30";
  try {
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return "19:30";
    return parsed.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "19:30";
  }
}

function formatPrice(price: number) {
  if (!price || price === 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(price);
}

function SponsorMarqueeTile({
  sponsor,
  isClone = false,
  className = "",
}: {
  sponsor: SponsorItem;
  isClone?: boolean;
  className?: string;
}) {
  const displayName = sponsor.displayName || sponsor.name.split("---")[0];
  return (
    <div
      aria-hidden={isClone ? "true" : undefined}
      className={`flex flex-col items-center gap-2.5 lg:gap-3 shrink-0 group ${className}`}
    >
      <div className="h-14 sm:h-16 lg:h-24 w-full flex items-center justify-center">
        <img
          src={sponsor.url}
          alt={isClone ? "" : `Sponsor ${displayName}`}
          loading="lazy"
          decoding="async"
          className="h-12 sm:h-14 lg:h-20 w-auto max-w-[130px] sm:max-w-[150px] lg:max-w-[180px] object-contain opacity-90 group-hover:opacity-100 transition-opacity"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      </div>
      <span className="text-nano lg:text-xs font-mono uppercase tracking-[0.16em] text-paper-muted text-center truncate w-full">
        {displayName}
      </span>
    </div>
  );
}

const HERO_VIDEO_WEBM_SRC = "/videos/hero-stage.webm?v=2";
const HERO_VIDEO_MP4_SRC = "/videos/hero-stage.mp4?v=2";
const HERO_BRAND_LATIN = "Teater Dekik";
const HERO_BRAND_JAVANESE = "꧋ꦠꦼꦲꦠꦼꦂ ꦢꦼꦏꦶꦏ꧀";

type ScriptKind = "latin" | "javanese";

interface HeroTypingState {
  script: ScriptKind;
  phase: "hold" | "erasing" | "typing";
  count: number;
}

function splitGraphemes(text: string): string[] {
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter("jv", { granularity: "grapheme" });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return text.match(/\P{M}\p{M}*/gu) ?? Array.from(text);
}

const HERO_BRAND_SCRIPTS: Record<ScriptKind, string[]> = {
  latin: splitGraphemes(HERO_BRAND_LATIN),
  javanese: splitGraphemes(HERO_BRAND_JAVANESE),
};

const HERO_HOLD_MS = 2400;
const HERO_ERASE_CHAR_MS = 55;
const HERO_TYPE_CHAR_MS = 85;
const HERO_PAUSE_AFTER_ERASE_MS = 160;

const INITIAL_HERO_TYPING_STATE: HeroTypingState = {
  script: "latin",
  phase: "hold",
  count: HERO_BRAND_SCRIPTS.latin.length,
};

function getHeroTypingDelayMs(state: HeroTypingState): number {
  if (state.phase === "hold") return HERO_HOLD_MS;
  if (state.phase === "erasing") return HERO_ERASE_CHAR_MS;
  return state.count === 0 ? HERO_PAUSE_AFTER_ERASE_MS : HERO_TYPE_CHAR_MS;
}

function advanceHeroTypingState(prev: HeroTypingState): HeroTypingState {
  const nextScript: ScriptKind = prev.script === "latin" ? "javanese" : "latin";

  if (prev.phase === "hold" || prev.phase === "erasing") {
    const nextCount = Math.max(0, prev.count - 1);
    return {
      script: nextCount === 0 ? nextScript : prev.script,
      phase: nextCount === 0 ? "typing" : "erasing",
      count: nextCount,
    };
  }

  const targetLength = HERO_BRAND_SCRIPTS[prev.script].length;
  const nextCount = Math.min(targetLength, prev.count + 1);

  return {
    script: prev.script,
    phase: nextCount >= targetLength ? "hold" : "typing",
    count: nextCount,
  };
}

const HERO_REDUCED_MOTION_STORAGE_KEY = "teater-dekik:hero-reduced-motion";
const HERO_REDUCED_MOTION_EVENT = "teater-dekik:hero-reduced-motion-change";

function subscribeHeroMotionPreference(callback: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getHeroVideoDisabledSnapshot() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getHeroVideoDisabledServerSnapshot() {
  return false;
}

function subscribeUserReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(HERO_REDUCED_MOTION_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(HERO_REDUCED_MOTION_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getUserReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(HERO_REDUCED_MOTION_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getUserReducedMotionServerSnapshot(): boolean {
  return false;
}

function syncHeroVideoPlayback(el: HTMLVideoElement | null, paused: boolean) {
  if (!el) return;
  el.defaultMuted = true;
  el.muted = true;
  if (paused) {
    if (!el.paused && typeof el.pause === "function") {
      el.pause();
    }
    return;
  }
  if (el.paused && typeof el.play === "function") {
    void el.play()?.catch?.(() => {});
  }
}

export function HomeClient({
  events,
  config,
  sponsorLogos = [],
  sponsors = [],
  merchandise = [],
  timelineEvents,
  memberCount = 0,
  foundingYear = "18 Juli 2010",
  referenceTime,
}: HomeClientProps) {
  const runwayRef = useRef<HTMLDivElement>(null);
  const orderedEvents = orderPublicEvents(events, referenceTime);
  const activeTimeline = resolvePublicTimeline(
    timelineEvents,
    events,
    referenceTime
  );
  const previewTimeline = activeTimeline.slice(0, 5);
  const timelineEventsById = buildTimelineEventMap(events);
  const featuredEvent = orderedEvents[0];
  const featuredEventReadyToOrder =
    featuredEvent && isPublicEventReadyToOrder(featuredEvent, referenceTime);

  const [heroImgStage, setHeroImgStage] = useState<"background" | "poster" | "none">(() =>
    featuredEvent ? "background" : "none"
  );
  const [heroVideoFailed, setHeroVideoFailed] = useState(false);
  const [heroTypingState, setHeroTypingState] = useState<HeroTypingState>(
    INITIAL_HERO_TYPING_STATE
  );
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeHeroMotionPreference,
    getHeroVideoDisabledSnapshot,
    getHeroVideoDisabledServerSnapshot
  );
  const userReducedMotion = useSyncExternalStore(
    subscribeUserReducedMotion,
    getUserReducedMotionSnapshot,
    getUserReducedMotionServerSnapshot
  );
  const isHeroVideoDisabled = prefersReducedMotion;
  const isHeroMotionReduced = prefersReducedMotion || userReducedMotion;
  const activeTypingState =
    !featuredEvent && !isHeroMotionReduced
      ? heroTypingState
      : INITIAL_HERO_TYPING_STATE;
  const isJavaneseHero = activeTypingState.script === "javanese";
  const visibleHeroText = HERO_BRAND_SCRIPTS[activeTypingState.script]
    .slice(0, activeTypingState.count)
    .join("");
  const isHeroTyping = activeTypingState.phase !== "hold";

  const toggleHeroMotionPreference = useCallback(() => {
    if (typeof window === "undefined") return;
    const next = !getUserReducedMotionSnapshot();
    try {
      window.localStorage.setItem(HERO_REDUCED_MOTION_STORAGE_KEY, next ? "1" : "0");
      window.dispatchEvent(new Event(HERO_REDUCED_MOTION_EVENT));
    } catch {
      // Abaikan jika browser memblokir localStorage
    }
  }, []);

  const handleHeroVideoRef = useCallback(
    (el: HTMLVideoElement | null) => {
      heroVideoRef.current = el;
      syncHeroVideoPlayback(el, isHeroMotionReduced);
    },
    [isHeroMotionReduced]
  );

  useEffect(() => {
    if (isHeroVideoDisabled || heroVideoFailed) return;
    syncHeroVideoPlayback(heroVideoRef.current, userReducedMotion);
  }, [isHeroVideoDisabled, heroVideoFailed, userReducedMotion]);

  useEffect(() => {
    if (featuredEvent || isHeroMotionReduced) return;
    const delay = getHeroTypingDelayMs(heroTypingState);
    const timer = window.setTimeout(() => {
      setHeroTypingState((prev) => advanceHeroTypingState(prev));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [featuredEvent, isHeroMotionReduced, heroTypingState]);

  const heroImageUrl =
    featuredEvent && heroImgStage === "background"
      ? getEventBackgroundUrl(featuredEvent.id)
      : featuredEvent && heroImgStage === "poster"
        ? getEventPosterUrl(featuredEvent.id)
        : null;

  const sponsorList: SponsorItem[] =
    sponsors && sponsors.length > 0
      ? sponsors
      : sponsorLogos.map((url, idx) => ({
        name: `sponsor-${idx}`,
        displayName: "Sponsor & Mitra",
        url,
      }));

  const currentYear = new Date(referenceTime).getFullYear();
  const foundingMarqueeYear =
    foundingYear.match(/\b(19|20)\d{2}\b/)?.[0] ?? foundingYear;
  const marqueePhrase = featuredEvent
    ? `TEATER DEKIK ${foundingMarqueeYear}—${currentYear} · ${featuredEvent.title.toUpperCase()} · BERSATU BERSAMA BERKARYA · `
    : `${foundingMarqueeYear} - ${currentYear} · BERSATU BERSAMA DAN TERUS BERKARYA · Teater dekik jaya · SMA NEGERI 1 KRAKSAAN · `;

  const scrollRunway = (direction: -1 | 1) => {
    const el = runwayRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * 380,
      behavior: isHeroMotionReduced ? "auto" : "smooth",
    });
  };

  return (
    <div className="flex flex-col w-full">
      {/* ===== 1. ABOVE-THE-FOLD: FULL-SCREEN HERO + MARQUEE COMBINED IN 100DVH ===== */}
      <div
        data-hero-motion={isHeroMotionReduced ? "reduced" : "calm"}
        className="min-h-[100dvh] w-full flex flex-col bg-stage-noir pb-14 lg:pb-0"
      >
        <section className="relative flex-1 min-h-0 w-full flex flex-col justify-between bg-stage-noir text-stage-noir-ink overflow-hidden pt-20 pb-5 sm:pb-6 px-4 sm:px-6 lg:px-8">
          <div
            className="absolute inset-0 overflow-hidden pointer-events-none"
            aria-hidden="true"
          >
            {heroImageUrl && (
              <img
                src={heroImageUrl}
                alt={featuredEvent?.title || "Teater Dekik"}
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover object-center opacity-70"
                onError={() => {
                  setHeroImgStage((prev) => (prev === "background" ? "poster" : "none"));
                }}
              />
            )}

            {!isHeroVideoDisabled && !heroVideoFailed && (
              <video
                ref={handleHeroVideoRef}
                poster={heroImageUrl || undefined}
                autoPlay={!isHeroMotionReduced}
                muted
                loop
                playsInline
                preload="auto"
                controls={false}
                disablePictureInPicture
                disableRemotePlayback
                aria-hidden="true"
                tabIndex={-1}
                onLoadedMetadata={(e) =>
                  syncHeroVideoPlayback(e.currentTarget, isHeroMotionReduced)
                }
                onLoadedData={(e) =>
                  syncHeroVideoPlayback(e.currentTarget, isHeroMotionReduced)
                }
                onCanPlay={(e) =>
                  syncHeroVideoPlayback(e.currentTarget, isHeroMotionReduced)
                }
                className={`h-full w-full object-cover object-center transform-gpu motion-reduce:hidden transition-opacity duration-500 ${
                  userReducedMotion ? "opacity-65" : "opacity-85"
                }`}
              >
                <source src={HERO_VIDEO_WEBM_SRC} type="video/webm" />
                <source
                  src={HERO_VIDEO_MP4_SRC}
                  type="video/mp4"
                  onError={() => setHeroVideoFailed(true)}
                />
              </video>
            )}
          </div>

          <div
            className="absolute inset-0 pointer-events-none bg-gradient-to-b from-stage-noir/60 via-stage-noir/20 to-stage-noir/80"
            aria-hidden="true"
          />

          {/* Subtle Editorial Top Strip */}
          <div className="relative z-10 flex items-center justify-between gap-3 text-nano font-mono uppercase tracking-[0.2em] text-stage-noir-muted">
            <span>{featuredEventReadyToOrder ? "Tiket Tersedia" : "Teater Dekik"}</span>
            <span>Jawa Timur · EST. {foundingYear}</span>
          </div>

          {/* Center Interactive Typographic Lockup (Fluid Responsive Scale) */}
          <div className="relative z-10 max-w-5xl mx-auto w-full text-center my-auto py-4 sm:py-8 px-2 drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)]">
            <Link
              href={
                featuredEvent
                  ? `/events/${getEventSlug(featuredEvent)}`
                  : "/events"
              }
              className="group inline-block max-w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {featuredEvent ? (
                <>
                  <p className="font-serif-editorial text-[clamp(1.65rem,4.6vw,3.75rem)] font-normal text-stage-noir-ink tracking-tight leading-[1.04] break-words group-hover:text-primary transition-colors">
                    {featuredEvent.creator || "Teater Dekik"}
                  </p>
                  <h1 className="font-sans italic text-[clamp(2.2rem,7.6vw,6rem)] font-normal text-stage-noir-ink tracking-tight leading-[0.98] mt-1 break-words group-hover:text-primary transition-colors">
                    {featuredEvent.title}
                  </h1>
                  <p className="mt-4 sm:mt-5 font-mono text-nano sm:text-xs md:text-sm uppercase tracking-[0.18em] text-stage-noir-muted">
                    {formatDate(featuredEvent.date)}
                    {featuredEvent.location ? ` · ${featuredEvent.location}` : ""}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-serif-editorial text-[clamp(1rem,2.4vw,2rem)] font-normal text-stage-noir-ink/85 tracking-wide leading-[1.15] group-hover:text-primary transition-colors">
                    SMA Negeri 1 Kraksaan
                  </p>
                  <h1 className="relative mt-1.5 min-h-[clamp(4rem,11.2vw,8.5rem)] flex items-center justify-center font-sans tracking-tight">
                    <span className="sr-only">{HERO_BRAND_LATIN}</span>
                    <span
                      aria-hidden="true"
                      className="relative inline-grid max-w-full place-items-center align-middle text-center"
                    >
                      <span
                        aria-hidden="true"
                        data-sizer={HERO_BRAND_LATIN}
                        className="hero-word-sizer col-start-1 row-start-1 font-sans italic font-normal leading-[0.98] text-[clamp(2.25rem,7.6vw,6rem)]"
                      />
                      <span
                        aria-hidden="true"
                        data-sizer={HERO_BRAND_JAVANESE}
                        className="hero-word-sizer col-start-1 row-start-1 font-javanese font-normal not-italic tracking-normal leading-[1.45] py-1 text-[clamp(1.55rem,5.8vw,4.75rem)]"
                      />
                      <span
                        aria-hidden="true"
                        lang={isJavaneseHero ? "jv" : undefined}
                        className={`col-start-1 row-start-1 inline-block max-w-full whitespace-pre-wrap text-center transition-colors duration-300 ${
                          isJavaneseHero
                            ? "font-javanese font-normal not-italic tracking-normal leading-[1.45] py-1 text-[clamp(1.55rem,5.8vw,4.75rem)] text-stage-noir-ink"
                            : "font-sans italic font-normal leading-[0.98] text-[clamp(2.25rem,7.6vw,6rem)] text-primary group-hover:opacity-90"
                        }`}
                      >
                        <span>{visibleHeroText}</span>
                        {isHeroTyping && (
                          <span
                            aria-hidden="true"
                            className={`inline-block align-[-0.08em] w-[2px] h-[0.78em] ml-1 opacity-60 ${
                              isJavaneseHero ? "bg-stage-noir-ink" : "bg-primary"
                            }`}
                          />
                        )}
                      </span>
                    </span>
                  </h1>
                  <p className="mt-4 sm:mt-5 font-mono text-nano sm:text-xs md:text-sm uppercase tracking-[0.18em] text-stage-noir-muted">
                    Bersatu, Bersama dan Terus Berkarya
                  </p>
                </>
              )}
            </Link>

            {!prefersReducedMotion && (
              <div className="mt-5 sm:mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={toggleHeroMotionPreference}
                  aria-pressed={userReducedMotion}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-stage-noir-line/70 bg-stage-noir/55 text-nano font-mono uppercase tracking-[0.16em] text-stage-noir-muted hover:text-stage-noir-ink hover:border-stage-noir-ink/50 transition-colors cursor-pointer"
                >
                  {userReducedMotion ? (
                    <>
                      <Play className="w-3 h-3" aria-hidden="true" />
                      <span>Putar Gerak</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3 h-3" aria-hidden="true" />
                      <span>Kurangi Gerak</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Bottom Corner Arrow Anchors */}
          <div className="relative z-10 flex items-center justify-between gap-4 text-micro sm:text-sm font-semibold uppercase tracking-[0.12em]">
            <Link
              href="/tentang"
              className="inline-flex items-center gap-1.5 sm:gap-2 text-stage-noir-ink hover:text-primary transition-colors shrink-0"
            >
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Tentang Kami</span>
            </Link>

            <Link
              href={
                featuredEvent
                  ? featuredEventReadyToOrder
                    ? `/events/${getEventSlug(featuredEvent)}/checkout`
                    : `/events/${getEventSlug(featuredEvent)}`
                  : "/events"
              }
              className="inline-flex items-center gap-1.5 sm:gap-2 text-stage-noir-ink hover:text-primary transition-colors text-right min-w-0"
            >
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate max-w-[155px] sm:max-w-xs">
                {featuredEvent
                  ? featuredEventReadyToOrder
                    ? `Tiket · ${featuredEvent.title}`
                    : featuredEvent.title
                  : "Jadwal Pentas"}
              </span>
            </Link>
          </div>
        </section>

        {/* Kinetic Uppercase Marquee Strip Attached to Hero Fold */}
        <section
          aria-label="Sorotan Musim"
          className="shrink-0 bg-paper text-paper-ink/85 border-y border-paper-line py-2 sm:py-3 overflow-hidden select-none"
        >
          <div className="editorial-marquee-track text-lg sm:text-2xl md:text-3xl lg:text-4xl font-bold uppercase tracking-tight">
            {[0, 1, 2, 3].map((idx) => (
              <span key={idx} className="whitespace-nowrap pr-6">
                {marqueePhrase}
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* ===== 2. PORTRAIT POSTER RUNWAY (SWIPEABLE ACROSS MOBILE, TABLET & DESKTOP) ===== */}
      {orderedEvents.length > 0 && (
        <section
          aria-label="Repertoar Pementasan"
          className="bg-stage-noir text-stage-noir-ink border-b border-stage-noir-line"
        >
          <div className="px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4 border-b border-stage-noir-line">
            <p className="text-micro font-mono uppercase tracking-[0.22em] text-stage-noir-muted">
              Repertoar &amp; Lakon
            </p>
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => scrollRunway(-1)}
                  aria-label="Geser poster ke kiri"
                  className="p-1.5 sm:p-2 border border-stage-noir-line text-stage-noir-ink hover:bg-paper hover:text-paper-ink transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRunway(1)}
                  aria-label="Geser poster ke kanan"
                  className="p-1.5 sm:p-2 border border-stage-noir-line text-stage-noir-ink hover:bg-paper hover:text-paper-ink transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>
              <Link
                href="/events"
                className="inline-flex items-center gap-1.5 text-micro font-mono uppercase tracking-[0.14em] text-stage-noir-ink hover:text-primary transition-colors whitespace-nowrap"
              >
                <span>Semua ({orderedEvents.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div
            ref={runwayRef}
            className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory"
          >
            {orderedEvents.map((ev) => {
              const upcoming = isPublicEventUpcoming(ev, referenceTime);
              const readyToOrder = isPublicEventReadyToOrder(ev, referenceTime);
              const statusLabel = readyToOrder
                ? "Tiket Tersedia"
                : upcoming
                  ? "Segera Hadir"
                  : "Arsip";

              return (
                <Link
                  key={ev.id}
                  href={`/events/${getEventSlug(ev)}`}
                  className="group relative aspect-[3/4] w-[82vw] sm:w-[54vw] md:w-[44vw] lg:w-[400px] xl:w-[450px] shrink-0 snap-start bg-stage-noir-surface overflow-hidden border-r border-stage-noir-line flex flex-col justify-end"
                >
                  <div className="absolute inset-0 flex items-center justify-center px-6 text-center pointer-events-none">
                    <span className="font-serif-editorial italic text-xl sm:text-2xl text-stage-noir-muted/40">
                      {ev.title}
                    </span>
                  </div>
                  <img
                    src={getEventPosterUrl(ev.id)}
                    alt={ev.title}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-500"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-stage-noir via-stage-noir/35 to-transparent pointer-events-none"
                    aria-hidden="true"
                  />

                  <div className="relative z-10 p-5 sm:p-7 text-center">
                    <p className="text-nano sm:text-micro font-mono uppercase tracking-[0.16em] text-stage-noir-muted mb-1.5">
                      {formatDate(ev.date)} · {statusLabel}
                    </p>
                    {ev.creator && (
                      <p className="font-serif-editorial text-xl sm:text-2xl md:text-3xl leading-[1.04] text-stage-noir-ink">
                        {ev.creator}
                      </p>
                    )}
                    <h2 className="font-sans italic text-2xl sm:text-3xl md:text-4xl leading-[1.04] text-stage-noir-ink mt-0.5 group-hover:text-primary transition-colors">
                      {ev.title}
                    </h2>
                    {ev.location && (
                      <p className="mt-2 text-xs text-stage-noir-muted line-clamp-1">
                        {ev.location}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ===== 3. JADWAL PENTAS LEDGER (RESPONSIVE ACROSS MOBILE, TABLET & DESKTOP) ===== */}
      <section
        aria-label="Jadwal Pementasan"
        className="bg-paper text-paper-ink py-12 sm:py-16 lg:py-20"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
            <div>
              <p className="text-micro font-mono uppercase tracking-[0.22em] text-cobalt">
                Jadwal Pementasan
              </p>
              <h2 className="font-serif-editorial text-[clamp(1.75rem,4vw,3rem)] font-normal text-cobalt tracking-tight mt-1">
                Kalender <span className="font-sans italic">Pementasan</span>
              </h2>
            </div>
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-cobalt hover:text-cobalt-hover underline underline-offset-4 shrink-0"
            >
              <span>Semua jadwal</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {orderedEvents.length === 0 ? (
            <div className="border-y border-cobalt-line py-10 text-center text-cobalt text-sm">
              Belum ada jadwal pementasan aktif saat ini.
            </div>
          ) : (
            <div className="border-y border-cobalt-line divide-y divide-cobalt-line">
              {orderedEvents.slice(0, 6).map((ev) => {
                const readyToOrder = isPublicEventReadyToOrder(ev, referenceTime);
                const upcoming = isPublicEventUpcoming(ev, referenceTime);
                const slug = getEventSlug(ev);

                return (
                  <div
                    key={ev.id}
                    className="py-4 sm:py-5 grid grid-cols-1 md:grid-cols-[120px_minmax(0,1.4fr)_minmax(0,1fr)_auto] lg:grid-cols-[115px_75px_minmax(0,1.5fr)_minmax(0,1fr)_auto] items-start md:items-center gap-2 md:gap-4 text-cobalt"
                  >
                    <div className="flex items-center gap-3 md:contents">
                      <span className="text-xs sm:text-sm font-medium whitespace-nowrap">
                        {formatShortDate(ev.date)}
                      </span>
                      <span className="text-xs sm:text-sm text-cobalt/80 font-mono whitespace-nowrap md:hidden lg:inline">
                        {formatTime(ev.date)}
                      </span>
                    </div>
                    <div className="min-w-0">
                      {ev.creator && (
                        <p className="font-serif-editorial text-base sm:text-lg lg:text-xl leading-tight truncate">
                          {ev.creator}
                        </p>
                      )}
                      <Link
                        href={`/events/${slug}`}
                        className="font-sans italic text-lg sm:text-xl leading-tight hover:underline block truncate"
                      >
                        {ev.title}
                      </Link>
                    </div>
                    <span className="text-xs sm:text-sm text-cobalt/85 truncate">
                      {ev.location || "Panggung Teater Dekik"}
                    </span>
                    <div className="md:text-right pt-1 md:pt-0 whitespace-nowrap">
                      {readyToOrder ? (
                        <Link
                          href={`/events/${slug}/checkout`}
                          className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold underline underline-offset-4 hover:text-cobalt-hover"
                        >
                          <span>Pesan Tiket</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      ) : (
                        <Link
                          href={`/events/${slug}`}
                          className="inline-flex items-center gap-1 text-xs sm:text-sm text-cobalt/75 hover:text-cobalt underline underline-offset-4"
                        >
                          <span>{upcoming ? "Segera Hadir" : "Arsip"}</span>
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ===== 3.5 SPONSOR & MITRA MARQUEE BERJALAN (MENGIKUTI TEMA PUBLIK) ===== */}
      {config?.showSponsors !== false && sponsorList.length > 0 && (() => {
        const sponsorRepeatCount = Math.max(1, Math.ceil(7 / sponsorList.length));
        const sponsorHalfCount = sponsorList.length * sponsorRepeatCount;
        const sponsorMarqueeDurationSec = Math.max(9, Math.round(sponsorHalfCount * 1.4));

        return (
          <section
            aria-label="Sponsor dan Mitra"
            data-hero-motion={isHeroMotionReduced ? "reduced" : "calm"}
            className="bg-paper text-paper-ink border-t border-paper-line py-12 sm:py-16 lg:py-20 overflow-hidden"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 text-center mb-7 sm:mb-9 lg:mb-10">
              <p className="text-micro font-mono uppercase tracking-[0.22em] text-paper-muted">
                Sponsor &amp; Mitra
              </p>
              <h2 className="font-serif-editorial text-2xl sm:text-3xl lg:text-4xl font-normal tracking-tight mt-1">
                Didukung <span className="font-sans italic">Oleh</span>
              </h2>
            </div>

            {isHeroMotionReduced ? (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-wrap items-center justify-center gap-8 sm:gap-12 py-2">
                {sponsorList.map((sponsor, idx) => (
                  <SponsorMarqueeTile
                    key={`${sponsor.name}-${idx}`}
                    sponsor={sponsor}
                    className="w-36 sm:w-44 lg:w-52 px-2"
                  />
                ))}
              </div>
            ) : (
              <div className="w-full max-w-[1440px] mx-auto px-2 sm:px-6 lg:px-8">
                <div className="@container relative w-full overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 sm:w-[calc(100cqi/5)] lg:w-[calc(100cqi/7)] bg-gradient-to-r from-paper via-paper/90 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 sm:w-[calc(100cqi/5)] lg:w-[calc(100cqi/7)] bg-gradient-to-l from-paper via-paper/90 to-transparent"
                  />

                  <div className="flex overflow-hidden py-2 lg:py-3">
                    <div
                      className="sponsor-marquee-track items-center"
                      style={
                        {
                          "--sponsor-marquee-duration": `${sponsorMarqueeDurationSec}s`,
                        } as CSSProperties
                      }
                    >
                      {[0, 1].map((halfIdx) => (
                        <div
                          key={halfIdx}
                          aria-hidden={halfIdx === 1 ? "true" : undefined}
                          className="flex items-center shrink-0"
                        >
                          {Array.from({ length: sponsorRepeatCount }).map((_, repeatIdx) =>
                            sponsorList.map((sponsor, sIdx) => (
                              <SponsorMarqueeTile
                                key={`${halfIdx}-${repeatIdx}-${sponsor.name}-${sIdx}`}
                                sponsor={sponsor}
                                isClone={halfIdx > 0 || repeatIdx > 0}
                                className="w-[calc(100cqi/3)] sm:w-[calc(100cqi/5)] lg:w-[calc(100cqi/7)] px-3 sm:px-4 lg:px-5"
                              />
                            ))
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        );
      })()}

      {/* ===== 4. STICKY 50/50 MANIFESTO & KOLEKSI SPLIT ===== */}
      <section
        aria-label="Manifesto dan Koleksi"
        className="grid grid-cols-1 lg:grid-cols-2 border-t border-paper-line"
      >
        <div className="bg-stage-burgundy text-stage-sand">
          <div className="lg:sticky lg:top-16 lg:min-h-[calc(100svh-4rem)] p-6 sm:p-10 lg:p-14 xl:p-16 flex flex-col justify-between gap-8 lg:gap-10">
            <div>
              <p className="text-micro font-mono uppercase tracking-[0.24em] text-stage-sand/75 mb-3">
                Tentang Komunitas
              </p>
              <h2 className="font-serif-editorial text-[clamp(2rem,4.5vw,3.75rem)] font-normal leading-[1.02] tracking-tight">
                Panggung adalah <span className="font-sans italic">Rumah Kami</span>
              </h2>
              <p className="mt-5 text-sm sm:text-base text-stage-sand/85 leading-relaxed max-w-md">
                Laboratorium kreatif Seni Drama SMA Negeri 1 Kraksaan yang menumbuhkan seni peran,
                sastra, tata panggung, dan kepekaan sosial — merawat budaya lewat riset masyarakat
                serta pementasan lakon.
              </p>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-3 border-y border-stage-sand/25 divide-x divide-stage-sand/25">
                {[
                  { label: "Anggota", value: memberCount > 0 ? `${memberCount}` : "20+" },
                  { label: "Lakon", value: `${events.length}` },
                  { label: "Berdiri", value: foundingYear },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="py-4 px-2 sm:px-4 text-center flex flex-col items-center justify-center"
                  >
                    <p
                      className={`font-serif-editorial font-semibold ${
                        stat.value.length > 6
                          ? "text-base sm:text-xl lg:text-2xl leading-tight"
                          : "text-xl sm:text-2xl lg:text-3xl leading-none"
                      }`}
                    >
                      {stat.value}
                    </p>
                    <p className="text-nano font-mono uppercase tracking-[0.16em] text-stage-sand/75 mt-1.5">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>

              <Link
                href="/tentang"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] text-stage-sand hover:opacity-80 transition-opacity"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Kenali Linimasa &amp; Anggota</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="bg-stage-sand text-paper-ink p-6 sm:p-10 lg:p-14 xl:p-16 flex flex-col justify-between gap-10">
          {merchandise && merchandise.length > 0 ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-paper-line pb-4">
                <div>
                  <p className="text-micro font-mono uppercase tracking-[0.22em] text-paper-muted">
                    Koleksi Resmi
                  </p>
                  <h3 className="font-serif-editorial text-2xl sm:text-3xl lg:text-4xl font-normal tracking-tight mt-1">
                    Merchandise <span className="font-sans italic">Teater Dekik</span>
                  </h3>
                </div>
                <Link
                  href="/merchandise"
                  className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-paper-ink hover:text-cobalt shrink-0"
                >
                  <span>Semua katalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:gap-7">
                {merchandise.map((item) => (
                  <Link
                    key={item.id}
                    href={`/merchandise/${item.slug}`}
                    className="group flex flex-col justify-between border-b border-paper-line pb-4 sm:pb-5"
                  >
                    <div className="relative aspect-square w-full bg-stage-noir overflow-hidden mb-3 sm:mb-4">
                      <img
                        src={getMerchandiseImageUrl(item.image_url)}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {item.stock <= 0 && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 bg-stage-noir text-stage-noir-ink text-nano font-mono uppercase tracking-wider">
                          Habis
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-nano font-mono uppercase tracking-[0.14em] text-paper-muted truncate">
                        {item.category}
                      </p>
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-2 mt-1">
                        <h4 className="text-xs sm:text-sm lg:text-base font-semibold text-paper-ink group-hover:text-cobalt transition-colors line-clamp-1">
                          {item.name}
                        </h4>
                        <span className="font-mono text-xs sm:text-sm font-bold shrink-0">
                          {formatPrice(item.price)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-paper-line pb-4">
                <div>
                  <p className="text-micro font-mono uppercase tracking-[0.22em] text-paper-muted">
                    Linimasa &amp; Arsip
                  </p>
                  <h3 className="font-serif-editorial text-2xl sm:text-3xl lg:text-4xl font-normal tracking-tight mt-1">
                    Jejak <span className="font-sans italic">Karya Pementasan</span>
                  </h3>
                </div>
                <Link
                  href="/tentang#linimasa"
                  className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-paper-ink hover:text-cobalt shrink-0"
                >
                  <span>Lihat seluruh linimasa</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div
                aria-label="Daftar Jejak Karya Pementasan"
                className="divide-y divide-paper-line border-b border-paper-line"
              >
                {previewTimeline.map((item, idx) => {
                  const eventHref = getTimelineEventHref(item, timelineEventsById);
                  return (
                    <Link
                      key={item.id || `${item.year}-${idx}`}
                      href={eventHref ?? "/tentang#linimasa"}
                      className="group py-4 sm:py-5 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-micro font-mono uppercase tracking-[0.16em] text-paper-muted">
                          {item.year}
                          {item.tag ? ` · ${item.tag}` : ""}
                        </p>
                        <p className="font-serif-editorial text-xl sm:text-2xl mt-1 group-hover:text-cobalt transition-colors truncate">
                          {item.title}
                        </p>
                        {item.desc && (
                          <p className="text-xs sm:text-sm text-paper-muted line-clamp-2 mt-1 leading-relaxed">
                            {item.desc}
                          </p>
                        )}
                      </div>
                      <ArrowRight className="w-5 h-5 shrink-0 text-paper-muted group-hover:text-cobalt transition-colors" />
                    </Link>
                  );
                })}
              </div>
            </>
          )}

          <div className="flex justify-between items-center text-xs font-mono uppercase tracking-[0.16em]">
            <Link
              href="/galeri"
              className="inline-flex items-center gap-2 text-paper-ink hover:text-cobalt transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
              <span>Lihat Galeri Dokumentasi</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ===== 5. SILO TRI-COLOR STAGE CTA BLOCKS ===== */}
      <section
        aria-label="Akses Cepat Publik"
        className="grid grid-cols-1 md:grid-cols-3 text-stage-block-ink"
      >
        <Link
          href="/events"
          className="group min-h-48 lg:min-h-68 p-7 lg:p-10 bg-stage-crimson flex flex-col justify-between hover:opacity-95 transition-opacity"
        >
          <span className="text-micro font-mono uppercase tracking-[0.2em]">01 · Pementasan</span>
          <h3 className="text-2xl lg:text-3xl xl:text-4xl font-extrabold uppercase tracking-tight leading-[0.95] text-center my-5">
            Jadwal &amp;
            <br />
            Tiket Pentas
          </h3>
          <p className="text-xs sm:text-sm text-center max-w-xs mx-auto leading-relaxed">
            Pilih pementasan terbaru, baca sinopsis, dan pesan tiket secara langsung.
          </p>
        </Link>

        <Link
          href="/merchandise"
          className="group min-h-48 lg:min-h-68 p-7 lg:p-10 bg-stage-canary flex flex-col justify-between hover:opacity-95 transition-opacity"
        >
          <span className="text-micro font-mono uppercase tracking-[0.2em]">02 · Katalog</span>
          <h3 className="text-2xl lg:text-3xl xl:text-4xl font-extrabold uppercase tracking-tight leading-[0.95] text-center my-5">
            Merchandise
            <br />
            Resmi Dekik
          </h3>
          <p className="text-xs sm:text-sm text-center max-w-xs mx-auto leading-relaxed">
            Busana panggung, buku naskah, dan cinderamata edisi pementasan.
          </p>
        </Link>

        <Link
          href="/orders"
          className="group min-h-48 lg:min-h-68 p-7 lg:p-10 bg-stage-tangerine flex flex-col justify-between hover:opacity-95 transition-opacity"
        >
          <span className="text-micro font-mono uppercase tracking-[0.2em]">03 · Layanan</span>
          <h3 className="text-2xl lg:text-3xl xl:text-4xl font-extrabold uppercase tracking-tight leading-[0.95] text-center my-5">
            Cek Status
            <br />
            &amp; E-Tiket
          </h3>
          <p className="text-xs sm:text-sm text-center max-w-xs mx-auto leading-relaxed">
            Unggah bukti transfer atau buka kode QR masuk gedung pertunjukan.
          </p>
        </Link>
      </section>
    </div>
  );
}
