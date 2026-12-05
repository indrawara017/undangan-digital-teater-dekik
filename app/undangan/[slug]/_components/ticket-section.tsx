'use client';

import { motion, Variants } from 'framer-motion';
import { OptimizedImage } from '@/components/ui/optimized-image';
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

interface TicketSectionProps {
  ticketUrl: string;
  setZoomedImage: (url: string) => void;
  ticketError: boolean;
  setTicketError: (error: boolean) => void;
}

export function TicketSection({
  ticketUrl,
  setZoomedImage,
  ticketError,
  setTicketError,
}: TicketSectionProps) {
  if (ticketError || !ticketUrl) return null;

  return (
    <motion.section
      initial="hidden"
      whileInView="visible"
      viewport={{ once: false, amount: 0.15, margin: '0px 0px -100px 0px' }}
      variants={premiumStagger}
      className="relative py-16 md:py-24 px-6 max-w-4xl mx-auto flex flex-col items-center text-center gap-8"
    >
      <motion.div variants={premiumFadeIn}>
        <ScriptTypewriterHeader
          title="Tiket Pementasan"
          subtitle="Poster & E-Tiket"
          align="center"
        />
      </motion.div>

      <motion.div variants={premiumScaleIn} className="w-full max-w-3xl relative">
        <div
          className="relative aspect-[16/9] group cursor-zoom-in rounded-panel overflow-hidden border border-line shadow-elevated bg-surface"
          onClick={() => setZoomedImage(ticketUrl)}
        >
          <OptimizedImage
            src={ticketUrl}
            alt="Desain Tiket"
            fill
            sizes="(max-width: 768px) 95vw, 768px"
            className="object-cover drop-shadow-[0_0_30px_var(--app-border-subtle)] opacity-90 group-hover:opacity-100 group-hover:scale-102 transition-all duration-500"
            onError={() => setTicketError(true)}
          />
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none bg-backdrop/40">
            <span className="mac-glass border-line-strong text-content text-nano px-4 py-2 rounded-pill uppercase tracking-widest shadow-elevated">
              Perbesar Gambar
            </span>
          </div>
        </div>
      </motion.div>
    </motion.section>
  );
}
