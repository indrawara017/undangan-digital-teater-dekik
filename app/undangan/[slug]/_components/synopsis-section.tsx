'use client';

import { useState } from 'react';
import { motion, Variants } from 'framer-motion';
import { OptimizedImage } from '@/components/ui/optimized-image';

const premiumStagger: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.12 },
  },
};

const premiumFadeIn: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
  },
};

const premiumScaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.94, y: 12 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
  },
};

import type { EventItem } from '@/lib/types';

interface SynopsisSectionProps {
  eventData: EventItem;
  getAssetUrl: (path: string) => string;
  posterUrl?: string;
  setZoomedImage: (url: string) => void;
}

const FALLBACK_POSTER_URL =
  'https://images.unsplash.com/photo-1507676184212-d0330a151f84?q=80&w=800&auto=format&fit=crop';

export function SynopsisSection({
  eventData,
  getAssetUrl,
  posterUrl,
  setZoomedImage,
}: SynopsisSectionProps) {
  const [posterFailed, setPosterFailed] = useState(false);
  const resolvedPosterUrl =
    posterUrl !== undefined ? posterUrl : getAssetUrl('design.jpg');
  const hasVerifiedPoster = Boolean(resolvedPosterUrl) && !posterFailed;
  const posterSrc = hasVerifiedPoster ? resolvedPosterUrl : FALLBACK_POSTER_URL;
  const hasDescription = Boolean(eventData.description?.trim());

  return (
    <motion.section
      initial="hidden"
      whileInView="visible"
      viewport={{ once: false, amount: 0.15, margin: '0px 0px -100px 0px' }}
      variants={premiumStagger}
      className={`relative py-16 md:py-24 px-6 md:px-12 max-w-5xl mx-auto flex flex-col items-center justify-center gap-10 md:gap-16 ${
        hasDescription ? 'md:flex-row' : ''
      }`}
    >
      {hasDescription && (
        <motion.div variants={premiumFadeIn} className="flex-1 space-y-6 text-left">
          <div className="flex items-center gap-4">
            <div className="h-px w-10 bg-line-strong" />
            <span className="text-xs tracking-[0.3em] uppercase text-content-muted">
              Sinopsis
            </span>
          </div>
          <h2 className="font-cormorant text-3xl md:text-5xl leading-tight text-content">
            {eventData.title}
          </h2>
          <p className="text-content-muted leading-relaxed font-light text-sm md:text-base whitespace-pre-wrap">
            {eventData.description}
          </p>
        </motion.div>
      )}

      <motion.div
        variants={premiumScaleIn}
        className="w-full max-w-[230px] sm:max-w-[260px] md:max-w-[300px] shrink-0 mx-auto"
      >
        <div
          onClick={() => setZoomedImage(posterSrc)}
          className="block aspect-[9/16] relative group cursor-zoom-in rounded-panel overflow-hidden border border-line shadow-elevated bg-surface"
        >
          <OptimizedImage
            src={posterSrc}
            alt={`Poster ${eventData.title}`}
            fill
            sizes="(max-width: 768px) 260px, 300px"
            className="object-cover opacity-90 group-hover:opacity-100 group-hover:scale-103 transition-all duration-500"
            onError={() => setPosterFailed(true)}
          />

          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none bg-backdrop/40">
            <span className="mac-glass border-line-strong text-content text-nano px-4 py-2 rounded-pill uppercase tracking-widest shadow-elevated">
              Perbesar Poster
            </span>
          </div>
        </div>
      </motion.div>
    </motion.section>
  );
}
