'use client';

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { ScriptTypewriterHeader } from '@/app/components/ScriptTypewriterHeader';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck, XCircle, RefreshCw } from 'lucide-react';

const premiumStagger: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.15 }
  }
};

const premiumFadeIn: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.97 },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] } 
  }
};

import type { EventItem, GuestItem, InvitationItem } from '@/lib/types';

interface RsvpSectionProps {
  isPreview: boolean;
  rsvpStatus: string | null;
  isChangingRsvp: boolean;
  setIsChangingRsvp: (val: boolean) => void;
  isCheckedIn: boolean;
  guest: GuestItem;
  eventData: EventItem;
  invitation: InvitationItem;
  handleRSVP: (status: 'attending' | 'declined') => void;
  isUpdating: boolean;
  rsvpError?: string | null;
}

export function RsvpSection({ 
  isPreview, rsvpStatus, isChangingRsvp, setIsChangingRsvp, 
  isCheckedIn, guest, eventData, invitation, handleRSVP, isUpdating, rsvpError 
}: RsvpSectionProps) {
  const qrCardRef = useRef<HTMLDivElement>(null);
  const justConfirmedRef = useRef(false);

  const handleQuickRsvp = (status: 'attending' | 'declined') => {
    if (status === 'attending') {
      justConfirmedRef.current = true;
    }
    handleRSVP(status);
  };

  useEffect(() => {
    if (rsvpStatus === 'attending' && !isChangingRsvp && justConfirmedRef.current) {
      justConfirmedRef.current = false;
      qrCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [rsvpStatus, isChangingRsvp]);

  // PREVIEW MODE
  if (isPreview) {
    return (
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: false, amount: 0.15, margin: "0px 0px -100px 0px" }}
        variants={premiumStagger}
        className="relative py-10 md:py-16 px-4 sm:px-6 max-w-md mx-auto text-center space-y-5"
      >
        <motion.div variants={premiumFadeIn} className="w-full space-y-3">
          <ScriptTypewriterHeader title="Konfirmasi Kehadiran" subtitle="Kehadiran" align="center" />
          <p className="text-content-muted text-xs font-light max-w-xs sm:max-w-sm mx-auto leading-relaxed">
            Merupakan suatu kehormatan bagi kami apabila Anda berkenan hadir dan menyaksikan pementasan ini.
          </p>
        </motion.div>

        <motion.div variants={premiumFadeIn} className="p-8 mac-glass rounded-control space-y-6">
          <p className="text-xs uppercase tracking-widest text-content-subtle mb-6">Mode Preview - Formulir Tidak Aktif</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button disabled className="px-6 py-4 border border-success-border text-success bg-success-soft opacity-50 cursor-not-allowed rounded-compact uppercase tracking-wider text-xs font-medium">Saya Akan Hadir</button>
            <button disabled className="px-6 py-4 border border-danger-border text-danger bg-danger-soft opacity-50 cursor-not-allowed rounded-compact uppercase tracking-wider text-xs font-medium">Maaf, Tidak Hadir</button>
          </div>
        </motion.div>
      </motion.section>
    );
  }

  // REAL MODE
  return (
    <motion.section 
      initial="hidden"
      whileInView="visible"
      viewport={{ once: false, amount: 0.15, margin: "0px 0px -100px 0px" }}
      variants={premiumStagger}
      className="relative py-10 md:py-16 px-4 sm:px-6 max-w-lg mx-auto text-center space-y-5"
    >
      <motion.div variants={premiumFadeIn} className="w-full space-y-3">
        <ScriptTypewriterHeader 
          title={rsvpStatus === 'attending' && !isChangingRsvp ? 'Tiket Digital' : 'Konfirmasi Kehadiran'} 
          subtitle="Kehadiran"
          align="center" 
        />
        <p className="text-content-muted text-xs font-light max-w-xs sm:max-w-sm mx-auto leading-relaxed">
          {rsvpStatus === 'attending' && !isChangingRsvp 
            ? 'Tiket resmi pementasan Anda telah terbit di bawah ini.' 
            : 'Merupakan suatu kehormatan bagi kami apabila Anda berkenan hadir dan menyaksikan pementasan ini.'}
        </p>
      </motion.div>
      
      <motion.div variants={premiumFadeIn}>
        <AnimatePresence mode="wait">
          {rsvpStatus === 'attending' && !isChangingRsvp ? (
            /* ULTRA MINIMALIST DIGITAL PASS CARD */
            <motion.div
              ref={qrCardRef}
              key="e-ticket-card"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="mac-glass-elevated rounded-window p-5 sm:p-7 space-y-4 shadow-elevated relative overflow-hidden text-center max-w-md mx-auto"
            >
              <div className="absolute -top-12 -right-12 w-40 h-40 rounded-pill bg-success-soft blur-3xl pointer-events-none" />

              <div className="flex justify-center">
                {isCheckedIn ? (
                  <span className="inline-flex items-center gap-1.5 text-nano uppercase tracking-wider text-success font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" /> Checked-In
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-nano uppercase tracking-wider text-success font-semibold">
                    <span className="w-1.5 h-1.5 rounded-pill bg-success animate-pulse" /> Tiket Aktif
                  </span>
                )}
              </div>
              
              <div className="border-b border-line pb-3.5 flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 text-left space-y-0.5">
                  <span className="block text-nano uppercase tracking-widest text-content-subtle">
                    Nama Undangan
                  </span>
                  <p className="text-sm sm:text-base font-medium text-content leading-snug break-words">
                    {guest.name}
                  </p>
                </div>
                <div className="min-w-0 flex-1 text-right space-y-0.5">
                  <span className="block text-nano uppercase tracking-widest text-content-subtle">
                    Pementasan
                  </span>
                  <h3 className="font-cormorant text-lg sm:text-xl font-medium text-content tracking-wide leading-snug break-words">
                    {eventData.title}
                  </h3>
                </div>
              </div>

              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="aspect-square w-full max-w-[260px] mx-auto p-4 bg-[var(--app-qr-bg)] rounded-panel shadow-elevated my-3 flex flex-col items-center justify-center"
              >
                <QRCodeSVG 
                  value={invitation.signed_qr_token || JSON.stringify({ invId: invitation.id, guestId: guest.id })} 
                  size={200} 
                  bgColor="var(--app-qr-bg)" 
                  fgColor="var(--app-qr-fg)" 
                  level="H" 
                  imageSettings={{
                    src: "/logo.png",
                    x: undefined,
                    y: undefined,
                    height: 40,
                    width: 40,
                    excavate: true,
                  }}
                />
                <p className="text-nano font-mono text-[var(--app-qr-fg)] opacity-70 mt-2 font-semibold tracking-widest uppercase">
                  ID: DEKIK-{invitation.id.slice(0, 8).toUpperCase()}
                </p>
              </motion.div>

              <p className="text-micro text-content-muted font-light tracking-wide">
                Tunjukkan QR Code ini kepada panitia saat tiba di lokasi.
              </p>

              <div className="pt-1 border-t border-line-subtle">
                <button
                  onClick={() => setIsChangingRsvp(true)}
                  className="text-nano text-content-subtle hover:text-content-secondary underline tracking-wider transition-colors font-light"
                >
                  Ubah Konfirmasi Kehadiran
                </button>
              </div>
            </motion.div>
          ) : rsvpStatus === 'declined' && !isChangingRsvp ? (
            /* DECLINED CARD */
            <motion.div 
              key="declined-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
              className="mac-glass-elevated rounded-panel p-6 md:p-8 space-y-6 text-center shadow-elevated"
            >
              <div className="w-12 h-12 rounded-pill bg-danger-soft border border-danger-border flex items-center justify-center mx-auto text-danger">
                <XCircle className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-medium text-content">Terima Kasih atas Konfirmasinya</h3>
                <p className="text-xs text-content-muted max-w-md mx-auto font-light leading-relaxed">
                  Kami memahami Anda berhalangan hadir. Semoga kita dapat berjumpa di pementasan Teater Dekik berikutnya.
                </p>
              </div>
              <div className="pt-2 space-y-3">
                {rsvpError && (
                  <p
                    role="alert"
                    className="rounded-compact border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger"
                  >
                    {rsvpError}
                  </p>
                )}
                <button
                  onClick={() => handleRSVP('attending')}
                  disabled={isUpdating}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-control mac-control-surface hover:bg-glass-hover text-xs text-content uppercase tracking-wider font-semibold transition-all shadow-control"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isUpdating ? 'Memproses...' : 'Berubah Pikiran? Konfirmasi Hadir'}</span>
                </button>
              </div>
            </motion.div>
          ) : (
            /* RSVP FORM */
            <motion.div 
              key="rsvp-form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
              className="p-8 mac-glass rounded-control space-y-6"
            >
              {rsvpError && (
                <p
                  role="alert"
                  className="rounded-compact border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger"
                >
                  {rsvpError}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleQuickRsvp('attending')}
                  disabled={isUpdating}
                  className="min-h-11 px-6 py-3.5 border border-success-border text-success hover:bg-success-soft disabled:opacity-50 transition-colors rounded-compact uppercase tracking-wider text-xs font-semibold relative group overflow-hidden cursor-pointer"
                >
                  <div className="absolute inset-0 bg-success-soft translate-y-full group-hover:translate-y-0 transition-transform duration-200 ease-out" />
                  <span className="relative z-10">{isUpdating ? 'Menyimpan...' : 'Saya Akan Hadir'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickRsvp('declined')}
                  disabled={isUpdating}
                  className="min-h-11 px-6 py-3.5 border border-danger-border text-danger hover:bg-danger-soft disabled:opacity-50 transition-colors rounded-compact uppercase tracking-wider text-xs font-semibold relative group overflow-hidden cursor-pointer"
                >
                  <div className="absolute inset-0 bg-danger-soft translate-y-full group-hover:translate-y-0 transition-transform duration-200 ease-out" />
                  <span className="relative z-10">{isUpdating ? 'Menyimpan...' : 'Maaf, Tidak Hadir'}</span>
                </button>
              </div>
              {isChangingRsvp && (rsvpStatus === 'attending' || rsvpStatus === 'declined') && (
                <div className="pt-4 border-t border-line-subtle">
                  <button
                    onClick={() => setIsChangingRsvp(false)}
                    className="text-nano text-content-subtle hover:text-content-secondary uppercase tracking-widest font-light transition-colors"
                  >
                    Batal Ubah
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.section>
  );
}
