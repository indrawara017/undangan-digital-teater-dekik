'use client';

import { motion, Variants } from 'framer-motion';
import { ScriptTypewriterHeader } from '@/app/components/ScriptTypewriterHeader';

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

interface LocationSectionProps {
  eventData: EventItem;
  formatIndonesianDate: (date: string) => string;
}

export function LocationSection({
  eventData,
  formatIndonesianDate,
}: LocationSectionProps) {
  const hasMap = Boolean(eventData.gmaps_url?.trim());

  return (
    <motion.section
      initial="hidden"
      whileInView="visible"
      viewport={{ once: false, amount: 0.15, margin: '0px 0px -100px 0px' }}
      variants={premiumStagger}
      className="relative py-16 md:py-24"
    >
      <div className="max-w-5xl mx-auto px-6 md:px-12 flex flex-col gap-10 md:gap-12">
        <motion.div variants={premiumFadeIn} className="text-center">
          <ScriptTypewriterHeader
            title="Waktu & Panggung"
            subtitle="Pelaksanaan"
            align="center"
          />
        </motion.div>

        <div
          className={`flex flex-col ${
            hasMap ? 'md:flex-row items-center justify-between gap-10 md:gap-14' : 'items-center text-center'
          }`}
        >
          <motion.div
            variants={premiumFadeIn}
            className={`space-y-6 w-full ${hasMap ? 'flex-1 text-center md:text-left' : 'max-w-lg text-center'}`}
          >
            <div className="flex flex-col gap-5">
              <div className="flex flex-col">
                <p className="text-micro font-mono text-content-subtle uppercase tracking-widest mb-1.5">
                  Tanggal & Waktu
                </p>
                <p className="text-base md:text-lg text-content-secondary font-medium">
                  {eventData.date ? formatIndonesianDate(eventData.date) : '-'}
                </p>
              </div>
              <div className="flex flex-col">
                <p className="text-micro font-mono text-content-subtle uppercase tracking-widest mb-1.5">
                  Lokasi Pementasan
                </p>
                <p className="text-base md:text-lg text-content-secondary font-medium">
                  {eventData.location || '-'}
                </p>

                {hasMap && eventData.gmaps_url && (
                  <a
                    href={eventData.gmaps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-inverse text-inverse-foreground text-xs font-medium uppercase tracking-widest rounded-pill hover:bg-inverse-hover transition-colors w-fit shadow-control mx-auto md:mx-0"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z" />
                    </svg>
                    <span>Buka di Google Maps</span>
                  </a>
                )}
              </div>
            </div>
          </motion.div>

          {hasMap && eventData.gmaps_url && (
            <motion.div
              variants={premiumScaleIn}
              className="w-full max-w-[340px] sm:max-w-[380px] md:max-w-[400px] aspect-square shrink-0 mx-auto md:mx-0 border border-line-strong bg-surface rounded-panel overflow-hidden relative shadow-elevated"
            >
              <iframe
                src={eventData.gmaps_url}
                width="100%"
                height="100%"
                style={{
                  border: 0,
                  filter: 'invert(90%) hue-rotate(180deg) contrast(110%)',
                }}
                allowFullScreen={true}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0 w-full h-full"
              />
            </motion.div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
